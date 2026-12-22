package models

import (
	"encoding/json"
	"github.com/jackc/pgx/v5/pgtype"
)

type PracticeAttemptAnswer struct {
	ID                int64              `json:"id"`
	PracticeItemID    int64              `json:"practice_item_id"`
	PracticeAttemptID int64              `json:"practice_attempt_id"`
	Answer            json.RawMessage    `json:"answer"`
	Score             pgtype.Int8        `json:"score"`
	ReviewComment     pgtype.Text        `json:"review_comment"`
	CreatedAt         pgtype.Timestamptz `json:"created_at"`
	UpdatedAt         pgtype.Timestamptz `json:"updated_at"`
}
