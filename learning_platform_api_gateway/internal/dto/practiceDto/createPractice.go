package practiceDto

type CreatePractice struct {
	Title              string  `json:"title"`
	Description        *string `json:"description"`
	SubjectID          *int64  `json:"subject_id"`
	MaxAttempts        *int64  `json:"max_attempts"`
	AttemptDurationMin *int64  `json:"attempt_duration_min"`
	ShuffleQuestions   bool    `json:"shuffle_questions"`
	ShowResult         bool    `json:"show_result"`
	ShowAnswers        bool    `json:"show_answers"`
}
