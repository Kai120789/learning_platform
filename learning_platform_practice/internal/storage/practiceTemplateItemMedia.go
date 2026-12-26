package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/models"
)

type PracticeTemplateItemMediaStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeTemplateItemMediaStorage(
	conn *pgxpool.Pool,
) *PracticeTemplateItemMediaStorage {
	return &PracticeTemplateItemMediaStorage{
		conn: conn,
	}
}

func (pt *PracticeTemplateItemMediaStorage) CreatePracticeTemplateItemMedias(
	practiceTemplateItemID int64,
	mediaObjectIDs []string,
) ([]models.PracticeTemplateItemMedia, error) {
	var resMedias []models.PracticeTemplateItemMedia
	if len(mediaObjectIDs) == 0 {
		return resMedias, nil
	}

	query := `
		INSERT INTO practice_template_item_medias (
		    practice_template_item_id,
		    media_object_id
		)
		SELECT $1, media_object_id
		FROM (
		    SELECT DISTINCT unnest($2::text[]) AS media_object_id
		) AS medias
		ON CONFLICT (practice_template_item_id, media_object_id)
		DO UPDATE SET
		    media_object_id = EXCLUDED.media_object_id
		RETURNING id, practice_template_item_id, media_object_id
	`

	rows, err := pt.conn.Query(
		context.Background(),
		query,
		practiceTemplateItemID,
		mediaObjectIDs,
	)
	if err != nil {
		return nil, fmt.Errorf("create template item medias: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var media models.PracticeTemplateItemMedia
		err = rows.Scan(
			&media.ID,
			&media.PracticeTemplateItemID,
			&media.MediaObjectID,
		)
		if err != nil {
			return nil, fmt.Errorf("scan template item media: %w", err)
		}
		resMedias = append(resMedias, media)
	}
	if err = rows.Err(); err != nil {
		return nil, fmt.Errorf("read template item medias: %w", err)
	}

	return resMedias, nil
}

func (pt *PracticeTemplateItemMediaStorage) DeleteUnusedPracticeTemplateItemMedias(
	practiceTemplateItemID int64,
	mediaObjectIDs []string,
) error {
	if mediaObjectIDs == nil {
		mediaObjectIDs = []string{}
	}

	query := `
		DELETE FROM practice_template_item_medias
		WHERE practice_template_item_id = $1
		    AND media_object_id <> ALL($2::text[])
	`

	_, err := pt.conn.Exec(
		context.Background(),
		query,
		practiceTemplateItemID,
		mediaObjectIDs,
	)
	if err != nil {
		return fmt.Errorf("delete unused template item medias: %w", err)
	}

	return nil
}

func (pt *PracticeTemplateItemMediaStorage) GetPracticeTemplateItemsMedias(templateID, tutorID int64) ([]models.PracticeTemplateItemMedia, error) {
	query := `
		SELECT m.id, m.practice_template_item_id, m.media_object_id
		FROM practice_template_item_medias AS m
		JOIN practice_template_items AS i ON i.id = m.practice_template_item_id
		JOIN practice_templates AS t ON t.id = i.practice_template_id
		WHERE i.practice_template_id = $1 AND t.tutor_id = $2
		ORDER BY m.id
	`

	rows, err := pt.conn.Query(context.Background(), query, templateID, tutorID)
	if err != nil {
		return nil, fmt.Errorf("get practice template item medias: %w", err)
	}
	defer rows.Close()

	var medias []models.PracticeTemplateItemMedia
	for rows.Next() {
		var media models.PracticeTemplateItemMedia
		err = rows.Scan(
			&media.ID,
			&media.PracticeTemplateItemID,
			&media.MediaObjectID,
		)
		if err != nil {
			return nil, fmt.Errorf("scan practice template item media: %w", err)
		}
		medias = append(medias, media)
	}

	return medias, nil
}
