package storage

import (
	"context"
	"errors"
	"fmt"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
)

type PracticeAttemptStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeAttemptStorage(conn *pgxpool.Pool) *PracticeAttemptStorage {
	return &PracticeAttemptStorage{
		conn: conn,
	}
}

func (pat *PracticeAttemptStorage) GetStudentsAttemptsCount(
	practiceID int64,
	studentIDs []int64,
) (map[int64]int64, error) {
	resStudentsAttemptsCount := make(map[int64]int64, len(studentIDs))
	query := `
		SELECT pu.user_id, COUNT(pa.id) AS used_attempts_count
		FROM practice_users AS pu
		LEFT JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
		WHERE pu.practice_id = $1 AND pu.user_id = ANY($2::bigint[])
		GROUP BY pu.user_id
		ORDER BY pu.user_id
	`

	rows, err := pat.conn.Query(
		context.Background(),
		query,
		practiceID,
		studentIDs,
	)
	if err != nil {
		return nil, fmt.Errorf("get students attempts count: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var studentID, usedAttemptsCount int64

		err = rows.Scan(
			&studentID,
			&usedAttemptsCount,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one student attempts count: %w", err)
		}

		resStudentsAttemptsCount[studentID] = usedAttemptsCount
	}

	return resStudentsAttemptsCount, nil
}

func (pat *PracticeAttemptStorage) StartPracticeAttempt(practiceID, studentID int64) (int64, error) {
	ctx := context.Background()
	tx, err := pat.conn.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("begin practice attempt: %w", err)
	}
	defer tx.Rollback(ctx)

	// Сериализуем одновременные старты одного ученика до подсчёта попыток.
	var practiceUserID int64
	query := `
		SELECT pu.id
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pu.practice_id = $1 AND pu.user_id = $2 AND p.deleted_at IS NULL
		FOR UPDATE OF pu
	`

	err = tx.QueryRow(ctx, query, practiceID, studentID).Scan(&practiceUserID)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	if err != nil {
		return 0, fmt.Errorf("lock practice user: %w", err)
	}

	query = `
		WITH active AS (
			SELECT id
			FROM practice_attempts
			WHERE practice_user_id = $1 AND status = 'IN_PROGRESS'
			  AND (expires_at IS NULL OR expires_at > statement_timestamp())
		), created AS (
			INSERT INTO practice_attempts (
				practice_user_id, attempt_number, questions_order, started_at, expires_at
			)
			SELECT
				pu.id,
				attempts.next_number,
				items.questions_order,
				statement_timestamp(),
				LEAST(
					COALESCE(pu.access_end_time, p.end_time),
					statement_timestamp() + ps.attempt_duration_min * INTERVAL '1 minute'
				)
			FROM practice_users AS pu
			JOIN practices AS p ON p.id = pu.practice_id
			JOIN practice_settings AS ps ON ps.practice_id = p.id
			CROSS JOIN LATERAL (
				SELECT COUNT(*) AS used, COALESCE(MAX(pa.attempt_number), 0) + 1 AS next_number
				FROM practice_attempts AS pa
				WHERE pa.practice_user_id = pu.id
			) AS attempts
			CROSS JOIN LATERAL (
				SELECT array_agg(pi.id ORDER BY CASE WHEN ps.shuffle_questions THEN random() END, pi.serial_number) AS questions_order
				FROM practice_items AS pi
				WHERE pi.practice_id = p.id
			) AS items
			WHERE pu.id = $1 AND p.deleted_at IS NULL
			  AND p.start_time <= statement_timestamp()
			  AND (COALESCE(pu.access_end_time, p.end_time) IS NULL
			       OR COALESCE(pu.access_end_time, p.end_time) > statement_timestamp())
			  AND (ps.max_attempts IS NULL OR attempts.used < ps.max_attempts + pu.additional_attempts)
			  AND (ps.attempt_duration_min IS NULL OR ps.attempt_duration_min > 0)
			  AND items.questions_order IS NOT NULL
			  AND NOT EXISTS (SELECT 1 FROM active)
			RETURNING id
		)
		SELECT id FROM active
		UNION ALL
		SELECT id FROM created
	`

	var attemptID int64
	err = tx.QueryRow(ctx, query, practiceUserID).Scan(&attemptID)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	if err != nil {
		return 0, fmt.Errorf("start practice attempt: %w", err)
	}

	if err = tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf("commit practice attempt: %w", err)
	}

	return attemptID, nil
}

