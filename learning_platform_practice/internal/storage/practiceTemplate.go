package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
)

type PracticeTemplateStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeTemplateStorage(
	conn *pgxpool.Pool,
) *PracticeTemplateStorage {
	return &PracticeTemplateStorage{
		conn: conn,
	}
}

func (pt *PracticeTemplateStorage) CreatePracticeTemplate(newTemplate dto.CreatePracticeTemplate) (*models.PracticeTemplate, error) {
	var template models.PracticeTemplate
	query := `
		INSERT INTO practice_templates (title, description, tutor_id, subject_id)
		VALUES ($1, $2, $3, $4)
		RETURNING id, title, description, tutor_id, subject_id
	`

	err := pt.conn.QueryRow(
		context.Background(),
		query,
		newTemplate.Title,
		newTemplate.Description,
		newTemplate.TutorID,
		newTemplate.SubjectID,
	).Scan(
		&template.ID,
		&template.Title,
		&template.Description,
		&template.TutorID,
		&template.SubjectID,
	)
	if err != nil {
		return nil, fmt.Errorf("create practice template: %w", err)
	}
	return &template, nil
}

func (pt *PracticeTemplateStorage) GetPracticeTemplates(tutorID int64, params dto.GetWithPagination) ([]models.PracticeTemplate, int64, error) {
	var resPracticeTemplates []models.PracticeTemplate
	var count int64
	const filters = `
		FROM practice_templates
		WHERE tutor_id = $1
		  AND ($2 = '' OR strpos(lower(concat_ws(' ', title, description)), lower($2)) > 0)
		  AND ($3::bigint IS NULL OR subject_id = $3)
	`
	query := `
		SELECT
			id,
			title,
			description,
			tutor_id,
			subject_id,
			created_at,
			updated_at,
			COUNT(*) OVER ()
	` + filters + `
		ORDER BY id DESC
		LIMIT NULLIF($4::bigint, 0) OFFSET $5
	`

	offset := (params.Page - 1) * params.Limit
	rows, err := pt.conn.Query(
		context.Background(), query,
		tutorID, params.Search, params.SubjectID,
		params.Limit, offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("get practice templates: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeTemplate models.PracticeTemplate
		err = rows.Scan(
			&onePracticeTemplate.ID,
			&onePracticeTemplate.Title,
			&onePracticeTemplate.Description,
			&onePracticeTemplate.TutorID,
			&onePracticeTemplate.SubjectID,
			&onePracticeTemplate.CreatedAt,
			&onePracticeTemplate.UpdatedAt,
			&count,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan one practice template: %w", err)
		}

		resPracticeTemplates = append(resPracticeTemplates, onePracticeTemplate)
	}
	if err = rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("read practice templates: %w", err)
	}

	if count == 0 && offset > 0 {
		err = pt.conn.QueryRow(
			context.Background(), "SELECT COUNT(*)"+filters,
			tutorID, params.Search, params.SubjectID,
		).Scan(&count)
		if err != nil {
			return nil, 0, fmt.Errorf("count practice templates: %w", err)
		}
	}

	return resPracticeTemplates, count, nil
}

func (pt *PracticeTemplateStorage) GetPracticeTemplateByID(templateID, tutorID int64) (*models.PracticeTemplate, error) {
	var template models.PracticeTemplate
	query := `
		SELECT id, title, description, tutor_id, subject_id
		FROM practice_templates
		WHERE id = $1 AND tutor_id = $2
	`

	err := pt.conn.QueryRow(
		context.Background(),
		query,
		templateID,
		tutorID,
	).Scan(
		&template.ID,
		&template.Title,
		&template.Description,
		&template.TutorID,
		&template.SubjectID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice template: %w", err)
	}
	return &template, nil
}

func (pt *PracticeTemplateStorage) UpdatePracticeTemplate(upd dto.UpdatePracticeTemplate) error {
	query := `
		UPDATE practice_templates
		SET 
		    title = COALESCE($3, title),
		    description = CASE WHEN $7 THEN NULL ELSE COALESCE($4, description) END,
		    subject_id = CASE WHEN $6 THEN NULL ELSE COALESCE($5, subject_id) END,
		    updated_at = NOW()
		WHERE id = $1 AND tutor_id = $2
	`
	_, err := pt.conn.Exec(
		context.Background(),
		query,
		upd.PracticeTemplateID,
		upd.TutorID,
		upd.Title,
		upd.Description,
		upd.SubjectID,
		upd.ClearSubject,
		upd.ClearDescription,
	)
	if err != nil {
		return fmt.Errorf("update practice template: %w", err)
	}

	return nil
}

func (pt *PracticeTemplateStorage) DeletePracticeTemplates(templateIDs []int64, tutorID int64) error {
	query := `
		DELETE FROM practice_templates
		WHERE id = ANY($1::bigint[])
		  AND tutor_id = $2
	`

	_, err := pt.conn.Exec(
		context.Background(),
		query,
		templateIDs,
		tutorID,
	)
	if err != nil {
		return fmt.Errorf("delete practice templates: %w", err)
	}

	return nil
}

func (pt *PracticeTemplateStorage) DuplicatePracticeTemplate(templateID, tutorID int64) (int64, error) {
	var newID int64
	query := `
		WITH created AS (
		    INSERT INTO practice_templates (title, description, tutor_id, subject_id)
		    SELECT title, description, tutor_id, subject_id
		    FROM practice_templates
		    WHERE id = $1 AND tutor_id = $2
		    RETURNING id
		), items AS (
		    INSERT INTO practice_template_items (
		        practice_template_id, serial_number, type, grading_type, max_score, content
		    )
		    SELECT c.id, i.serial_number, i.type, i.grading_type, i.max_score, i.content
		    FROM practice_template_items AS i
		    CROSS JOIN created AS c
		    WHERE i.practice_template_id = $1
		    RETURNING id, serial_number
		), medias AS (
		    INSERT INTO practice_template_item_medias (practice_template_item_id, media_object_id)
		    SELECT n.id, m.media_object_id
		    FROM practice_template_items AS i
		    JOIN items AS n ON n.serial_number = i.serial_number
		    JOIN practice_template_item_medias AS m ON m.practice_template_item_id = i.id
		    WHERE i.practice_template_id = $1
		    ORDER BY m.id
		)
		SELECT id FROM created
	`
	err := pt.conn.QueryRow(context.Background(), query, templateID, tutorID).Scan(&newID)
	if err != nil {
		return 0, fmt.Errorf("duplicate practice template: %w", err)
	}

	return newID, nil
}
