package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/userDto"
	"time"
)

type PendingPracticeAttempt struct {
	PracticeAttemptID int64                  `json:"practice_attempt_id"`
	PracticeID        int64                  `json:"practice_id"`
	PracticeTitle     string                 `json:"practice_title"`
	SubjectID         *int64                 `json:"subject_id"`
	StudentID         int64                  `json:"student_id"`
	Student           *userDto.UserShortInfo `json:"student,omitempty"`
	AttemptNumber     int64                  `json:"attempt_number"`
	SubmittedAt       *time.Time             `json:"submitted_at"`
}
