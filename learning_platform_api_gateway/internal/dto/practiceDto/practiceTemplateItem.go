package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/enum"
)

type PracticeTemplateItem struct {
	ID                         int64                       `json:"id"`
	PracticeTemplateID         int64                       `json:"practice_template_id"`
	SerialNumber               int64                       `json:"serial_number"`
	Type                       enum.PracticeItemType       `json:"type"`
	GradingType                enum.GradingType            `json:"grading_type"`
	MaxScore                   *int64                      `json:"max_score"`
	Content                    map[string]any              `json:"content"`
	PracticeTemplateItemMedias []PracticeTemplateItemMedia `json:"practice_template_item_medias"`
}
