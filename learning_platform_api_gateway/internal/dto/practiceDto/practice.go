package practiceDto

import (
	"time"
)

type Practice struct {
	ID                 int64            `json:"id"`
	Title              string           `json:"title"`
	Description        *string          `json:"description"`
	SubjectID          *int64           `json:"subject_id"`
	HasAttempts        bool             `json:"has_attempts"`
	TutorID            int64            `json:"tutor_id"`
	PracticeTemplateID *int64           `json:"practice_template_id"`
	PracticeSettings   PracticeSettings `json:"practice_settings"`
	PracticeItems      []PracticeItem   `json:"practice_items"`
	StartTime          *time.Time       `json:"start_time"`
	EndTime            *time.Time       `json:"end_time"`
}
