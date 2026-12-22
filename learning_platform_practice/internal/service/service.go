package service

type Service struct {
	PracticeBaseService         *PracticeBaseService
	PracticeItemService         *PracticeItemService
	PracticeTemplateService     *PracticeTemplateService
	PracticeTemplateItemService *PracticeTemplateItemService
	PracticeAccessService       *PracticeAccessService
	PracticeAttemptService      *PracticeAttemptService
	PracticeReviewService       *PracticeReviewService
	TemplateToPracticeService   *TemplateToPracticeService
}

type Storage struct {
}

func New(
	storage *Storage,
) *Service {
	return &Service{
		PracticeBaseService:         NewPracticeBaseService(),
		PracticeItemService:         NewPracticeItemService(),
		PracticeTemplateService:     NewPracticeTemplateService(),
		PracticeTemplateItemService: NewPracticeTemplateItemService(),
		PracticeAccessService:       NewPracticeAccessService(),
		PracticeAttemptService:      NewPracticeAttemptService(),
		PracticeReviewService:       NewPracticeReviewService(),
		TemplateToPracticeService:   NewTemplateToPracticeService(),
	}
}
