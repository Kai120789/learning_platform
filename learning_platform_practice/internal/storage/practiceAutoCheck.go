package storage

import (
	"context"
	"errors"
	"fmt"
	"github.com/jackc/pgx/v5"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
)

func (pat *PracticeAttemptStorage) SubmitAllExpiredPracticeAttempts(ctx context.Context) (int64, error) {
	query := `
		WITH expired AS (
			SELECT pa.id, LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time)) AS deadline
			FROM practice_attempts AS pa
			JOIN practice_users AS pu ON pu.id = pa.practice_user_id
			JOIN practices AS p ON p.id = pu.practice_id
			WHERE pa.status = 'IN_PROGRESS' AND p.deleted_at IS NULL
			  AND LEAST(pa.expires_at, COALESCE(pu.access_end_time, p.end_time)) <= statement_timestamp()
			ORDER BY pa.expires_at, pa.id
			LIMIT 100
			FOR UPDATE OF pa SKIP LOCKED
		)
		UPDATE practice_attempts AS pa
		SET status = 'GRADING', submitted_at = e.deadline, expires_at = e.deadline,
			updated_at = NOW(), revision = pa.revision + 1
		FROM expired AS e
		WHERE pa.id = e.id AND pa.status = 'IN_PROGRESS'
	`
	result, err := pat.conn.Exec(ctx, query)
	if err != nil {
		return 0, fmt.Errorf("submit expired practice attempts: %w", err)
	}
	return result.RowsAffected(), nil
}

func (pat *PracticeAttemptStorage) AutoCheckNextPracticeAttempt(
	ctx context.Context,
	check func(dto.PracticeCheckItem) *int64,
) (bool, error) {
	tx, err := pat.conn.Begin(ctx)
	if err != nil {
		return false, fmt.Errorf("begin practice auto check: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		SELECT pa.id, pu.practice_id
		FROM practice_attempts AS pa
		JOIN practice_users AS pu ON pu.id = pa.practice_user_id
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pa.status = 'GRADING' AND p.deleted_at IS NULL
		ORDER BY pa.submitted_at, pa.id
		LIMIT 1
		FOR UPDATE OF pa SKIP LOCKED
	`
	var attemptID, practiceID int64
	err = tx.QueryRow(ctx, query).Scan(&attemptID, &practiceID)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("lock practice for auto check: %w", err)
	}

	query = `
		SELECT pi.id, pi.type, pi.grading_type, pi.max_score, pi.content, a.answer,
			   EXISTS (SELECT 1 FROM practice_attempt_answer_medias WHERE practice_attempt_answer_id = a.id)
		FROM practice_attempts AS pa
		JOIN practice_items AS pi ON pi.id = ANY(pa.questions_order) AND pi.practice_id = $2
		LEFT JOIN practice_attempt_answers AS a ON a.practice_attempt_id = pa.id AND a.practice_item_id = pi.id
		WHERE pa.id = $1 AND pi.grading_type <> 'NONE' AND pi.type <> 'THEORY'
	`
	rows, err := tx.Query(ctx, query, attemptID, practiceID)
	if err != nil {
		return false, fmt.Errorf("get practice answers for auto check: %w", err)
	}
	defer rows.Close()

	status := enum.Checked
	var total int64
	var itemIDs, scores []int64
	for rows.Next() {
		var item dto.PracticeCheckItem
		err = rows.Scan(&item.ID, &item.Type, &item.GradingType, &item.MaxScore, &item.Content, &item.Answer, &item.HasMedia)
		if err != nil {
			return false, fmt.Errorf("scan practice answer for auto check: %w", err)
		}
		score := check(item)
		if score == nil {
			status = enum.Submitted
			continue
		}
		total += *score
		itemIDs = append(itemIDs, item.ID)
		scores = append(scores, *score)
	}
	if err = rows.Err(); err != nil {
		return false, fmt.Errorf("read practice answers for auto check: %w", err)
	}

	if len(itemIDs) > 0 {
		query = `
			INSERT INTO practice_attempt_answers (practice_attempt_id, practice_item_id, answer, score)
			SELECT $1, item_id, '{}'::jsonb, score
			FROM unnest($2::bigint[], $3::bigint[]) AS grades(item_id, score)
			ON CONFLICT (practice_attempt_id, practice_item_id)
			DO UPDATE SET score = EXCLUDED.score, updated_at = NOW()
		`
		_, err = tx.Exec(ctx, query, attemptID, itemIDs, scores)
		if err != nil {
			return false, fmt.Errorf("save automatic scores: %w", err)
		}
	}
	query = `
		UPDATE practice_attempts
		SET status = $2, score = CASE WHEN $2::practice_attempt_status_enum = 'CHECKED' THEN $3::bigint END,
			checked_at = CASE WHEN $2::practice_attempt_status_enum = 'CHECKED' THEN NOW() END,
			updated_at = NOW(), revision = revision + 1
		WHERE id = $1
	`
	_, err = tx.Exec(ctx, query, attemptID, status, total)
	if err != nil {
		return false, fmt.Errorf("finish practice auto check: %w", err)
	}
	if err = tx.Commit(ctx); err != nil {
		return false, fmt.Errorf("commit practice auto check: %w", err)
	}
	return true, nil
}
