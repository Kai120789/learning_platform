package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/models"
)

type PracticeMediaStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeMediaStorage(
	conn *pgxpool.Pool,
) *PracticeMediaStorage {
	return &PracticeMediaStorage{
		conn: conn,
	}
}

func (pm *PracticeMediaStorage) CreatePracticeItemMedias(
	practiceItemID int64,
	practiceItemMediaIDs []string,
) ([]models.PracticeItemMedia, error) {
	var resPracticeItemMedias []models.PracticeItemMedia

	query := `
		INSERT INTO practice_item_medias (
			practice_item_id,
			media_object_id
		)
		SELECT $1, media_object_id
		FROM (
			SELECT DISTINCT unnest($2::text[]) AS media_object_id
		) AS medias
		ON CONFLICT (practice_item_id, media_object_id)
		DO UPDATE SET
			media_object_id = EXCLUDED.media_object_id
		RETURNING id, practice_item_id, media_object_id
	`

	rows, err := pm.conn.Query(
		context.Background(),
		query,
		practiceItemID,
		practiceItemMediaIDs,
	)
	if err != nil {
		return nil, fmt.Errorf("create medias for practice item: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeItemMedia models.PracticeItemMedia
		err = rows.Scan(
			&onePracticeItemMedia.ID,
			&onePracticeItemMedia.PracticeItemID,
			&onePracticeItemMedia.MediaObjectID,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice item media: %w", err)
		}

		resPracticeItemMedias = append(resPracticeItemMedias, onePracticeItemMedia)
	}

	return resPracticeItemMedias, nil
}

func (pm *PracticeMediaStorage) GetOnePracticeItemMedias(practiceItemID int64) ([]models.PracticeItemMedia, error) {
	var resPracticeItemMedias []models.PracticeItemMedia
	query := `
		SELECT id, practice_item_id, media_object_id
		FROM practice_item_medias
		WHERE practice_item_id = $1
	`

	rows, err := pm.conn.Query(
		context.Background(),
		query,
		practiceItemID,
	)
	if err != nil {
		return nil, fmt.Errorf("get one practice item medias: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeItemMedia models.PracticeItemMedia

		err = rows.Scan(
			&onePracticeItemMedia.ID,
			&onePracticeItemMedia.PracticeItemID,
			&onePracticeItemMedia.MediaObjectID,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice item media: %w", err)
		}

		resPracticeItemMedias = append(resPracticeItemMedias, onePracticeItemMedia)
	}

	return resPracticeItemMedias, nil
}

func (pm *PracticeMediaStorage) GetPracticeItemsMedias(practiceID int64) ([]models.PracticeItemMedia, error) {
	var resPracticeItemMedias []models.PracticeItemMedia
	query := `
		SELECT 
		    pim.id,
			pim.practice_item_id,
			pim.media_object_id
		FROM practice_item_medias AS pim
		JOIN practice_items AS pi ON pim.practice_item_id = pi.id
		WHERE pi.practice_id = $1
	`

	rows, err := pm.conn.Query(
		context.Background(),
		query,
		practiceID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice items medias: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeItemMedia models.PracticeItemMedia

		err = rows.Scan(
			&onePracticeItemMedia.ID,
			&onePracticeItemMedia.PracticeItemID,
			&onePracticeItemMedia.MediaObjectID,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice item media: %w", err)
		}

		resPracticeItemMedias = append(resPracticeItemMedias, onePracticeItemMedia)
	}

	return resPracticeItemMedias, nil
}

func (pm *PracticeMediaStorage) DeletePracticeItemMedias(practiceItemID int64) error {
	query := `
		DELETE FROM practice_item_medias
		WHERE practice_item_id = $1
	`

	_, err := pm.conn.Exec(
		context.Background(),
		query,
		practiceItemID,
	)
	if err != nil {
		return fmt.Errorf("delete practice item medias: %w", err)
	}

	return nil
}

func (pm *PracticeMediaStorage) DeleteUnusedPracticeItemMedias(
	practiceItemID int64,
	mediaObjectIDs []string,
) error {
	if mediaObjectIDs == nil {
		mediaObjectIDs = []string{}
	}

	query := `
        DELETE FROM practice_item_medias
        WHERE practice_item_id = $1 AND media_object_id <> ALL($2::text[])
    `

	_, err := pm.conn.Exec(
		context.Background(),
		query,
		practiceItemID,
		mediaObjectIDs,
	)
	if err != nil {
		return fmt.Errorf("delete unused practice item medias: %w", err)
	}

	return nil
}
