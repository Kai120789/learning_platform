package grpc

//// доступ
//rpc GrantPracticeAccess (GrantPracticeAccessRequest) returns (GrantPracticeAccessResponse); // выдача доступа на практику ученикам или группе (всем ученикам из группы, получение их в гетвее) - препод
//rpc GetPracticeStudents (GetPracticeStudentsRequest) returns (GetPracticeStudentsResponse); // получение списка учеников, у которых есть доступ к практике - препод
//rpc RevokePracticeAccess (RevokePracticeAccessRequest) returns (RevokePracticeAccessResponse); // отзыв доступа к практике у выбранных учеников - препод
//rpc UpdatePracticeUserDeadline (UpdatePracticeUserDeadlineRequest) returns (UpdatePracticeUserDeadlineResponse); // изменение индивидуального дедлайна ученика - препод
//rpc GrantAdditionalAttempts (GrantAdditionalAttemptsRequest) returns (GrantAdditionalAttemptsResponse); // предоставление дополнительных попыток ученику - препод
//

type PracticeAccessService interface {
	GrantPracticeAccess()
	GetPracticeStudents()
	RevokePracticeAccess()
	UpdatePracticeUserDeadline()
	GrantAdditionalAttempts()
}
