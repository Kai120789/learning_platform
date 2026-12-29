package practiceDto

type PracticeAttemptAnswerMedia struct {
	ID                      int64  `json:"id"`
	PracticeAttemptAnswerID int64  `json:"practice_attempt_answer_id"`
	MediaObjectID           string `json:"media_object_id"`
}
