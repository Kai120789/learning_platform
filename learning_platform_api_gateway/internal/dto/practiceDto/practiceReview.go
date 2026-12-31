package practiceDto

type PracticeReview struct {
	PracticeItemID int64                 `json:"practice_item_id"`
	Score          int64                 `json:"score"`
	ReviewComment  string                `json:"review_comment"`
	MediaReviews   []PracticeMediaReview `json:"media_reviews"`
}

type PracticeMediaReview struct {
	PracticeAttemptAnswerMediaID int64          `json:"practice_attempt_answer_media_id"`
	Annotations                  map[string]any `json:"annotations"`
}
