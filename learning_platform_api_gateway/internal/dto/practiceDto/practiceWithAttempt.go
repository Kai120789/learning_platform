package practiceDto

type PracticeWithAttempt struct {
	Practice *Practice        `json:"practice"`
	Attempt  *PracticeAttempt `json:"attempt"`
}
