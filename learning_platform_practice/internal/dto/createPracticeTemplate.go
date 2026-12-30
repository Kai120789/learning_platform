package dto

type CreatePracticeTemplate struct {
	Title       string  `json:"title"`
	Description *string `json:"description"`
	TutorID     int64   `json:"tutor_id"`
}
