package practiceDto

type PracticeItemMedia struct {
	ID             int64  `json:"id"`
	PracticeItemID int64  `json:"practice_item_id"`
	MediaObjectID  string `json:"media_object_id"`
}
