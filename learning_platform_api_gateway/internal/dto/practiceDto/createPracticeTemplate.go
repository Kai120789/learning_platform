package practiceDto

type CreatePracticeTemplate struct {
	Title       string  `json:"title"`
	Description *string `json:"description"`
}
