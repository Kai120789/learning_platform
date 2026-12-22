package models

import (
	"encoding/json"
	"github.com/jackc/pgx/v5/pgtype"
	"learning-platform/practice/internal/models/enum"
)

type PracticeTemplateItem struct {
	ID                 int64                 `json:"id"`
	PracticeTemplateID int64                 `json:"practice_template_id"`
	SerialNumber       int64                 `json:"serial_number"`
	Type               enum.PracticeItemType `json:"type"`
	GradingType        enum.GradingType      `json:"grading_type"`
	MaxScore           pgtype.Int8           `json:"max_score"`
	Content            json.RawMessage       `json:"content"`
	CreatedAt          pgtype.Timestamptz    `json:"created_at"`
	UpdatedAt          pgtype.Timestamptz    `json:"updated_at"`
}
