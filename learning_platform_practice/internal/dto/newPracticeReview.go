package dto

import "encoding/json"

type NewPracticeReview struct {
	PracticeItemId int64                 `json:"practice_item_id"`
	Score          int64                 `json:"score"`
	ReviewComment  string                `json:"review_comment"`
	MediaReviews   []PracticeMediaReview `json:"media_reviews,omitempty"`
}

type PracticeMediaReview struct {
	PracticeAttemptAnswerMediaID int64           `json:"practice_attempt_answer_media_id"`
	Annotations                  json.RawMessage `json:"annotations"`
}
