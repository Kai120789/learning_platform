package grpc

//// практики
//rpc CreatePractice (CreatePracticeRequest) returns (CreatePracticeResponse); // создание практики - препод
//rpc GetPracticeById (GetPracticeByIdRequest) returns (GetPracticeByIdResponse); // получение практики по id - ученик и препод с проверкой доступа
//rpc GetPracticesByTutorId (GetPracticesByTutorIdRequest) returns (GetPracticesByTutorIdResponse); // получение всех практик созданных репетитором по его id
//rpc GetPracticesByStudentId (GetPracticesByStudentIdRequest) returns (GetPracticesByStudentIdResponse); // получение всех практик, к которым у ученика есть доступ
//rpc UpdatePractice (UpdatePracticeRequest) returns (UpdatePracticeResponse); // обновление практик (patch title, description) - препод и проверка что он создал
//rpc UpdatePracticeTime (UpdatePracticeTimeRequest) returns (UpdatePracticeTimeResponse); // обновление сроков практики (patch start_time, end_time) - препод и проверка что он создал
//rpc UpdatePracticeSettings (UpdatePracticeSettingsRequest) returns (UpdatePracticeSettingsResponse); // обновление настроек практики (put) - препод и проверка что он создал
//rpc DeleteOnePractice (DeleteOnePracticeRequest) returns (DeleteOnePracticeResponse); // удаление практики - препод и проверка что он создал
//rpc DeletePractices (DeletePracticesRequest) returns (DeletePracticesResponse); // удаление выбранных практик - препод и проверка что он создал
//rpc DuplicatePractice (DuplicatePracticeRequest) returns (DuplicatePracticeResponse);
//

type PracticeBaseService interface {
	CreatePractice()
	GetPracticeById()
	GetPracticesByTutorId()
	GetPracticesByStudentId()
	UpdatePractice()
	UpdatePracticeTime()
	UpdatePracticeSettings()
	DeleteOnePractice()
	DeletePractices()
	DuplicatePractice()
}
