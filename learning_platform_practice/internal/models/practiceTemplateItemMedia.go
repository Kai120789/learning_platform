package models

import (
	"github.com/jackc/pgx/v5/pgtype"
)

type PracticeTemplateItemMedia struct {
	ID                     int64              `json:"id"`
	PracticeTemplateItemID int64              `json:"practice_template_item_id"`
	MediaObjectID          string             `json:"media_object_id"`
	CreatedAt              pgtype.Timestamptz `json:"created_at"`
	UpdatedAt              pgtype.Timestamptz `json:"updated_at"`
}
