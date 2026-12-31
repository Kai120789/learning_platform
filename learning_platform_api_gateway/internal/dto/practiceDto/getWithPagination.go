package practiceDto

type GetWithPagination struct {
	Search          string  `json:"search"`
	Page            int64   `json:"page"`
	Limit           int64   `json:"limit"`
	SubjectID       *int64  `json:"subject_id"`
	Status          string  `json:"status"`
	StudentIDs      []int64 `json:"-"`
	GroupID         *int64  `json:"group_id"`
	StudentID       *int64  `json:"student_id"`
	GroupStudentIDs []int64 `json:"-"`
}
