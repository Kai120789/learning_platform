package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
)

type PracticeItemStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeItemStorage(
	conn *pgxpool.Pool,
) *PracticeItemStorage {
	return &PracticeItemStorage{
		conn: conn,
	}
}

func (pi *PracticeItemStorage) CreatePracticeItem(newPracticeItem dto.CreatePracticeItem) (*models.PracticeItem, error) {
	var resPracticeItem models.PracticeItem
	query := `
		INSERT INTO practice_items (practice_id, serial_number, type, grading_type, max_score, content)
		SELECT 
		    p.id,
		    COALESCE((
				SELECT MAX(pi.serial_number)
				FROM practice_items pi
				WHERE pi.practice_id = p.id
			), 0) + 1,
			$2,
			$3,
			$4,
			$5
		FROM practices AS p
		WHERE p.id = $1 AND p.tutor_id = $6 AND p.deleted_at IS NULL
		  AND NOT EXISTS (
		      SELECT 1
		      FROM practice_users AS pu
		      JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
		      WHERE pu.practice_id = p.id
		  )
		  AND NOT EXISTS (
		      SELECT 1
		      FROM practice_attempts AS pa
		      WHERE pa.practice_user_id IS NULL
		        AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
		  )
		RETURNING id, practice_id, serial_number, type, grading_type, max_score, content
	`

	err := pi.conn.QueryRow(
		context.Background(),
		query,
		newPracticeItem.PracticeID,
		newPracticeItem.Type,
		newPracticeItem.GradingType,
		newPracticeItem.MaxScore,
		newPracticeItem.Content,
		newPracticeItem.TutorID,
	).Scan(
		&resPracticeItem.ID,
		&resPracticeItem.PracticeID,
		&resPracticeItem.SerialNumber,
		&resPracticeItem.Type,
		&resPracticeItem.GradingType,
		&resPracticeItem.MaxScore,
		&resPracticeItem.Content,
	)
	if err != nil {
		return nil, fmt.Errorf("create practice item: %w", err)
	}

	return &resPracticeItem, nil
}

func (pi *PracticeItemStorage) UpdatePracticeItem(updPracticeItem dto.UpdatePracticeItem) (*models.PracticeItem, error) {
	var resPracticeItem models.PracticeItem
	query := `
		UPDATE practice_items AS pi
		SET
			type = $4,
			grading_type = $5,
			max_score = $6,
			content = $7,
			updated_at = NOW()
		FROM practices AS p
		WHERE p.id = pi.practice_id 
		    AND pi.practice_id = $1 
		    AND p.tutor_id = $2 
		    AND pi.id = $3 
		    AND p.deleted_at IS NULL
		    AND NOT EXISTS (
		        SELECT 1
		        FROM practice_users AS pu
		        JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
		        WHERE pu.practice_id = p.id
		    )
		    AND NOT EXISTS (
		        SELECT 1
		        FROM practice_attempts AS pa
		        WHERE pa.practice_user_id IS NULL
		          AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
		    )
		RETURNING pi.id, pi.practice_id, pi.serial_number, pi.type, pi.grading_type, pi.max_score, pi.content
	`

	err := pi.conn.QueryRow(
		context.Background(),
		query,
		updPracticeItem.PracticeID,
		updPracticeItem.TutorID,
		updPracticeItem.PracticeItemID,
		updPracticeItem.Type,
		updPracticeItem.GradingType,
		updPracticeItem.MaxScore,
		updPracticeItem.Content,
	).Scan(
		&resPracticeItem.ID,
		&resPracticeItem.PracticeID,
		&resPracticeItem.SerialNumber,
		&resPracticeItem.Type,
		&resPracticeItem.GradingType,
		&resPracticeItem.MaxScore,
		&resPracticeItem.Content,
	)
	if err != nil {
		return nil, fmt.Errorf("update practice item: %w", err)
	}

	return &resPracticeItem, nil
}

func (pi *PracticeItemStorage) DeletePracticeItem(practiceItemID, tutorID, practiceID int64) error {
	query := `
		DELETE FROM practice_items AS pi
		USING practices AS p
		WHERE p.id = pi.practice_id 
		    AND pi.id = $1 
		    AND p.tutor_id = $2 
		    AND pi.practice_id = $3
		    AND p.deleted_at IS NULL
		    AND NOT EXISTS (
		        SELECT 1
		        FROM practice_users AS pu
		        JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
		        WHERE pu.practice_id = p.id
		    )
		    AND NOT EXISTS (
		        SELECT 1
		        FROM practice_attempts AS pa
		        WHERE pa.practice_user_id IS NULL
		          AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
		    )
	`

	_, err := pi.conn.Exec(
		context.Background(),
		query,
		practiceItemID,
		tutorID,
		practiceID,
	)
	if err != nil {
		return fmt.Errorf("delete practice item: %w", err)
	}

	return nil
}

func (pi *PracticeItemStorage) GetPracticeItems(practiceID, tutorID int64) ([]models.PracticeItem, error) {
	var resPracticeItems []models.PracticeItem
	query := `
		SELECT 
		    pi.id, 
		    pi.practice_id, 
		    pi.serial_number, 
		    pi.type, 
		    pi.grading_type, 
		    pi.max_score, 
		    pi.content
		FROM practice_items AS pi
		JOIN practices AS p ON p.id = pi.practice_id
		WHERE pi.practice_id = $1 
		  AND p.tutor_id = $2 
		  AND p.deleted_at IS NULL
		ORDER BY pi.serial_number
	`

	rows, err := pi.conn.Query(
		context.Background(),
		query,
		practiceID,
		tutorID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice items: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeItem models.PracticeItem

		err = rows.Scan(
			&onePracticeItem.ID,
			&onePracticeItem.PracticeID,
			&onePracticeItem.SerialNumber,
			&onePracticeItem.Type,
			&onePracticeItem.GradingType,
			&onePracticeItem.MaxScore,
			&onePracticeItem.Content,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice item: %w", err)
		}

		resPracticeItems = append(resPracticeItems, onePracticeItem)
	}

	return resPracticeItems, nil
}

