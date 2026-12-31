package models

import "github.com/jackc/pgx/v5/pgtype"

type Practice struct {
	ID                 int64              `json:"id"`
	Title              string             `json:"title"`
	Description        pgtype.Text        `json:"description"`
	SubjectID          pgtype.Int8        `json:"subject_id"`
	HasAttempts        bool               `json:"has_attempts"`
	TutorID            int64              `json:"tutor_id"`
	PracticeTemplateID pgtype.Int8        `json:"practice_template_id"`
	StartTime          pgtype.Timestamptz `json:"start_time"`
	EndTime            pgtype.Timestamptz `json:"end_time"`
	CreatedAt          pgtype.Timestamptz `json:"created_at"`
	UpdatedAt          pgtype.Timestamptz `json:"updated_at"`
	DeletedAt          pgtype.Timestamptz `json:"deleted_at"`
}
