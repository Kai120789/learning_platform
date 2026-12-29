package practiceDto

type GrantPracticeAccess struct {
	StudentIDs []int64 `json:"student_ids"`
	GroupID    *int64  `json:"group_id"`
}
