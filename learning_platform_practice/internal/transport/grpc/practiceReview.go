package grpc

//// проверка практики
//rpc ReviewPracticeAnswers (ReviewPracticeAnswersRequest) returns (ReviewPracticeAnswersResponse); // выставление баллов и комментариев за ответ по всем заданиям практики - препод
//rpc CompletePracticeReview (CompletePracticeReviewRequest) returns (CompletePracticeReviewResponse); // завершение проверки - препод
//rpc ReturnPracticeAttempt (ReturnPracticeAttemptRequest) returns (ReturnPracticeAttemptResponse); // отправкаа на повторное выполнение после ревью - препод
//rpc UpdatePracticeReview (UpdatePracticeReviewRequest) returns (UpdatePracticeReviewResponse); // повторная проверка и обновление результата - препод

type PracticeReviewService interface {
	ReviewPracticeAnswers()
	CompletePracticeReview()
	ReturnPracticeAttempt()
	UpdatePracticeReview()
}
