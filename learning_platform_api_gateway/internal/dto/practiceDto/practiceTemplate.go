package practiceDto

type PracticeTemplate struct {
	ID                    int64                  `json:"id"`
	Title                 string                 `json:"title"`
	Description           *string                `json:"description"`
	TutorID               int64                  `json:"tutor_id"`
	PracticeTemplateItems []PracticeTemplateItem `json:"practice_template_items"`
}