func (pi *PracticeItemStorage) ReorderPracticeItems(
	practiceID int64,
	tutorID int64,
	practiceItemIDs []int64,
) error {
	query := `
		WITH new_order AS (
			SELECT *
			FROM unnest($3::bigint[]) WITH ORDINALITY
				AS items(item_id, serial_number)
		)
		UPDATE practice_items AS pi
		SET
			serial_number = no.serial_number,
			updated_at = NOW()
		FROM practices AS p
		JOIN new_order AS no ON TRUE
		WHERE p.id = pi.practice_id
			AND p.id = $1
			AND p.tutor_id = $2
			AND p.deleted_at IS NULL
			AND NOT EXISTS (
			    SELECT 1
			    FROM practice_users AS pu
			    JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
			    WHERE pu.practice_id = p.id
			)
			AND NOT EXISTS (
			    SELECT 1
			    FROM practice_attempts AS pa
			    WHERE pa.practice_user_id IS NULL
			      AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
			)
			AND pi.id = no.item_id
			AND ARRAY(
				SELECT item_id
				FROM new_order
				ORDER BY item_id
			) = ARRAY(
				SELECT id
				FROM practice_items
				WHERE practice_id = $1
				ORDER BY id
			)
	`

	_, err := pi.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
		practiceItemIDs,
	)
	if err != nil {
		return fmt.Errorf("reorder practice items: %w", err)
	}

	return nil
}

func (pi *PracticeItemStorage) DuplicatePracticeItem(
	practiceID int64,
	tutorID int64,
	practiceItemID int64,
) (*models.PracticeItem, []models.PracticeItemMedia, error) {
	ctx := context.Background()

	tx, err := pi.conn.Begin(ctx)
	if err != nil {
		return nil, nil, fmt.Errorf("begin duplicate practice item: %w", err)
	}
	defer tx.Rollback(ctx)

	query := `
        SELECT p.id
        FROM practices AS p
        WHERE p.id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
          AND NOT EXISTS (
              SELECT 1
              FROM practice_users AS pu
              JOIN practice_attempts AS pa ON pa.practice_user_id = pu.id
              WHERE pu.practice_id = p.id
          )
          AND NOT EXISTS (
              SELECT 1
              FROM practice_attempts AS pa
              WHERE pa.practice_user_id IS NULL
                AND pa.questions_order && ARRAY(SELECT id FROM practice_items WHERE practice_id = p.id)
          )
        FOR UPDATE
    `

	var lockedPracticeID int64

	err = tx.QueryRow(
		ctx,
		query,
		practiceID,
		tutorID,
	).Scan(&lockedPracticeID)
	if err != nil {
		return nil, nil, fmt.Errorf("lock practice: %w", err)
	}

	query = `
        SELECT serial_number
        FROM practice_items
        WHERE id = $1 AND practice_id = $2
        FOR UPDATE
    `

	var serialNumber int64

	err = tx.QueryRow(
		ctx,
		query,
		practiceItemID,
		practiceID,
	).Scan(&serialNumber)
	if err != nil {
		return nil, nil, fmt.Errorf("get practice item position: %w", err)
	}

	query = `
        UPDATE practice_items
        SET
            serial_number = serial_number + 1,
            updated_at = NOW()
        WHERE practice_id = $1 AND serial_number > $2
    `

	_, err = tx.Exec(
		ctx,
		query,
		practiceID,
		serialNumber,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("shift practice items: %w", err)
	}

	query = `
        INSERT INTO practice_items (
            practice_id,
            serial_number,
            type,
            grading_type,
            max_score,
            content
        )
        SELECT
            practice_id,
            serial_number + 1,
            type,
            grading_type,
            max_score,
            content
        FROM practice_items
        WHERE id = $1 AND practice_id = $2
        RETURNING id, practice_id, serial_number, type, grading_type, max_score, content
    `

	var resPracticeItem models.PracticeItem

	err = tx.QueryRow(
		ctx,
		query,
		practiceItemID,
		practiceID,
	).Scan(
		&resPracticeItem.ID,
		&resPracticeItem.PracticeID,
		&resPracticeItem.SerialNumber,
		&resPracticeItem.Type,
		&resPracticeItem.GradingType,
		&resPracticeItem.MaxScore,
		&resPracticeItem.Content,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("duplicate practice item: %w", err)
	}

	query = `
        INSERT INTO practice_item_medias (practice_item_id, media_object_id)
        SELECT $1, media_object_id
        FROM practice_item_medias
        WHERE practice_item_id = $2
        RETURNING id, practice_item_id, media_object_id
    `

	rows, err := tx.Query(
		ctx,
		query,
		resPracticeItem.ID,
		practiceItemID,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("duplicate practice item medias: %w", err)
	}
	defer rows.Close()

	var resPracticeItemMedias []models.PracticeItemMedia

	for rows.Next() {
		var oneMedia models.PracticeItemMedia

		err = rows.Scan(
			&oneMedia.ID,
			&oneMedia.PracticeItemID,
			&oneMedia.MediaObjectID,
		)
		if err != nil {
			return nil, nil, fmt.Errorf("scan duplicated media: %w", err)
		}

		resPracticeItemMedias = append(resPracticeItemMedias, oneMedia)
	}

	if err = tx.Commit(ctx); err != nil {
		return nil, nil, fmt.Errorf("commit duplicate practice item: %w", err)
	}

	return &resPracticeItem, resPracticeItemMedias, nil
}
