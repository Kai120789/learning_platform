package grpc

//// шаблоны
//rpc CreatePracticeTemplate (CreatePracticeTemplateRequest) returns (CreatePracticeTemplateResponse); // создание шаблона практики - препод
//rpc GetPracticeTemplateById (GetPracticeTemplateByIdRequest) returns (GetPracticeTemplateByIdResponse); // получение шаблона практики по id - препод
//rpc GetPracticeTemplates (GetPracticeTemplatesRequest) returns (GetPracticeTemplatesResponse); // получение всех шаблонов преподавателя - препод
//rpc UpdatePracticeTemplate (UpdatePracticeTemplateRequest) returns (UpdatePracticeTemplateResponse); // обновление шаблона практики - препод и проверка что он создал
//rpc DeleteOnePracticeTemplate (DeleteOnePracticeTemplateRequest) returns (DeleteOnePracticeTemplateResponse); // удаление шаблона практики - препод и проверка что он создал
//rpc DeletePracticeTemplates (DeletePracticeTemplatesRequest) returns (DeletePracticeTemplatesResponse); // удаление выбранных шублонов практик - препод и проверка что он создал
//rpc DuplicatePracticeTemplate (DuplicatePracticeTemplateRequest) returns (DuplicatePracticeTemplateResponse);
//

type PracticeTemplateService interface {
	CreatePracticeTemplate()
	GetPracticeTemplateById()
	GetPracticeTemplates()
	UpdatePracticeTemplate()
	DeleteOnePracticeTemplate()
	DeletePracticeTemplates()
	DuplicatePracticeTemplate()
}
