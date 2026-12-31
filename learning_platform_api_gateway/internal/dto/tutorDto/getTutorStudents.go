package tutorDto

type GetTutorStudents struct {
	Search               string  `json:"search"`
	StudentIDs           []int64 `json:"-"`
	PracticeID           *int64  `json:"practice_id"`
	TutorID              int64   `json:"tutor_id"`
	InteractedWithinDays *int64  `json:"interacted_within_days"`
	Page                 int64   `json:"page"`
	Limit                int64   `json:"limit"`
}
