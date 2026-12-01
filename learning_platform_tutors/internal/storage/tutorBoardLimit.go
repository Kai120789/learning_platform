package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/tutors/internal/dto"
)

type TutorBoardLimitStorage struct {
	conn *pgxpool.Pool
}

func NewTutorBoardLimitStorage(conn *pgxpool.Pool) *TutorBoardLimitStorage {
	return &TutorBoardLimitStorage{
		conn: conn,
	}
}

const DEFAULT_BOARD_LIMIT = 5

func (tbl *TutorBoardLimitStorage) SetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error) {
	var resTutorBoardLimit dto.TutorBoardLimit
	query := `
		INSERT INTO tutor_board_limit (tutor_id, board_limit)
		VALUES ($1, $2)
		RETURNING tutor_id, board_limit
	`

	err := tbl.conn.QueryRow(context.Background(), query, tutorID, DEFAULT_BOARD_LIMIT).Scan(
		&resTutorBoardLimit.TutorID,
		&resTutorBoardLimit.BoardLimit,
	)
	if err != nil {
		return nil, fmt.Errorf("set tutor board limit: %w", err)
	}

	return &resTutorBoardLimit, nil
}

func (tbl *TutorBoardLimitStorage) GetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error) {
	var resTutorBoardLimit dto.TutorBoardLimit
	query := `
		SELECT tutor_id, board_limit
		FROM tutor_board_limit
		WHERE tutor_id = $1
	`

	err := tbl.conn.QueryRow(context.Background(), query, tutorID).Scan(
		&resTutorBoardLimit.TutorID,
		&resTutorBoardLimit.BoardLimit,
	)
	if err != nil {
		return nil, fmt.Errorf("get tutor board limit: %w", err)
	}

	return &resTutorBoardLimit, nil
}

func (tbl *TutorBoardLimitStorage) UpdateTutorBoardLimit(tutorBoardLimit dto.TutorBoardLimit) (*dto.TutorBoardLimit, error) {
	var resTutorBoardLimit dto.TutorBoardLimit
	query := `
		UPDATE tutor_board_limit
		SET 
		    board_limit = $2,
			updated_at = now()
		WHERE tutor_id = $1
		RETURNING tutor_id, board_limit
	`

	err := tbl.conn.QueryRow(context.Background(), query, tutorBoardLimit.TutorID, tutorBoardLimit.BoardLimit).Scan(
		&resTutorBoardLimit.TutorID,
		&resTutorBoardLimit.BoardLimit,
	)
	if err != nil {
		return nil, fmt.Errorf("update tutor board limit: %w", err)
	}

	return &resTutorBoardLimit, nil
}
