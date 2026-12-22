package models

import (
	"github.com/jackc/pgx/v5/pgtype"
	"learning-platform/practice/internal/models/enum"
)

type PracticeAttempt struct {
	ID             int64                      `json:"id"`
	PracticeUserID pgtype.Int8                `json:"practice_user_id"`
	Status         enum.PracticeAttemptStatus `json:"status"`
	AttemptNumber  int64                      `json:"attempt_number"`
	Score          pgtype.Int8                `json:"score"`
	SubmittedAt    pgtype.Timestamptz         `json:"submitted_at"`
	QuestionsOrder []int64                    `json:"questions_order"`
	StartedAt      pgtype.Timestamptz         `json:"started_at"`
	ExpiresAt      pgtype.Timestamptz         `json:"expires_at"`
	CheckedAt      pgtype.Timestamptz         `json:"checked_at"`
	CreatedAt      pgtype.Timestamptz         `json:"created_at"`
	UpdatedAt      pgtype.Timestamptz         `json:"updated_at"`
	Comment        pgtype.Text                `json:"comment"`
	Revision       int64                      `json:"revision"`
}
