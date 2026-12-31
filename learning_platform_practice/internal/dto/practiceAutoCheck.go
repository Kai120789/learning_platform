package dto

import (
	"encoding/json"
	"learning-platform/practice/internal/models/enum"
)

type PracticeCheckItem struct {
	ID          int64
	Type        enum.PracticeItemType
	GradingType enum.GradingType
	MaxScore    *int64
	Content     json.RawMessage
	Answer      json.RawMessage
	HasMedia    bool
}
