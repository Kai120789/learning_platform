package grpc

//// выполнение практики
//rpc StartPracticeAttempt (StartPracticeAttemptRequest) returns (StartPracticeAttemptResponse); // начало попытки - ученик
//rpc GetCurrentPracticeAttempt (GetCurrentPracticeAttemptRequest) returns (GetCurrentPracticeAttemptResponse); // получение текущей попытки - ученик
//rpc SavePracticeAnswers (SavePracticeAnswersRequest) returns (SavePracticeAnswersResponse); // сохранение ответов на задание (1 ответа по кнопке и мб автосейв можно сделать по крону с фронта) - ученик
//rpc SubmitPracticeAttempt (SubmitPracticeAttemptRequest) returns (SubmitPracticeAttemptResponse); // завершение попытки (+ надо по дедлайну, чтобы она автоматически завершалась) - ученик
//rpc GetMyPracticeAttempts (GetMyPracticeAttemptsRequest) returns (GetMyPracticeAttemptsResponse); // получение своих попыток - ученик
//rpc GetPracticeAttemptResultById (GetPracticeAttemptResultByIdRequest) returns (GetPracticeAttemptResultByIdResponse); // получение конкретной попытки по id - ученик
//

type PracticeAttemptService interface {
	StartPracticeAttempt()
	GetCurrentPracticeAttempt()
	SavePracticeAnswers()
	SubmitPracticeAttempt()
	GetMyPracticeAttempts()
	GetPracticeAttemptResultById()
}
