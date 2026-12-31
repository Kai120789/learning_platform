package dto

import (
	"encoding/json"
	"learning-platform/practice/internal/models/enum"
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

type PracticeSettings struct {
	PracticeID         int64  `json:"practice_id"`
	MaxAttempts        *int64 `json:"max_attempts"`
	AttemptDurationMin *int64 `json:"attempt_duration_min"`
	ShuffleQuestions   bool   `json:"shuffle_questions"`
	ShowResult         bool   `json:"show_result"`
	ShowAnswers        bool   `json:"show_answers"`
}

type PracticeItem struct {
	ID                 int64                 `json:"id"`
	PracticeID         int64                 `json:"practice_id"`
	SerialNumber       int64                 `json:"serial_number"`
	Type               enum.PracticeItemType `json:"type"`
	GradingType        enum.GradingType      `json:"grading_type"`
	MaxScore           *int64                `json:"max_score"`
	Content            json.RawMessage       `json:"content"`
	PracticeItemMedias []PracticeItemMedia   `json:"practice_item_medias"`
}

type PracticeItemMedia struct {
	ID             int64  `json:"id"`
	PracticeItemID int64  `json:"practice_item_id"`
	MediaObjectID  string `json:"media_object_id"`
}
