package dto

import (
	"encoding/json"
	"learning-platform/practice/internal/models/enum"
)

type CreatePracticeTemplateItem struct {
	TutorID            int64                 `json:"tutor_id"`
	PracticeTemplateID int64                 `json:"practice_template_id"`
	Type               enum.PracticeItemType `json:"type"`
	GradingType        enum.GradingType      `json:"grading_type"`
	MaxScore           *int64                `json:"max_score"`
	Content            json.RawMessage       `json:"content"`
	MediaObjectIDs     []string              `json:"media_object_ids"`
}
