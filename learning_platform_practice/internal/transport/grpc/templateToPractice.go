package grpc

//// шаблон - практика
//rpc CreatePracticeFromTemplate (CreatePracticeFromTemplateRequest) returns (CreatePracticeFromTemplateResponse); // создание практики из шаблона - препод и проверка что он создал
//rpc SavePracticeAsTemplate (SavePracticeAsTemplateRequest) returns (SavePracticeAsTemplateResponse); // сохранение существующей практики как шаблон - препод и проверка что он создал
//

type TemplateToPracticeService interface {
	CreatePracticeFromTemplate()
	SavePracticeAsTemplate()
}
