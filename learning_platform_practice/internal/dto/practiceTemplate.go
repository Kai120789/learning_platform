package dto

import (
	"encoding/json"
	"learning-platform/practice/internal/models/enum"
)

type PracticeTemplate struct {
	ID                    int64                  `json:"id"`
	Title                 string                 `json:"title"`
	Description           *string                `json:"description"`
	SubjectID             *int64                 `json:"subject_id"`
	TutorID               int64                  `json:"tutor_id"`
	PracticeTemplateItems []PracticeTemplateItem `json:"practice_template_items"`
}

type PracticeTemplateItem struct {
	ID                         int64                       `json:"id"`
	PracticeTemplateID         int64                       `json:"practice_template_id"`
	SerialNumber               int64                       `json:"serial_number"`
	Type                       enum.PracticeItemType       `json:"type"`
	GradingType                enum.GradingType            `json:"grading_type"`
	MaxScore                   *int64                      `json:"max_score"`
	Content                    json.RawMessage             `json:"content"`
	PracticeTemplateItemMedias []PracticeTemplateItemMedia `json:"practice_template_item_medias"`
}

type PracticeTemplateItemMedia struct {
	ID                     int64  `json:"id"`
	PracticeTemplateItemID int64  `json:"practice_template_item_id"`
	MediaObjectID          string `json:"media_object_id"`
}
