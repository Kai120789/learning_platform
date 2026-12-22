package grpc

//// задания практики
//rpc CreatePracticeItem (CreatePracticeItemRequest) returns (CreatePracticeItemResponse); // создание задания
//rpc UpdatePracticeItem (UpdatePracticeItemRequest) returns (UpdatePracticeItemResponse); // обновление задания
//rpc DeletePracticeItem (DeletePracticeItemRequest) returns (DeletePracticeItemResponse); // удаление задания
//rpc ReorderPracticeItems (ReorderPracticeItemsRequest) returns (ReorderPracticeItemsResponse); // изменение порядка заданий
//rpc DuplicatePracticeItem (DuplicatePracticeItemRequest) returns (DuplicatePracticeItemResponse); // дублирование задания
//

type PracticeItemService interface {
	CreatePracticeItem()
	UpdatePracticeItem()
	DeletePracticeItem()
	ReorderPracticeItems()
	DuplicatePracticeItem()
}
