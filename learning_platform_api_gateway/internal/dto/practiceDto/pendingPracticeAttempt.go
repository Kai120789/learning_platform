package practiceDto

import (
	"time"
)

type PendingPracticeAttempt struct {
	PracticeAttemptID int64      `json:"practice_attempt_id"`
	PracticeID        int64      `json:"practice_id"`
	PracticeTitle     string     `json:"practice_title"`
	StudentID         int64      `json:"student_id"`
	AttemptNumber     int64      `json:"attempt_number"`
	SubmittedAt       *time.Time `json:"submitted_at"`
}
