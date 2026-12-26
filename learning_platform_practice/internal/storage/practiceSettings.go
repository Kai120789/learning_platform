package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
)

type PracticeSettingsStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeSettingsStorage(
	conn *pgxpool.Pool,
) *PracticeSettingsStorage {
	return &PracticeSettingsStorage{
		conn: conn,
	}
}

func (ps *PracticeSettingsStorage) CreatePracticeSettings(
	practiceID int64,
	newSettings dto.CreatePracticeSettings,
) (*models.PracticeSettings, error) {
	var resSettings models.PracticeSettings
	query := `
		INSERT INTO practice_settings (practice_id, max_attempts, attempt_duration_min, shuffle_questions, show_result, show_answers)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING practice_id, max_attempts, attempt_duration_min, shuffle_questions, show_result, show_answers
	`

	err := ps.conn.QueryRow(
		context.Background(),
		query,
		practiceID,
		newSettings.MaxAttempts,
		newSettings.AttemptDurationMin,
		newSettings.ShuffleQuestions,
		newSettings.ShowResult,
		newSettings.ShowAnswers,
	).Scan(
		&resSettings.PracticeID,
		&resSettings.MaxAttempts,
		&resSettings.AttemptDurationMin,
		&resSettings.ShuffleQuestions,
		&resSettings.ShowResult,
		&resSettings.ShowAnswers,
	)
	if err != nil {
		return nil, fmt.Errorf("create practice settings: %w", err)
	}

	return &resSettings, nil
}

func (ps *PracticeSettingsStorage) UpdatePracticeSettings(
	tutorID int64,
	updSettings dto.PracticeSettings,
) (*models.PracticeSettings, error) {
	var resSettings models.PracticeSettings
	query := `
		UPDATE practice_settings AS ps
		SET 
			max_attempts = $3, 
			attempt_duration_min = $4, 
			shuffle_questions = $5, 
			show_result = $6, 
			show_answers = $7,
			updated_at = NOW()
		FROM practices AS p
		WHERE p.id = ps.practice_id AND p.tutor_id = $1  AND ps.practice_id = $2 AND p.deleted_at IS NULL
		RETURNING ps.practice_id, ps.max_attempts, ps.attempt_duration_min, ps.shuffle_questions, ps.show_result, ps.show_answers
	`

	err := ps.conn.QueryRow(
		context.Background(),
		query,
		tutorID,
		updSettings.PracticeID,
		updSettings.MaxAttempts,
		updSettings.AttemptDurationMin,
		updSettings.ShuffleQuestions,
		updSettings.ShowResult,
		updSettings.ShowAnswers,
	).Scan(
		&resSettings.PracticeID,
		&resSettings.MaxAttempts,
		&resSettings.AttemptDurationMin,
		&resSettings.ShuffleQuestions,
		&resSettings.ShowResult,
		&resSettings.ShowAnswers,
	)
	if err != nil {
		return nil, fmt.Errorf("update practice settings: %w", err)
	}

	return &resSettings, nil
}

func (ps *PracticeSettingsStorage) GetOnePracticeSettings(tutorID, practiceID int64) (*models.PracticeSettings, error) {
	var resSettings models.PracticeSettings
	query := `
		SELECT 
		    ps.practice_id, 
		    ps.max_attempts, 
		    ps.attempt_duration_min, 
		    ps.shuffle_questions, 
		    ps.show_result, 
		    ps.show_answers
		FROM practice_settings AS ps
		JOIN practices AS p ON p.id = ps.practice_id
		WHERE p.tutor_id = $1 
		  AND ps.practice_id = $2 
		  AND p.deleted_at IS NULL
	`

	err := ps.conn.QueryRow(
		context.Background(),
		query,
		tutorID,
		practiceID,
	).Scan(
		&resSettings.PracticeID,
		&resSettings.MaxAttempts,
		&resSettings.AttemptDurationMin,
		&resSettings.ShuffleQuestions,
		&resSettings.ShowResult,
		&resSettings.ShowAnswers,
	)
	if err != nil {
		return nil, fmt.Errorf("get one practice settings: %w", err)
	}

	return &resSettings, nil
}

func (ps *PracticeSettingsStorage) GetPracticesSettings(
	tutorID int64,
	practiceIDs []int64,
) ([]models.PracticeSettings, error) {
	var resSettings []models.PracticeSettings
	query := `
		SELECT
			ps.practice_id,
			ps.max_attempts,
			ps.attempt_duration_min,
			ps.shuffle_questions,
			ps.show_result,
			ps.show_answers
		FROM practice_settings AS ps
		JOIN practices AS p ON p.id = ps.practice_id
		WHERE p.tutor_id = $1 
		  AND ps.practice_id = ANY($2::bigint[]) 
		  AND p.deleted_at IS NULL
	`

	rows, err := ps.conn.Query(
		context.Background(),
		query,
		tutorID,
		practiceIDs,
	)
	if err != nil {
		return nil, fmt.Errorf("get practices settings: %w", err)
	}

	for rows.Next() {
		var oneSettings models.PracticeSettings

		err = rows.Scan(
			&oneSettings.PracticeID,
			&oneSettings.MaxAttempts,
			&oneSettings.AttemptDurationMin,
			&oneSettings.ShuffleQuestions,
			&oneSettings.ShowResult,
			&oneSettings.ShowAnswers,
		)
		if err != nil {
			return nil, fmt.Errorf("get practices settings: %w", err)
		}

		resSettings = append(resSettings, oneSettings)
	}

	return resSettings, nil
}
