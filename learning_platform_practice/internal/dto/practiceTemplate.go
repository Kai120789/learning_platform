package dto

import (
	"encoding/json"
	"errors"
	"learning-platform/practice/internal/models/enum"
)

type CreatePracticeTemplate struct {
	Title       string  `json:"title"`
	Description *string `json:"description"`
	TutorID     int64   `json:"tutor_id"`
}

type UpdatePracticeTemplate struct {
	PracticeTemplateID int64   `json:"practice_template_id"`
	TutorID            int64   `json:"tutor_id"`
	Title              *string `json:"title"`
	Description        *string `json:"description"`
}

type PracticeTemplate struct {
	ID                    int64                  `json:"id"`
	Title                 string                 `json:"title"`
	Description           *string                `json:"description"`
	TutorID               int64                  `json:"tutor_id"`
	PracticeTemplateItems []PracticeTemplateItem `json:"practice_template_items"`
}

type CreatePracticeTemplateItem struct {
	TutorID            int64                 `json:"tutor_id"`
	PracticeTemplateID int64                 `json:"practice_template_id"`
	Type               enum.PracticeItemType `json:"type"`
	GradingType        enum.GradingType      `json:"grading_type"`
	MaxScore           *int64                `json:"max_score"`
	Content            json.RawMessage       `json:"content"`
	MediaObjectIDs     []string              `json:"media_object_ids"`
}

type UpdatePracticeTemplateItem struct {
	PracticeTemplateItemID int64 `json:"practice_template_item_id"`
	CreatePracticeTemplateItem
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

var ErrInvalidTemplateOrder = errors.New("invalid practice template item order")
