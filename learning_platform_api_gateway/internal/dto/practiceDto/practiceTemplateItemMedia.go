package practiceDto

type PracticeTemplateItemMedia struct {
	ID                     int64  `json:"id"`
	PracticeTemplateItemID int64  `json:"practice_template_item_id"`
	MediaObjectID          string `json:"media_object_id"`
}
