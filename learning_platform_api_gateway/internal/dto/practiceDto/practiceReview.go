package practiceDto

type PracticeReview struct {
	PracticeItemID int64  `json:"practice_item_id"`
	Score          int64  `json:"score"`
	ReviewComment  string `json:"review_comment"`
}
