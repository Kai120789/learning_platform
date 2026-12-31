package dto

import (
	"encoding/json"
	"learning-platform/practice/internal/models/enum"
	"time"
)

type PracticeAttempt struct {
	ID                     int64                      `json:"id"`
	PracticeUserID         *int64                     `json:"practice_user_id"`
	Status                 enum.PracticeAttemptStatus `json:"status"`
	AttemptNumber          int64                      `json:"attempt_number"`
	Score                  *int64                     `json:"score"`
	SubmittedAt            *time.Time                 `json:"submitted_at"`
	QuestionsOrder         []int64                    `json:"questions_order"`
	StartedAt              *time.Time                 `json:"started_at"`
	ExpiresAt              *time.Time                 `json:"expires_at"`
	CheckedAt              *time.Time                 `json:"checked_at"`
	Comment                *string                    `json:"comment"`
	Revision               int64                      `json:"revision"`
	PracticeAttemptAnswers []PracticeAttemptAnswer    `json:"practice_attempt_answers"`
	StudentID              *int64                     `json:"student_id"`
}

type PendingPracticeAttempt struct {
	PracticeAttemptID int64      `json:"practice_attempt_id"`
	PracticeID        int64      `json:"practice_id"`
	PracticeTitle     string     `json:"practice_title"`
	SubjectID         *int64     `json:"subject_id"`
	StudentID         int64      `json:"student_id"`
	AttemptNumber     int64      `json:"attempt_number"`
	SubmittedAt       *time.Time `json:"submitted_at"`
}

type PracticeAttemptAnswer struct {
	ID                          int64                        `json:"id"`
	PracticeItemID              int64                        `json:"practice_item_id"`
	PracticeAttemptID           int64                        `json:"practice_attempt_id"`
	Answer                      json.RawMessage              `json:"answer"`
	Score                       *int64                       `json:"score"`
	ReviewComment               *string                      `json:"review_comment"`
	PracticeAttemptAnswerMedias []PracticeAttemptAnswerMedia `json:"practice_attempt_answer_medias"`
}

type PracticeAttemptAnswerMedia struct {
	ID                      int64           `json:"id"`
	PracticeAttemptAnswerID int64           `json:"practice_attempt_answer_id"`
	MediaObjectID           string          `json:"media_object_id"`
	Annotations             json.RawMessage `json:"annotations"`
}

type PracticeAnswerData struct {
	PracticeItemID int64           `json:"practice_item_id"`
	Answer         json.RawMessage `json:"answer"`
	MediaObjectIDs []string        `json:"media_object_ids"`
}
