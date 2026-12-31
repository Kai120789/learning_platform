package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/dto/userDto"
	"time"
)

type PracticeAttempt struct {
	ID             int64                      `json:"id"`
	PracticeUserID *int64                     `json:"practice_user_id"`
	Status         enum.PracticeAttemptStatus `json:"status"`
	Score          *int64                     `json:"score"`
	QuestionsOrder []int64                    `json:"questions_order"`
	SubmittedAt    *time.Time                 `json:"submitted_at"`
	StartedAt      *time.Time                 `json:"started_at"`
	ExpiresAt      *time.Time                 `json:"expires_at"`
	CheckedAt      *time.Time                 `json:"checked_at"`
	Revision       int64                      `json:"revision"`
	Answers        []PracticeAnswer           `json:"answers"`
	Comment        *string                    `json:"comment"`
	AttemptNumber  int64                      `json:"attempt_number"`
	StudentID      *int64                     `json:"student_id"`
	Student        *userDto.UserShortInfo     `json:"student,omitempty"`
}
