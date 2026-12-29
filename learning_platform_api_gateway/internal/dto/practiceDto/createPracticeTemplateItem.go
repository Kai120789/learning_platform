package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/enum"
)

type CreatePracticeTemplateItem struct {
	Type           enum.PracticeItemType `json:"type"`
	GradingType    enum.GradingType      `json:"grading_type"`
	MaxScore       *int64                `json:"max_score"`
	Content        map[string]any        `json:"content"`
	MediaObjectIDs []string              `json:"media_object_ids"`
}
