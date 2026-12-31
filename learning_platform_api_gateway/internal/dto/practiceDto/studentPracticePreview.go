package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/enum"
	"time"
)

type StudentPracticePreview struct {
	PracticeID         int64                       `json:"practice_id"`
	Title              string                      `json:"title"`
	Description        *string                     `json:"description"`
	SubjectID          *int64                      `json:"subject_id"`
	TutorID            int64                       `json:"tutor_id"`
	MaxAttempts        *int64                      `json:"max_attempts"`
	AdditionalAttempts int64                       `json:"additional_attempts"`
	UsedAttempts       int64                       `json:"used_attempts"`
	StartTime          *time.Time                  `json:"start_time"`
	AccessEndTime      *time.Time                  `json:"access_end_time"`
	LastAttemptStatus  *enum.PracticeAttemptStatus `json:"last_attempt_status"`
	LastAttemptID      *int64                      `json:"last_attempt_id"`
	Score              *int64                      `json:"score"`
	AttemptDurationMin *int64                      `json:"attempt_duration_min"`
	ItemsCount         int64                       `json:"items_count"`
}
