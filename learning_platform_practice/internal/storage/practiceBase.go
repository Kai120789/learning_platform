package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
)

type PracticeBaseStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeBaseStorage(
	conn *pgxpool.Pool,
) *PracticeBaseStorage {
	return &PracticeBaseStorage{
		conn: conn,
	}
}

func (p *PracticeBaseStorage) CreatePractice(newPractice dto.CreatePractice) (*models.Practice, error) {
	var resPractice models.Practice
	query := `
		INSERT INTO practices (title, description, tutor_id, subject_id)
		VALUES ($1, $2, $3, $4)
		RETURNING id, title, description, tutor_id, subject_id, practice_template_id, start_time, end_time
	`

	err := p.conn.QueryRow(
		context.Background(),
		query,
		newPractice.Title,
		newPractice.Description,
		newPractice.TutorID,
		newPractice.SubjectID,
	).Scan(
		&resPractice.ID,
		&resPractice.Title,
		&resPractice.Description,
		&resPractice.TutorID,
		&resPractice.SubjectID,
		&resPractice.PracticeTemplateID,
		&resPractice.StartTime,
		&resPractice.EndTime,
	)
	if err != nil {
		return nil, fmt.Errorf("insert new practice: %w", err)
	}

	return &resPractice, nil
}

func (p *PracticeBaseStorage) GetPracticeByID(practiceID, tutorID int64) (*models.Practice, error) {
	var resPractice models.Practice
	query := `
		SELECT
			p.id,
			p.title,
			p.description,
			p.tutor_id,
			p.subject_id,
			p.practice_template_id,
			p.start_time,
			p.end_time,
			EXISTS (
				SELECT 1
				FROM practice_users AS pu
				JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
				WHERE pu.practice_id = p.id
			) OR EXISTS (
				SELECT 1
				FROM practice_attempts AS pa
				WHERE pa.practice_user_id IS NULL
				  AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
			) AS has_attempts
		FROM practices p
		WHERE p.id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
	`

	err := p.conn.QueryRow(
		context.Background(),
		query,
		practiceID,
		tutorID,
	).Scan(
		&resPractice.ID,
		&resPractice.Title,
		&resPractice.Description,
		&resPractice.TutorID,
		&resPractice.SubjectID,
		&resPractice.PracticeTemplateID,
		&resPractice.StartTime,
		&resPractice.EndTime,
		&resPractice.HasAttempts,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice by id: %w", err)
	}

	return &resPractice, nil
}

func (p *PracticeBaseStorage) GetPracticesByTutorID(tutorID int64, params dto.GetWithPagination) ([]models.Practice, int64, error) {
	var resPractices []models.Practice
	var count int64
	const filters = `
		FROM practices AS p
		WHERE p.tutor_id = $1 AND p.deleted_at IS NULL
		  AND ($2 = '' OR strpos(lower(concat_ws(' ', p.title, p.description)), lower($2)) > 0)
		  AND ($3::bigint IS NULL OR p.subject_id = $3)
	`
	query := `
		SELECT
			p.id,
			p.title,
			p.description,
			p.tutor_id,
			p.subject_id,
			p.practice_template_id,
			p.start_time,
			p.end_time,
			EXISTS (
				SELECT 1
				FROM practice_users AS pu
				JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
				WHERE pu.practice_id = p.id
			) OR EXISTS (
				SELECT 1
				FROM practice_attempts AS pa
				WHERE pa.practice_user_id IS NULL
				  AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
			) AS has_attempts,
			COUNT(*) OVER ()
	` + filters + `
		ORDER BY p.created_at DESC, p.id DESC
		LIMIT NULLIF($4::bigint, 0) OFFSET $5
	`

	offset := (params.Page - 1) * params.Limit
	rows, err := p.conn.Query(
		context.Background(), query,
		tutorID, params.Search, params.SubjectID,
		params.Limit, offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("get practices by tutor id: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePractice models.Practice
		err = rows.Scan(
			&onePractice.ID,
			&onePractice.Title,
			&onePractice.Description,
			&onePractice.TutorID,
			&onePractice.SubjectID,
			&onePractice.PracticeTemplateID,
			&onePractice.StartTime,
			&onePractice.EndTime,
			&onePractice.HasAttempts,
			&count,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan one practice: %w", err)
		}

		resPractices = append(resPractices, onePractice)
	}

	if err = rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("read practices: %w", err)
	}

	if count == 0 && offset > 0 {
		err = p.conn.QueryRow(
			context.Background(), "SELECT COUNT(*)"+filters,
			tutorID, params.Search, params.SubjectID,
		).Scan(&count)
		if err != nil {
			return nil, 0, fmt.Errorf("count practices: %w", err)
		}
	}

	return resPractices, count, nil
}

