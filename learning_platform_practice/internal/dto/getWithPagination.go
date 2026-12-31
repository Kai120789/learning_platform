package dto

type GetWithPagination struct {
	Search          string  `json:"search"`
	Page            int64   `json:"page"`
	Limit           int64   `json:"limit"`
	SubjectID       *int64  `json:"subject_id"`
	Status          string  `json:"status"`
	StudentIDs      []int64 `json:"-"`
	GroupStudentIDs []int64 `json:"-"`
}
