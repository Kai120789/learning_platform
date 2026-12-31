package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
)

type TemplateToPracticeStorage struct {
	conn *pgxpool.Pool
}

func NewTemplateToPracticeStorage(
	conn *pgxpool.Pool,
) *TemplateToPracticeStorage {
	return &TemplateToPracticeStorage{
		conn: conn,
	}
}

func (pt *TemplateToPracticeStorage) SavePracticeAsTemplate(practiceID, tutorID int64) (int64, error) {
	var newID int64
	query := `
		WITH created AS (
		    INSERT INTO practice_templates (title, description, tutor_id, subject_id)
		    SELECT title, description, tutor_id, subject_id
		    FROM practices
		    WHERE id = $1 AND tutor_id = $2 AND deleted_at IS NULL
		    RETURNING id
		), items AS (
		    INSERT INTO practice_template_items (
		        practice_template_id, serial_number, type, grading_type, max_score, content
		    )
		    SELECT c.id, i.serial_number, i.type, i.grading_type, i.max_score, i.content
		    FROM practice_items AS i
		    CROSS JOIN created AS c
		    WHERE i.practice_id = $1
		    RETURNING id, serial_number
		), medias AS (
		    INSERT INTO practice_template_item_medias (practice_template_item_id, media_object_id)
		    SELECT n.id, m.media_object_id
		    FROM practice_items AS i
		    JOIN items AS n ON n.serial_number = i.serial_number
		    JOIN practice_item_medias AS m ON m.practice_item_id = i.id
		    WHERE i.practice_id = $1
		    ORDER BY m.id
		)
		SELECT id FROM created
	`
	err := pt.conn.QueryRow(context.Background(), query, practiceID, tutorID).Scan(&newID)
	if err != nil {
		return 0, fmt.Errorf("save practice as template: %w", err)
	}

	return newID, nil
}

func (pt *TemplateToPracticeStorage) CreatePracticeFromTemplate(templateID, tutorID int64) (int64, error) {
	var newID int64
	query := `
		WITH created AS (
		    INSERT INTO practices (title, description, tutor_id, subject_id, practice_template_id)
		    SELECT title, description, tutor_id, subject_id, id
		    FROM practice_templates
		    WHERE id = $1 AND tutor_id = $2
		    RETURNING id
		), settings AS (
		    INSERT INTO practice_settings (practice_id)
		    SELECT id FROM created
		), items AS (
		    INSERT INTO practice_items (
		        practice_id, serial_number, type, grading_type, max_score, content
		    )
		    SELECT c.id, i.serial_number, i.type, i.grading_type, i.max_score, i.content
		    FROM practice_template_items AS i
		    CROSS JOIN created AS c
		    WHERE i.practice_template_id = $1
		    RETURNING id, serial_number
		), medias AS (
		    INSERT INTO practice_item_medias (practice_item_id, media_object_id)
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
		return 0, fmt.Errorf("create practice from template: %w", err)
	}

	return newID, nil
}
