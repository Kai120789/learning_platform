package grpc

//// задания шаблона практики
//rpc CreatePracticeTemplateItem (CreatePracticeTemplateItemRequest) returns (CreatePracticeTemplateItemResponse);
//rpc UpdatePracticeTemplateItem (UpdatePracticeTemplateItemRequest) returns (UpdatePracticeTemplateItemResponse);
//rpc DeletePracticeTemplateItem (DeletePracticeTemplateItemRequest) returns (DeletePracticeTemplateItemResponse);
//rpc ReorderPracticeTemplateItems (ReorderPracticeTemplateItemsRequest) returns (ReorderPracticeTemplateItemsResponse);
//rpc DuplicatePracticeTemplateItem (DuplicatePracticeTemplateItemRequest) returns (DuplicatePracticeTemplateItemResponse);
//

type PracticeTemplateItemService interface {
	CreatePracticeTemplateItem()
	UpdatePracticeTemplateItem()
	DeletePracticeTemplateItem()
	ReorderPracticeTemplateItems()
	DuplicatePracticeTemplateItem()
}
