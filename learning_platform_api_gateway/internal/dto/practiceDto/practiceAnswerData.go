package practiceDto

type PracticeAnswerData struct {
	PracticeItemID int64          `json:"practice_item_id"`
	Answer         map[string]any `json:"answer"`
	MediaObjectIDs []string       `json:"media_object_ids"`
}
