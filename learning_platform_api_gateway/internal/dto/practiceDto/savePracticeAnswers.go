package practiceDto

type SavePracticeAnswers struct {
	Answers  []PracticeAnswerData `json:"answers"`
	Revision int64                `json:"revision"`
}