func (p *PracticeBaseStorage) UpdatePractice(updPractice dto.UpdatePractice) error {
	query := `
		UPDATE practices
		SET
		    title = COALESCE($3, title),
		    description = CASE WHEN $7 THEN NULL ELSE COALESCE($4, description) END,
		    subject_id = CASE WHEN $6 THEN NULL ELSE COALESCE($5, subject_id) END,
			updated_at = NOW()
		WHERE id = $1 AND tutor_id = $2 AND deleted_at IS NULL
	`

	_, err := p.conn.Exec(
		context.Background(),
		query,
		updPractice.PracticeID,
		updPractice.TutorID,
		updPractice.Title,
		updPractice.Description,
		updPractice.SubjectID,
		updPractice.ClearSubject,
		updPractice.ClearDescription,
	)
	if err != nil {
		return fmt.Errorf("update practice: %w", err)
	}

	return nil
}

func (p *PracticeBaseStorage) UpdatePracticeTime(updPracticeTime dto.UpdatePracticeTime) error {
	query := `
		UPDATE practices
		SET
		    start_time = $3,
		    end_time = $4,
			updated_at = NOW()
		WHERE id = $1 AND tutor_id = $2 AND deleted_at IS NULL
	`

	_, err := p.conn.Exec(
		context.Background(),
		query,
		updPracticeTime.PracticeID,
		updPracticeTime.TutorID,
		updPracticeTime.StartTime,
		updPracticeTime.EndTime,
	)
	if err != nil {
		return fmt.Errorf("update practice time: %w", err)
	}

	return nil
}

func (p *PracticeBaseStorage) DeleteOnePractice(practiceID, tutorID int64) error {
	query := `
		UPDATE practices
		SET deleted_at = NOW()
		WHERE id = $1
		  AND tutor_id = $2
		  AND deleted_at IS NULL
	`

	_, err := p.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
	)
	if err != nil {
		return fmt.Errorf("delete one practice: %w", err)
	}

	return nil
}

func (p *PracticeBaseStorage) DeletePractices(practiceIDs []int64, tutorID int64) error {
	query := `
		UPDATE practices
		SET deleted_at = NOW()
		WHERE id = ANY($1::bigint[])
		  AND tutor_id = $2
		  AND deleted_at IS NULL
	`

	_, err := p.conn.Exec(
		context.Background(),
		query,
		practiceIDs,
		tutorID,
	)
	if err != nil {
		return fmt.Errorf("delete practices: %w", err)
	}

	return nil
}

func (p *PracticeBaseStorage) DuplicatePractice(practiceID, tutorID int64) (int64, error) {
	var newID int64
	query := `
		WITH created AS (
		    INSERT INTO practices (
		        title, description, tutor_id, subject_id, practice_template_id, start_time, end_time
		    )
		    SELECT p.title, p.description, p.tutor_id, p.subject_id, p.practice_template_id, p.start_time, p.end_time
		    FROM practices AS p
		    JOIN practice_settings AS ps ON ps.practice_id = p.id
		    WHERE p.id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
		    RETURNING id
		), settings AS (
		    INSERT INTO practice_settings (
		        practice_id, max_attempts, attempt_duration_min, shuffle_questions, show_result, show_answers
		    )
		    SELECT c.id, ps.max_attempts, ps.attempt_duration_min, ps.shuffle_questions, ps.show_result, ps.show_answers
		    FROM practice_settings AS ps
		    CROSS JOIN created AS c
		    WHERE ps.practice_id = $1
		), items AS (
		    INSERT INTO practice_items (
		        practice_id, serial_number, type, grading_type, max_score, content
		    )
		    SELECT c.id, i.serial_number, i.type, i.grading_type, i.max_score, i.content
		    FROM practice_items AS i
		    CROSS JOIN created AS c
		    WHERE i.practice_id = $1
		    RETURNING id, serial_number
		), medias AS (
		    INSERT INTO practice_item_medias (practice_item_id, media_object_id)
		    SELECT n.id, m.media_object_id
		    FROM practice_items AS i
		    JOIN items AS n ON n.serial_number = i.serial_number
		    JOIN practice_item_medias AS m ON m.practice_item_id = i.id
		    WHERE i.practice_id = $1
		    ORDER BY m.id
		)
		SELECT id FROM created
	`
	err := p.conn.QueryRow(
		context.Background(),
		query,
		practiceID,
		tutorID,
	).Scan(&newID)
	if err != nil {
		return 0, fmt.Errorf("duplicate practice: %w", err)
	}

	return newID, nil
}