func (pat *PracticeAttemptStorage) SubmitExpiredPracticeAttempts(practiceID, studentID int64) error {
	query := `
		UPDATE practice_attempts AS pa
		SET
			status = 'GRADING',
			expires_at = LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time)),
			submitted_at = LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time)),
			updated_at = NOW(),
			revision = pa.revision + 1
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pa.practice_user_id = pu.id AND pu.practice_id = $1 AND pu.user_id = $2
		  AND p.deleted_at IS NULL AND pa.status = 'IN_PROGRESS'
		  AND LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time)) <= NOW()
	`

	_, err := pat.conn.Exec(context.Background(), query, practiceID, studentID)
	if err != nil {
		return fmt.Errorf("submit expired practice attempts: %w", err)
	}

	return nil
}

func (pat *PracticeAttemptStorage) SavePracticeAnswers(
	practiceID, studentID, practiceAttemptID, revision int64,
	answers []dto.PracticeAnswerData,
) (int64, error) {
	ctx := context.Background()
	tx, err := pat.conn.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("begin save practice answers: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		UPDATE practice_attempts AS pa
		SET revision = pa.revision + 1, updated_at = NOW()
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pa.practice_user_id = pu.id AND pu.practice_id = $1 AND pu.user_id = $2
		  AND pa.id = $3 AND pa.revision = $4 AND pa.status = 'IN_PROGRESS'
		  AND p.deleted_at IS NULL AND p.start_time <= NOW()
		  AND (pa.expires_at IS NULL OR pa.expires_at > NOW())
		  AND (COALESCE(pu.access_end_time, p.end_time) IS NULL OR COALESCE(pu.access_end_time, p.end_time) > NOW())
		RETURNING pa.revision
	`

	var newRevision int64
	err = tx.QueryRow(ctx, query, practiceID, studentID, practiceAttemptID, revision).Scan(&newRevision)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	if err != nil {
		return 0, fmt.Errorf("update practice attempt revision: %w", err)
	}

	query = `
		WITH incoming AS (
			SELECT *
			FROM jsonb_to_recordset($3::jsonb) AS a(
				practice_item_id bigint, answer jsonb, media_object_ids text[]
			)
		), saved AS (
			INSERT INTO practice_attempt_answers (practice_attempt_id, practice_item_id, answer)
			SELECT pa.id, pi.id, a.answer
			FROM incoming AS a
			JOIN practice_items AS pi ON pi.id = a.practice_item_id AND pi.practice_id = $1
			JOIN practice_attempts AS pa ON pa.id = $2 AND pi.id = ANY(pa.questions_order)
			ON CONFLICT (practice_attempt_id, practice_item_id)
			DO UPDATE SET answer = EXCLUDED.answer, updated_at = NOW()
			RETURNING id, practice_item_id
		), removed AS (
			DELETE FROM practice_attempt_answer_medias AS m
			USING saved AS s, incoming AS a
			WHERE m.practice_attempt_answer_id = s.id
			  AND s.practice_item_id = a.practice_item_id
			  AND m.media_object_id <> ALL(COALESCE(a.media_object_ids, '{}'::text[]))
		), added AS (
			INSERT INTO practice_attempt_answer_medias (practice_attempt_answer_id, media_object_id)
			SELECT s.id, unnest(a.media_object_ids)
			FROM saved AS s
			JOIN incoming AS a ON a.practice_item_id = s.practice_item_id
			ON CONFLICT (practice_attempt_answer_id, media_object_id) DO NOTHING
		)
		SELECT COUNT(*) FROM saved
	`

	var saved int
	err = tx.QueryRow(ctx, query, practiceID, practiceAttemptID, answers).Scan(&saved)
	if err != nil {
		return 0, fmt.Errorf("save practice answers: %w", err)
	}
	if saved != len(answers) {
		return 0, nil
	}

	if err = tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf("commit practice answers: %w", err)
	}

	return newRevision, nil
}

func (pat *PracticeAttemptStorage) SubmitPracticeAttempt(
	practiceID, studentID, practiceAttemptID, revision int64,
) (bool, error) {
	query := `
		UPDATE practice_attempts AS pa
		SET
			status = 'GRADING',
			submitted_at = NOW(),
			updated_at = NOW(),
			revision = pa.revision + 1
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pa.practice_user_id = pu.id AND pu.practice_id = $1 AND pu.user_id = $2
		  AND pa.id = $3 AND pa.revision = $4 AND pa.status = 'IN_PROGRESS'
		  AND p.deleted_at IS NULL AND p.start_time <= NOW()
		  AND (pa.expires_at IS NULL OR pa.expires_at > NOW())
		  AND (COALESCE(pu.access_end_time, p.end_time) IS NULL OR COALESCE(pu.access_end_time, p.end_time) > NOW())
	`

	result, err := pat.conn.Exec(context.Background(), query, practiceID, studentID, practiceAttemptID, revision)
	if err != nil {
		return false, fmt.Errorf("submit practice attempt: %w", err)
	}

	return result.RowsAffected() == 1, nil
}

func (pat *PracticeAttemptStorage) GetMyPracticeAttempts(
	practiceID, studentID int64,
) ([]dto.PracticeAttempt, error) {
	var resAttempts []dto.PracticeAttempt
	query := `
		SELECT
			pa.id,
			pa.practice_user_id,
			pu.user_id,
			pa.status,
			pa.attempt_number,
			pa.started_at,
			CASE WHEN pa.status = 'IN_PROGRESS'
				THEN LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time))
				ELSE pa.expires_at
			END,
			pa.submitted_at,
			pa.checked_at,
			pa.revision,
			CASE WHEN ps.show_result AND pa.status = 'CHECKED' THEN pa.score END,
			CASE WHEN pa.status = 'RETURNED' OR (ps.show_result AND pa.status = 'CHECKED') THEN pa.comment END
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		JOIN practice_settings AS ps ON ps.practice_id = p.id
		WHERE pu.practice_id = $1 AND pu.user_id = $2 AND p.deleted_at IS NULL
		ORDER BY pa.attempt_number DESC
	`

	rows, err := pat.conn.Query(context.Background(), query, practiceID, studentID)
	if err != nil {
		return nil, fmt.Errorf("get my practice attempts: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var oneAttempt dto.PracticeAttempt
		err = rows.Scan(
			&oneAttempt.ID,
			&oneAttempt.PracticeUserID,
			&oneAttempt.StudentID,
			&oneAttempt.Status,
			&oneAttempt.AttemptNumber,
			&oneAttempt.StartedAt,
			&oneAttempt.ExpiresAt,
			&oneAttempt.SubmittedAt,
			&oneAttempt.CheckedAt,
			&oneAttempt.Revision,
			&oneAttempt.Score,
			&oneAttempt.Comment,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice attempt: %w", err)
		}

		resAttempts = append(resAttempts, oneAttempt)
	}

	return resAttempts, nil
}

func (pat *PracticeAttemptStorage) GetPracticeAttempt(
	practiceID, studentID int64,
	practiceAttemptID *int64,
) (*dto.PracticeAttempt, int64, error) {
	var attempt dto.PracticeAttempt
	var tutorID int64
	query := `
		SELECT
			p.tutor_id,
			pa.id,
			pa.practice_user_id,
			pu.user_id,
			pa.status,
			pa.attempt_number,
			pa.questions_order,
			pa.started_at,
			CASE WHEN pa.status = 'IN_PROGRESS'
				THEN LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time))
				ELSE pa.expires_at
			END,
			pa.submitted_at,
			pa.checked_at,
			pa.revision,
			CASE WHEN ps.show_result AND pa.status = 'CHECKED' THEN pa.score END,
			CASE WHEN pa.status = 'RETURNED' OR (ps.show_result AND pa.status = 'CHECKED') THEN pa.comment END,
			(
				SELECT jsonb_agg(jsonb_build_object(
					'id', a.id,
					'practice_item_id', a.practice_item_id,
					'practice_attempt_id', a.practice_attempt_id,
					'answer', a.answer,
					'score', CASE WHEN ps.show_result AND pa.status = 'CHECKED' THEN a.score END,
					'review_comment', CASE WHEN pa.status = 'RETURNED' OR (ps.show_result AND pa.status = 'CHECKED') THEN a.review_comment END,
					'practice_attempt_answer_medias', (
						SELECT jsonb_agg(jsonb_build_object(
							'id', m.id,
							'practice_attempt_answer_id', m.practice_attempt_answer_id,
							'media_object_id', m.media_object_id,
							'annotations', CASE WHEN pa.status = 'RETURNED' OR (ps.show_result AND pa.status = 'CHECKED') THEN m.annotations END
						) ORDER BY m.id)
						FROM practice_attempt_answer_medias AS m
						WHERE m.practice_attempt_answer_id = a.id
					)
				) ORDER BY array_position(pa.questions_order, a.practice_item_id))
				FROM practice_attempt_answers AS a
				WHERE a.practice_attempt_id = pa.id
			)
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		JOIN practice_settings AS ps ON ps.practice_id = p.id
		WHERE pu.practice_id = $1 AND pu.user_id = $2 AND p.deleted_at IS NULL
		  AND (pa.id = $3 OR ($3::bigint IS NULL AND pa.status = 'IN_PROGRESS'))
		  AND (pa.status <> 'IN_PROGRESS' OR (
			  p.start_time <= NOW()
			  AND (pa.expires_at IS NULL OR pa.expires_at > NOW())
			  AND (COALESCE(pu.access_end_time, p.end_time) IS NULL OR COALESCE(pu.access_end_time, p.end_time) > NOW())
		  ))
		ORDER BY pa.attempt_number DESC
		LIMIT 1
	`

	err := pat.conn.QueryRow(context.Background(), query, practiceID, studentID, practiceAttemptID).Scan(
		&tutorID,
		&attempt.ID,
		&attempt.PracticeUserID,
		&attempt.StudentID,
		&attempt.Status,
		&attempt.AttemptNumber,
		&attempt.QuestionsOrder,
		&attempt.StartedAt,
		&attempt.ExpiresAt,
		&attempt.SubmittedAt,
		&attempt.CheckedAt,
		&attempt.Revision,
		&attempt.Score,
		&attempt.Comment,
		&attempt.PracticeAttemptAnswers,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, 0, nil
	}
	if err != nil {
		return nil, 0, fmt.Errorf("get practice attempt: %w", err)
	}

	return &attempt, tutorID, nil
}

func (pat *PracticeAttemptStorage) GetPendingPracticeAttempts(tutorID int64, params dto.GetWithPagination) ([]dto.PendingPracticeAttempt, int64, error) {
	var resAttempts []dto.PendingPracticeAttempt
	var count int64
	const filters = `
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE p.tutor_id = $1 AND p.deleted_at IS NULL AND pa.status = 'SUBMITTED'
		  AND NOT EXISTS (
		      SELECT 1
		      FROM practice_attempts AS newer
		      WHERE newer.practice_user_id = pa.practice_user_id
		        AND newer.attempt_number > pa.attempt_number AND newer.status <> 'IN_PROGRESS'
		  )
		  AND ($2 = '' OR strpos(lower(p.title), lower($2)) > 0 OR pu.user_id = ANY($3::bigint[]))
		  AND (COALESCE(cardinality($4::bigint[]), 0) = 0 OR pu.user_id = ANY($4::bigint[]))
	`
	query := `
		SELECT
			pa.id,
			p.id,
			p.title,
			p.subject_id,
			pu.user_id,
			pa.attempt_number,
			pa.submitted_at,
			COUNT(*) OVER ()
	` + filters + `
		ORDER BY pa.submitted_at, pa.id
		LIMIT NULLIF($5::bigint, 0) OFFSET $6
	`

	offset := (params.Page - 1) * params.Limit
	rows, err := pat.conn.Query(
		context.Background(), query,
		tutorID, params.Search, params.StudentIDs, params.GroupStudentIDs,
		params.Limit, offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("get pending practice attempts: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var oneAttempt dto.PendingPracticeAttempt
		err = rows.Scan(
			&oneAttempt.PracticeAttemptID,
			&oneAttempt.PracticeID,
			&oneAttempt.PracticeTitle,
			&oneAttempt.SubjectID,
			&oneAttempt.StudentID,
			&oneAttempt.AttemptNumber,
			&oneAttempt.SubmittedAt,
			&count,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan one pending practice attempt: %w", err)
		}

		resAttempts = append(resAttempts, oneAttempt)
	}

	if err = rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("read attempts: %w", err)
	}

	if count == 0 && offset > 0 {
		err = pat.conn.QueryRow(
			context.Background(), "SELECT COUNT(*)"+filters,
			tutorID, params.Search, params.StudentIDs, params.GroupStudentIDs,
		).Scan(&count)
		if err != nil {
			return nil, 0, fmt.Errorf("count attempts: %w", err)
		}
	}

	return resAttempts, count, nil
}

func (pat *PracticeAttemptStorage) GetPracticeAttempts(
	practiceID, tutorID int64,
	params dto.GetWithPagination,
) ([]dto.PracticeAttempt, int64, error) {
	var resAttempts []dto.PracticeAttempt
	var count int64
	const filters = `
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE p.id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
		  AND pa.status <> 'GRADING'
		  AND (($3 = '' AND COALESCE(cardinality($4::bigint[]), 0) = 0) OR pu.user_id = ANY($4::bigint[]))
		  AND ($5 = '' OR pa.status::text = $5)
	`
	query := `
		SELECT
			pa.id,
			pa.practice_user_id,
			pu.user_id,
			pa.status,
			pa.attempt_number,
			pa.started_at,
			CASE WHEN pa.status = 'IN_PROGRESS'
				THEN LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time))
				ELSE pa.expires_at
			END,
			pa.submitted_at,
			pa.checked_at,
			pa.revision,
			pa.score,
			pa.comment,
			COUNT(*) OVER ()
	` + filters + `
		ORDER BY pa.submitted_at DESC NULLS LAST, pa.id DESC
		LIMIT NULLIF($6::bigint, 0) OFFSET $7
	`

	offset := (params.Page - 1) * params.Limit
	rows, err := pat.conn.Query(
		context.Background(), query,
		practiceID, tutorID, params.Search, params.StudentIDs, params.Status,
		params.Limit, offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("get practice attempts: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var oneAttempt dto.PracticeAttempt
		err = rows.Scan(
			&oneAttempt.ID,
			&oneAttempt.PracticeUserID,
			&oneAttempt.StudentID,
			&oneAttempt.Status,
			&oneAttempt.AttemptNumber,
			&oneAttempt.StartedAt,
			&oneAttempt.ExpiresAt,
			&oneAttempt.SubmittedAt,
			&oneAttempt.CheckedAt,
			&oneAttempt.Revision,
			&oneAttempt.Score,
			&oneAttempt.Comment,
			&count,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan one practice attempt: %w", err)
		}

		resAttempts = append(resAttempts, oneAttempt)
	}

	if err = rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("read attempts: %w", err)
	}

	if count == 0 && offset > 0 {
		err = pat.conn.QueryRow(
			context.Background(), "SELECT COUNT(*)"+filters,
			practiceID, tutorID, params.Search, params.StudentIDs, params.Status,
		).Scan(&count)
		if err != nil {
			return nil, 0, fmt.Errorf("count attempts: %w", err)
		}
	}

	return resAttempts, count, nil
}

func (pat *PracticeAttemptStorage) GetPracticeAttemptByID(
	practiceID, tutorID, practiceAttemptID int64,
) (*dto.PracticeAttempt, error) {
	var attempt dto.PracticeAttempt
	query := `
		SELECT
			pa.id,
			pa.practice_user_id,
			pu.user_id,
			pa.status,
			pa.attempt_number,
			pa.questions_order,
			pa.started_at,
			CASE WHEN pa.status = 'IN_PROGRESS'
				THEN LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time))
				ELSE pa.expires_at
			END,
			pa.submitted_at,
			pa.checked_at,
			pa.revision,
			pa.score,
			pa.comment,
			(
				SELECT jsonb_agg(jsonb_build_object(
					'id', a.id,
					'practice_item_id', a.practice_item_id,
					'practice_attempt_id', a.practice_attempt_id,
					'answer', a.answer,
					'score', a.score,
					'review_comment', a.review_comment,
					'practice_attempt_answer_medias', (
						SELECT jsonb_agg(jsonb_build_object(
							'id', m.id,
							'practice_attempt_answer_id', m.practice_attempt_answer_id,
							'media_object_id', m.media_object_id,
							'annotations', m.annotations
						) ORDER BY m.id)
						FROM practice_attempt_answer_medias AS m
						WHERE m.practice_attempt_answer_id = a.id
					)
				) ORDER BY array_position(pa.questions_order, a.practice_item_id))
				FROM practice_attempt_answers AS a
				WHERE a.practice_attempt_id = pa.id
			)
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE p.id = $1 AND p.tutor_id = $2 AND pa.id = $3 AND p.deleted_at IS NULL
		  AND pa.status <> 'GRADING'
	`

	err := pat.conn.QueryRow(context.Background(), query, practiceID, tutorID, practiceAttemptID).Scan(
		&attempt.ID,
		&attempt.PracticeUserID,
		&attempt.StudentID,
		&attempt.Status,
		&attempt.AttemptNumber,
		&attempt.QuestionsOrder,
		&attempt.StartedAt,
		&attempt.ExpiresAt,
		&attempt.SubmittedAt,
		&attempt.CheckedAt,
		&attempt.Revision,
		&attempt.Score,
		&attempt.Comment,
		&attempt.PracticeAttemptAnswers,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice attempt by id: %w", err)
	}

	return &attempt, nil
}
