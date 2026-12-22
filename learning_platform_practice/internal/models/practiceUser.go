package models

import "github.com/jackc/pgx/v5/pgtype"

type PracticeUser struct {
	ID                 int64              `json:"id"`
	PracticeID         int64              `json:"practice_id"`
	UserID             int64              `json:"user_id"`
	AdditionalAttempts int64              `json:"additional_attempts"`
	AccessEndTime      pgtype.Timestamptz `json:"access_end_time"`
	CreatedAt          pgtype.Timestamptz `json:"created_at"`
	UpdatedAt          pgtype.Timestamptz `json:"updated_at"`
}
