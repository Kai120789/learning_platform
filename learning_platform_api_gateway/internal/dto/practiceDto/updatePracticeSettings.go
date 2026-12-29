package practiceDto

type UpdatePracticeSettings struct {
	MaxAttempts        *int64 `json:"max_attempts"`
	AttemptDurationMin *int64 `json:"attempt_duration_min"`
	ShuffleQuestions   bool   `json:"shuffle_questions"`
	ShowResult         bool   `json:"show_result"`
	ShowAnswers        bool   `json:"show_answers"`
}
