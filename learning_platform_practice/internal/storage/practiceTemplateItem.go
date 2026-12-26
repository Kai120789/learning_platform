package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
)

type PracticeTemplateItemStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeTemplateItemStorage(
	conn *pgxpool.Pool,
) *PracticeTemplateItemStorage {
	return &PracticeTemplateItemStorage{
		conn: conn,
	}
}

func (pt *PracticeTemplateItemStorage) CreatePracticeTemplateItem(newPracticeTemplateItem dto.CreatePracticeTemplateItem) (*models.PracticeTemplateItem, error) {
	var resPracticeTemplateItem models.PracticeTemplateItem
	query := `
		INSERT INTO practice_template_items (practice_template_id, serial_number, type, grading_type, max_score, content)
		SELECT
		    p.id,
		    COALESCE((
				SELECT MAX(pi.serial_number)
				FROM practice_template_items pi
				WHERE pi.practice_template_id = p.id
			), 0) + 1,
			$2,
			$3,
			$4,
			$5
		FROM practice_templates AS p
		WHERE p.id = $1 AND p.tutor_id = $6
		RETURNING id, practice_template_id, serial_number, type, grading_type, max_score, content
	`

	err := pt.conn.QueryRow(
		context.Background(),
		query,
		newPracticeTemplateItem.PracticeTemplateID,
		newPracticeTemplateItem.Type,
		newPracticeTemplateItem.GradingType,
		newPracticeTemplateItem.MaxScore,
		newPracticeTemplateItem.Content,
		newPracticeTemplateItem.TutorID,
	).Scan(
		&resPracticeTemplateItem.ID,
		&resPracticeTemplateItem.PracticeTemplateID,
		&resPracticeTemplateItem.SerialNumber,
		&resPracticeTemplateItem.Type,
		&resPracticeTemplateItem.GradingType,
		&resPracticeTemplateItem.MaxScore,
		&resPracticeTemplateItem.Content,
	)
	if err != nil {
		return nil, fmt.Errorf("create practice template item: %w", err)
	}

	return &resPracticeTemplateItem, nil
}

func (pt *PracticeTemplateItemStorage) UpdatePracticeTemplateItem(updPracticeTemplateItem dto.UpdatePracticeTemplateItem) (*models.PracticeTemplateItem, error) {
	var resPracticeTemplateItem models.PracticeTemplateItem
	query := `
		UPDATE practice_template_items AS pi
		SET
			type = $4,
			grading_type = $5,
			max_score = $6,
			content = $7,
			updated_at = NOW()
		FROM practice_templates AS p
		WHERE p.id = pi.practice_template_id
		    AND pi.practice_template_id = $1
		    AND p.tutor_id = $2
		    AND pi.id = $3
		RETURNING pi.id, pi.practice_template_id, pi.serial_number, pi.type, pi.grading_type, pi.max_score, pi.content
	`

	err := pt.conn.QueryRow(
		context.Background(),
		query,
		updPracticeTemplateItem.PracticeTemplateID,
		updPracticeTemplateItem.TutorID,
		updPracticeTemplateItem.PracticeTemplateItemID,
		updPracticeTemplateItem.Type,
		updPracticeTemplateItem.GradingType,
		updPracticeTemplateItem.MaxScore,
		updPracticeTemplateItem.Content,
	).Scan(
		&resPracticeTemplateItem.ID,
		&resPracticeTemplateItem.PracticeTemplateID,
		&resPracticeTemplateItem.SerialNumber,
		&resPracticeTemplateItem.Type,
		&resPracticeTemplateItem.GradingType,
		&resPracticeTemplateItem.MaxScore,
		&resPracticeTemplateItem.Content,
	)
	if err != nil {
		return nil, fmt.Errorf("update practice template item: %w", err)
	}

	return &resPracticeTemplateItem, nil
}

func (pt *PracticeTemplateItemStorage) DeletePracticeTemplateItem(practiceTemplateID, tutorID, practiceTemplateItemID int64) error {
	query := `
		DELETE FROM practice_template_items AS pi
		USING practice_templates AS p
		WHERE p.id = pi.practice_template_id
		    AND pi.id = $1
		    AND p.tutor_id = $2
		    AND pi.practice_template_id = $3
	`

	_, err := pt.conn.Exec(
		context.Background(),
		query,
		practiceTemplateItemID,
		tutorID,
		practiceTemplateID,
	)
	if err != nil {
		return fmt.Errorf("delete practice template item: %w", err)
	}

	return nil
}