func (p *PracticeBaseStorage) GetPracticesByStudentID(studentID int64, params dto.GetWithPagination) ([]dto.StudentPracticePreview, int64, error) {
	var resPracticesPreviews []dto.StudentPracticePreview
	var count int64
	const filters = `
		FROM practices AS p
		JOIN practice_users AS pu ON pu.practice_id = p.id
		JOIN practice_settings AS ps ON ps.practice_id = p.id
		LEFT JOIN LATERAL (
			SELECT
				pa.id,
				pa.status,
				pa.score,
				COUNT(*) OVER () AS used_attempts
			FROM practice_attempts AS pa
			WHERE pa.practice_user_id = pu.id
			ORDER BY pa.attempt_number DESC
			LIMIT 1
		) AS pa ON TRUE
		LEFT JOIN LATERAL (
			SELECT COUNT(*) AS items_count
			FROM practice_items AS pi
			WHERE pi.practice_id = p.id
		) AS pi ON TRUE
		WHERE pu.user_id = $1
		  AND p.deleted_at IS NULL
		  AND ($2 = '' OR strpos(lower(concat_ws(' ', p.title, p.description)), lower($2)) > 0)
		  AND ($3::bigint IS NULL OR p.subject_id = $3)
		  AND (
		      $4 IN ('', 'all')
		      OR ($4 = 'sent' AND pa.status IN ('GRADING', 'SUBMITTED', 'CHECKED'))
		      OR ($4 = 'todo'
		          AND pi.items_count > 0
		          AND p.start_time <= NOW()
		          AND (COALESCE(pu.access_end_time, p.end_time) IS NULL
		               OR COALESCE(pu.access_end_time, p.end_time) > NOW())
		          AND (pa.status = 'IN_PROGRESS' OR ps.max_attempts IS NULL
		               OR COALESCE(pa.used_attempts, 0) < ps.max_attempts + pu.additional_attempts)
		      )
		  )
	`
	query := `
		SELECT
			p.id,
			p.title,
			p.description,
			p.tutor_id,
			p.subject_id,
			ps.max_attempts,
			pu.additional_attempts,
			COALESCE(pa.used_attempts, 0),
			p.start_time,
			COALESCE(pu.access_end_time, p.end_time),
			pa.status,
			pa.id,
			CASE
				WHEN ps.show_result AND pa.status = 'CHECKED'
				THEN pa.score
			END AS score,
			ps.attempt_duration_min,
			pi.items_count,
			COUNT(*) OVER ()
	` + filters + `
		ORDER BY p.start_time DESC, p.id DESC
		LIMIT NULLIF($5::bigint, 0) OFFSET $6
	`

	offset := (params.Page - 1) * params.Limit
	rows, err := p.conn.Query(
		context.Background(), query,
		studentID, params.Search, params.SubjectID, params.Status,
		params.Limit, offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("get practices by student id: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticePreview dto.StudentPracticePreview

		err = rows.Scan(
			&onePracticePreview.ID,
			&onePracticePreview.Title,
			&onePracticePreview.Description,
			&onePracticePreview.TutorID,
			&onePracticePreview.SubjectID,
			&onePracticePreview.MaxAttempts,
			&onePracticePreview.AdditionalAttempts,
			&onePracticePreview.UsedAttempts,
			&onePracticePreview.StartTime,
			&onePracticePreview.AccessEndTime,
			&onePracticePreview.LastAttemptStatus,
			&onePracticePreview.LastAttemptID,
			&onePracticePreview.Score,
			&onePracticePreview.AttemptDurationMin,
			&onePracticePreview.ItemsCount,
			&count,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan one practice preview: %w", err)
		}

		resPracticesPreviews = append(resPracticesPreviews, onePracticePreview)
	}

	if err = rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("read practices: %w", err)
	}

	if count == 0 && offset > 0 {
		err = p.conn.QueryRow(
			context.Background(), "SELECT COUNT(*)"+filters,
			studentID, params.Search, params.SubjectID, params.Status,
		).Scan(&count)
		if err != nil {
			return nil, 0, fmt.Errorf("count practices: %w", err)
		}
	}

	return resPracticesPreviews, count, nil
}
