package grpc

//// проверка практики
//rpc GetPendingPracticeAttempts (GetPendingPracticeAttemptsRequest) returns (GetPendingPracticeAttemptsResponse); // получение списка практик, ожидающих проверки - препод
//rpc GetPracticeAttempts (GetPracticeAttemptsRequest) returns (GetPracticeAttemptsResponse); // получение списка попыток по практике по id - препод
//rpc GetPracticeAttemptById (GetPracticeAttemptByIdRequest) returns (GetPracticeAttemptByIdResponse); // получение конкретной попытки по id - препод
//rpc ReviewPracticeAnswers (ReviewPracticeAnswersRequest) returns (ReviewPracticeAnswersResponse); // выставление баллов и комментариев за ответ по всем заданиям практики - препод
//rpc CompletePracticeReview (CompletePracticeReviewRequest) returns (CompletePracticeReviewResponse); // завершение проверки - препод
//rpc ReturnPracticeAttempt (ReturnPracticeAttemptRequest) returns (ReturnPracticeAttemptResponse); // отправкаа на повторное выполнение после ревью - препод
//rpc UpdatePracticeReview (UpdatePracticeReviewRequest) returns (UpdatePracticeReviewResponse); // повторная проверка и обновление результата - препод

type PracticeReviewService interface {
	GetPendingPracticeAttempts()
	GetPracticeAttempts()
	GetPracticeAttemptById()
	ReviewPracticeAnswers()
	CompletePracticeReview()
	ReturnPracticeAttempt()
	UpdatePracticeReview()
}
