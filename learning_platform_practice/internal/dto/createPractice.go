package dto

type CreatePractice struct {
	Title            string                 `json:"title"`
	Description      *string                `json:"description"`
	SubjectID        *int64                 `json:"subject_id"`
	TutorID          int64                  `json:"tutor_id"`
	PracticeSettings CreatePracticeSettings `json:"practice_settings"`
}

type CreatePracticeSettings struct {
	MaxAttempts        *int64 `json:"max_attempts"`
	AttemptDurationMin *int64 `json:"attempt_duration_min"`
	ShuffleQuestions   bool   `json:"shuffle_questions"`
	ShowResult         bool   `json:"show_result"`
	ShowAnswers        bool   `json:"show_answers"`
}
