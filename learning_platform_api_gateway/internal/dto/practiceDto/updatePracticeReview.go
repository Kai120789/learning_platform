package practiceDto

type UpdatePracticeReview struct {
	AnswerReviews []PracticeReview `json:"answer_reviews"`
	Comment       *string          `json:"comment"`
}
