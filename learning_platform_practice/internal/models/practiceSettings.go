package models

import "github.com/jackc/pgx/v5/pgtype"

type PracticeSettings struct {
	PracticeID         int64              `json:"practice_id"`
	MaxAttempts        pgtype.Int8        `json:"max_attempts"`
	AttemptDurationMin pgtype.Int8        `json:"attempt_duration_min"`
	ShuffleQuestions   bool               `json:"shuffle_questions"`
	ShowResult         bool               `json:"show_result"`
	ShowAnswers        bool               `json:"show_answers"`
	CreatedAt          pgtype.Timestamptz `json:"created_at"`
	UpdatedAt          pgtype.Timestamptz `json:"updated_at"`
}
