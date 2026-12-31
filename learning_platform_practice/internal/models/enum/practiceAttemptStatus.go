package enum

type PracticeAttemptStatus string

const (
	InProgress PracticeAttemptStatus = "IN_PROGRESS"
	Grading    PracticeAttemptStatus = "GRADING"
	Submitted  PracticeAttemptStatus = "SUBMITTED"
	Checked    PracticeAttemptStatus = "CHECKED"
	Returned   PracticeAttemptStatus = "RETURNED"
)
