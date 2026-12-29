package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/enum"
)

type PracticeItem struct {
	ID                 int64                 `json:"id"`
	PracticeID         int64                 `json:"practice_id"`
	SerialNumber       int64                 `json:"serial_number"`
	Type               enum.PracticeItemType `json:"type"`
	GradingType        enum.GradingType      `json:"grading_type"`
	MaxScore           *int64                `json:"max_score"`
	Content            map[string]any        `json:"content"`
	PracticeItemMedias []PracticeItemMedia   `json:"practice_item_medias"`
}
