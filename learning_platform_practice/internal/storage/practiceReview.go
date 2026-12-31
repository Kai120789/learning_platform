package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
)

type PracticeReviewStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeReviewStorage(conn *pgxpool.Pool) *PracticeReviewStorage {
	return &PracticeReviewStorage{
		conn: conn,
	}
}

func (pr *PracticeReviewStorage) SavePracticeReviews(
	tutorID, practiceID, practiceAttemptID int64,
	reviews []dto.NewPracticeReview,
	comment *string,
	status enum.PracticeAttemptStatus,
) error {
	ctx := context.Background()
	tx, err := pr.conn.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin save practice reviews: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		UPDATE practice_attempts AS pa
		SET revision = pa.revision + 1, updated_at = NOW()
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pa.practice_user_id = pu.id AND p.tutor_id = $1 AND p.id = $2
		  AND pa.id = $3 AND pa.status = $4 AND p.deleted_at IS NULL
		RETURNING pa.id
	`
	var attemptID int64
	err = tx.QueryRow(ctx, query, tutorID, practiceID, practiceAttemptID, status).Scan(&attemptID)
	if err != nil {
		return fmt.Errorf("get practice attempt for review: %w", err)
	}

	if len(reviews) > 0 {
		query = `
			WITH incoming AS (
				SELECT *
				FROM jsonb_to_recordset($3::jsonb) AS r(
					practice_item_id bigint, score bigint, review_comment text, media_reviews jsonb
				)
			), saved AS (
				UPDATE practice_attempt_answers AS a
				SET score = CASE WHEN pi.grading_type <> 'NONE' THEN r.score END,
					review_comment = NULLIF(r.review_comment, ''),
					updated_at = NOW()
				FROM incoming AS r
				JOIN practice_items AS pi ON pi.id = r.practice_item_id AND pi.practice_id = $1
				WHERE a.practice_attempt_id = $2 AND a.practice_item_id = pi.id
				  AND r.score >= 0 AND (pi.max_score IS NULL OR r.score <= pi.max_score)
				  AND (pi.grading_type <> 'NONE' OR r.score = 0)
				RETURNING a.id, a.practice_item_id
			), media AS (
				SELECT s.id, m.practice_attempt_answer_media_id, m.annotations
				FROM saved AS s
				JOIN incoming AS r ON r.practice_item_id = s.practice_item_id
				CROSS JOIN LATERAL jsonb_to_recordset(r.media_reviews) AS m(
					practice_attempt_answer_media_id bigint, annotations jsonb
				)
			), saved_media AS (
				UPDATE practice_attempt_answer_medias AS m
				SET annotations = COALESCE(r.annotations, m.annotations), updated_at = NOW()
				FROM media AS r
				WHERE m.id = r.practice_attempt_answer_media_id AND m.practice_attempt_answer_id = r.id
				RETURNING m.id
			)
			SELECT (SELECT COUNT(*) FROM saved), (SELECT COUNT(*) FROM media), (SELECT COUNT(*) FROM saved_media)
		`
		var saved, media, savedMedia int
		err = tx.QueryRow(ctx, query, practiceID, attemptID, reviews).Scan(&saved, &media, &savedMedia)
		if err != nil {
			return fmt.Errorf("save practice reviews: %w", err)
		}
		if saved != len(reviews) || media != savedMedia {
			return fmt.Errorf("invalid practice answer, score or media")
		}
	}

	if status == enum.Checked {
		query = `
			UPDATE practice_attempts AS pa
			SET score = (
					SELECT COALESCE(SUM(a.score), 0)
					FROM practice_attempt_answers AS a
					JOIN practice_items AS pi ON pi.id = a.practice_item_id
					WHERE a.practice_attempt_id = pa.id AND pi.grading_type <> 'NONE'
				),
				comment = NULLIF(COALESCE($2, pa.comment), ''),
				checked_at = NOW()
			WHERE pa.id = $1
		`
		_, err = tx.Exec(ctx, query, attemptID, comment)
		if err != nil {
			return fmt.Errorf("update practice review: %w", err)
		}
	}

	if err = tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit practice reviews: %w", err)
	}
	return nil
}

func (pr *PracticeReviewStorage) CompletePracticeReview(
	tutorID, practiceID, practiceAttemptID int64,
	comment *string,
) error {
	ctx := context.Background()
	tx, err := pr.conn.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin complete practice review: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		SELECT pa.id
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE p.tutor_id = $1 AND p.id = $2 AND p.deleted_at IS NULL
		  AND pa.id = $3 AND pa.status = 'SUBMITTED'
		FOR UPDATE OF pa
	`
	var attemptID int64
	err = tx.QueryRow(ctx, query, tutorID, practiceID, practiceAttemptID).Scan(&attemptID)
	if err != nil {
		return fmt.Errorf("complete practice review: %w", err)
	}

	query = `
		UPDATE practice_attempts AS pa
		SET status = 'CHECKED', checked_at = NOW(), updated_at = NOW(),
			score = result.score, comment = NULLIF($2, ''), revision = pa.revision + 1
		FROM (
			SELECT COALESCE(SUM(a.score), 0) AS score
			FROM practice_attempt_answers AS a
			JOIN practice_items AS pi ON pi.id = a.practice_item_id
			WHERE a.practice_attempt_id = $1 AND pi.grading_type <> 'NONE'
			HAVING COUNT(*) = COUNT(a.score)
		) AS result
		WHERE pa.id = $1
		RETURNING pa.id
	`
	err = tx.QueryRow(ctx, query, attemptID, comment).Scan(&attemptID)
	if err != nil {
		return fmt.Errorf("not all practice answers are reviewed: %w", err)
	}

	if err = tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit complete practice review: %w", err)
	}
	return nil
}

func (pr *PracticeReviewStorage) ReturnPracticeAttempt(
	tutorID, practiceID, practiceAttemptID int64,
	comment *string,
) error {
	ctx := context.Background()
	tx, err := pr.conn.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin return practice attempt: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		SELECT pu.id
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
		WHERE p.tutor_id = $1 AND p.id = $2 AND pa.id = $3
		  AND p.deleted_at IS NULL AND pa.status IN ('SUBMITTED', 'CHECKED')
		FOR UPDATE OF pu, pa
	`
	var practiceUserID int64
	err = tx.QueryRow(ctx, query, tutorID, practiceID, practiceAttemptID).Scan(&practiceUserID)
	if err != nil {
		return fmt.Errorf("get practice attempt for return: %w", err)
	}

	query = `
		UPDATE practice_attempts
		SET status = 'RETURNED', comment = NULLIF($2, ''), checked_at = NULL,
			score = NULL, updated_at = NOW(), revision = revision + 1
		WHERE id = $1
	`
	_, err = tx.Exec(ctx, query, practiceAttemptID, comment)
	if err != nil {
		return fmt.Errorf("return practice attempt: %w", err)
	}

	query = `
		WITH attempts AS (
			SELECT COUNT(*) AS used
			FROM practice_attempts
			WHERE practice_user_id = $1
		)
		UPDATE practice_users AS pu
		SET additional_attempts = attempts.used + 1 - ps.max_attempts, updated_at = NOW()
		FROM practice_settings AS ps, attempts
		WHERE pu.id = $1 AND ps.practice_id = pu.practice_id AND ps.max_attempts IS NOT NULL
		  AND ps.max_attempts + pu.additional_attempts <= attempts.used
	`
	_, err = tx.Exec(ctx, query, practiceUserID)
	if err != nil {
		return fmt.Errorf("grant additional practice attempt: %w", err)
	}

	if err = tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit return practice attempt: %w", err)
	}
	return nil
}
