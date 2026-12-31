package dto

type CreatePracticeTemplate struct {
	Title       string  `json:"title"`
	Description *string `json:"description"`
	SubjectID   *int64  `json:"subject_id"`
	TutorID     int64   `json:"tutor_id"`
}
