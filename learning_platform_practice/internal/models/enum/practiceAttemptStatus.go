package enum

type PracticeAttemptStatus string

const (
	InProgress PracticeAttemptStatus = "IN_PROGRESS"
	Submitted  PracticeAttemptStatus = "SUBMITTED"
	Checked    PracticeAttemptStatus = "CHECKED"
	Returned   PracticeAttemptStatus = "RETURNED"
)
