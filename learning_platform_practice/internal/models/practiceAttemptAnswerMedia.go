package models

import (
	"encoding/json"
	"github.com/jackc/pgx/v5/pgtype"
)

type PracticeAttemptAnswerMedia struct {
	ID                      int64              `json:"id"`
	PracticeAttemptAnswerID int64              `json:"practice_attempt_answer_id"`
	MediaObjectID           string             `json:"media_object_id"`
	Annotations             json.RawMessage    `json:"annotations"`
	CreatedAt               pgtype.Timestamptz `json:"created_at"`
	UpdatedAt               pgtype.Timestamptz `json:"updated_at"`
}
