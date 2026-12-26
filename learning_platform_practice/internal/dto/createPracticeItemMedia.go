package dto

type CreatePracticeItemMedia struct {
	PracticeItemID int64  `json:"practice_item_id"`
	MediaObjectID  string `json:"media_object_id"`
}
