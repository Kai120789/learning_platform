package models

import "github.com/jackc/pgx/v5/pgtype"

type PracticeTemplate struct {
	ID          int64              `json:"id"`
	Title       string             `json:"title"`
	Description pgtype.Text        `json:"description"`
	SubjectID   pgtype.Int8        `json:"subject_id"`
	TutorID     int64              `json:"tutor_id"`
	CreatedAt   pgtype.Timestamptz `json:"created_at"`
	UpdatedAt   pgtype.Timestamptz `json:"updated_at"`
}
