package dto

type UpdatePracticeTemplate struct {
	PracticeTemplateID int64   `json:"practice_template_id"`
	TutorID            int64   `json:"tutor_id"`
	Title              *string `json:"title"`
	Description        *string `json:"description"`
	SubjectID          *int64  `json:"subject_id"`
	ClearSubject       bool    `json:"-"`
	ClearDescription   bool    `json:"-"`
}
