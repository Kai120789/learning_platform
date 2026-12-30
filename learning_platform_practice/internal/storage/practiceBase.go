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
		INSERT INTO practices (title, description, tutor_id)
		VALUES ($1, $2, $3)
		RETURNING id, title, description, tutor_id, practice_template_id, start_time, end_time
	`

	err := p.conn.QueryRow(
		context.Background(),
		query,
		newPractice.Title,
		newPractice.Description,
		newPractice.TutorID,
	).Scan(
		&resPractice.ID,
		&resPractice.Title,
		&resPractice.Description,
		&resPractice.TutorID,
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
			p.practice_template_id,
			p.start_time,
			p.end_time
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
		&resPractice.PracticeTemplateID,
		&resPractice.StartTime,
		&resPractice.EndTime,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice by id: %w", err)
	}

	return &resPractice, nil
}

func (p *PracticeBaseStorage) GetPracticesByTutorID(tutorID int64) ([]models.Practice, error) {
	var resPractices []models.Practice
	query := `
		SELECT
			id,
			title,
			description,
			tutor_id,
			practice_template_id,
			start_time,
			end_time
		FROM practices
		WHERE tutor_id = $1
		  AND deleted_at IS NULL
		ORDER BY created_at DESC, id DESC
	`

	rows, err := p.conn.Query(
		context.Background(),
		query,
		tutorID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practices by tutor id: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePractice models.Practice
		err = rows.Scan(
			&onePractice.ID,
			&onePractice.Title,
			&onePractice.Description,
			&onePractice.TutorID,
			&onePractice.PracticeTemplateID,
			&onePractice.StartTime,
			&onePractice.EndTime,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one pracitce: %w", err)
		}

		resPractices = append(resPractices, onePractice)
	}

	return resPractices, nil
}

func (p *PracticeBaseStorage) UpdatePractice(updPractice dto.UpdatePractice) error {
	query := `
		UPDATE practices
		SET
		    title = $3,
		    description = $4,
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
		        title, description, tutor_id, practice_template_id, start_time, end_time
		    )
		    SELECT p.title, p.description, p.tutor_id, p.practice_template_id, p.start_time, p.end_time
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

func (p *PracticeBaseStorage) GetPracticesByStudentID(studentID int64) ([]dto.StudentPracticePreview, error) {
	var resPracticesPreviews []dto.StudentPracticePreview
	query := `
		SELECT
			p.id,
			p.title,
			p.description,
			p.tutor_id,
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
			pi.items_count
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
		ORDER BY p.start_time DESC, p.id DESC
	`

	rows, err := p.conn.Query(
		context.Background(),
		query,
		studentID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practices by student id: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticePreview dto.StudentPracticePreview

		err = rows.Scan(
			&onePracticePreview.ID,
			&onePracticePreview.Title,
			&onePracticePreview.Description,
			&onePracticePreview.TutorID,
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
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice preview: %w", err)
		}

		resPracticesPreviews = append(resPracticesPreviews, onePracticePreview)
	}

	return resPracticesPreviews, nil
}
