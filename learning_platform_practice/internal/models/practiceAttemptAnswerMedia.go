package models

import (
	"github.com/jackc/pgx/v5/pgtype"
	"learning-platform/practice/internal/models/enum"
)

type PracticeAttemptAnswerMedia struct {
	ID                      int64              `json:"id"`
	PracticeAttemptAnswerID int64              `json:"practice_attempt_answer_id"`
	S3Link                  string             `json:"s3_link"`
	S3Preview               pgtype.Text        `json:"s3_preview"`
	MediaType               enum.MediaType     `json:"media_type"`
	MediaObjectID           string             `json:"media_object_id"`
	CreatedAt               pgtype.Timestamptz `json:"created_at"`
	UpdatedAt               pgtype.Timestamptz `json:"updated_at"`
}
