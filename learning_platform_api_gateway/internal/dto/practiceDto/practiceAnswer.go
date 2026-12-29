package practiceDto

type PracticeAnswer struct {
	ID                          int64                        `json:"id"`
	PracticeItemID              int64                        `json:"practice_item_id"`
	PracticeAttemptID           int64                        `json:"practice_attempt_id"`
	Answer                      map[string]any               `json:"answer"`
	Score                       *int64                       `json:"score"`
	ReviewComment               *string                      `json:"review_comment"`
	PracticeAttemptAnswerMedias []PracticeAttemptAnswerMedia `json:"practice_attempt_answer_medias"`
}