func (pt *PracticeTemplateItemStorage) GetPracticeTemplateItems(practiceTemplateID, tutorID int64) ([]models.PracticeTemplateItem, error) {
	var resPracticeTemplateItems []models.PracticeTemplateItem
	query := `
		SELECT
		    pi.id,
		    pi.practice_template_id,
		    pi.serial_number,
		    pi.type,
		    pi.grading_type,
		    pi.max_score,
		    pi.content
		FROM practice_template_items AS pi
		JOIN practice_templates AS p ON p.id = pi.practice_template_id
		WHERE pi.practice_template_id = $1
		  AND p.tutor_id = $2
		ORDER BY pi.serial_number
	`

	rows, err := pt.conn.Query(
		context.Background(),
		query,
		practiceTemplateID,
		tutorID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice template items: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeTemplateItem models.PracticeTemplateItem

		err = rows.Scan(
			&onePracticeTemplateItem.ID,
			&onePracticeTemplateItem.PracticeTemplateID,
			&onePracticeTemplateItem.SerialNumber,
			&onePracticeTemplateItem.Type,
			&onePracticeTemplateItem.GradingType,
			&onePracticeTemplateItem.MaxScore,
			&onePracticeTemplateItem.Content,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice template item: %w", err)
		}

		resPracticeTemplateItems = append(resPracticeTemplateItems, onePracticeTemplateItem)
	}

	return resPracticeTemplateItems, nil
}

func (pt *PracticeTemplateItemStorage) ReorderPracticeTemplateItems(
	practiceTemplateID int64,
	tutorID int64,
	practiceTemplateItemIDs []int64,
) error {
	query := `
		WITH new_order AS (
			SELECT *
			FROM unnest($3::bigint[]) WITH ORDINALITY
				AS items(item_id, serial_number)
		)
		UPDATE practice_template_items AS pi
		SET
			serial_number = no.serial_number,
			updated_at = NOW()
		FROM practice_templates AS p
		JOIN new_order AS no ON TRUE
		WHERE p.id = pi.practice_template_id
			AND p.id = $1
			AND p.tutor_id = $2
			AND pi.id = no.item_id
			AND ARRAY(
				SELECT item_id
				FROM new_order
				ORDER BY item_id
			) = ARRAY(
				SELECT id
				FROM practice_template_items
				WHERE practice_template_id = $1
				ORDER BY id
			)
	`

	_, err := pt.conn.Exec(
		context.Background(),
		query,
		practiceTemplateID,
		tutorID,
		practiceTemplateItemIDs,
	)
	if err != nil {
		return fmt.Errorf("reorder practice template items: %w", err)
	}

	return nil
}

func (pt *PracticeTemplateItemStorage) DuplicatePracticeTemplateItem(templateID, tutorID, itemID int64) (*models.PracticeTemplateItem, []models.PracticeTemplateItemMedia, error) {
	ctx := context.Background()

	tx, err := pt.conn.Begin(ctx)
	if err != nil {
		return nil, nil, fmt.Errorf("begin duplicate template item: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
		SELECT id
		FROM practice_templates
		WHERE id = $1 AND tutor_id = $2
		FOR UPDATE
	`

	var lockedTemplateID int64
	err = tx.QueryRow(ctx, query, templateID, tutorID).Scan(&lockedTemplateID)
	if err != nil {
		return nil, nil, fmt.Errorf("lock practice template: %w", err)
	}

	var position int64
	query = `
		SELECT serial_number
		FROM practice_template_items
		WHERE practice_template_id = $1 AND id = $2
	`
	err = tx.QueryRow(ctx, query, templateID, itemID).Scan(&position)
	if err != nil {
		return nil, nil, fmt.Errorf("get template item position: %w", err)
	}

	query = `
		UPDATE practice_template_items
		SET serial_number = serial_number + 1,
		    updated_at = NOW()
		WHERE practice_template_id = $1 AND serial_number > $2
	`
	_, err = tx.Exec(ctx, query, templateID, position)
	if err != nil {
		return nil, nil, fmt.Errorf("shift template items: %w", err)
	}

	var item models.PracticeTemplateItem
	query = `
		INSERT INTO practice_template_items (
		    practice_template_id, serial_number, type, grading_type, max_score, content
		)
		SELECT practice_template_id, serial_number + 1, type, grading_type, max_score, content
		FROM practice_template_items
		WHERE practice_template_id = $1 AND id = $2
		RETURNING id, practice_template_id, serial_number, type, grading_type, max_score, content
	`

	err = tx.QueryRow(ctx, query, templateID, itemID).Scan(
		&item.ID,
		&item.PracticeTemplateID,
		&item.SerialNumber,
		&item.Type,
		&item.GradingType,
		&item.MaxScore,
		&item.Content,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("duplicate template item: %w", err)
	}

	query = `
		INSERT INTO practice_template_item_medias (practice_template_item_id, media_object_id)
		SELECT $1, media_object_id
		FROM practice_template_item_medias
		WHERE practice_template_item_id = $2
		ORDER BY id
		RETURNING id, practice_template_item_id, media_object_id
	`
	rows, err := tx.Query(ctx, query, item.ID, itemID)
	if err != nil {
		return nil, nil, fmt.Errorf("duplicate template item medias: %w", err)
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
			return nil, nil, fmt.Errorf("scan duplicated template item media: %w", err)
		}
		medias = append(medias, media)
	}

	if err = tx.Commit(ctx); err != nil {
		return nil, nil, fmt.Errorf("commit duplicate template item: %w", err)
	}

	return &item, medias, nil
}
