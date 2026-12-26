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
	PracticeBaseStorage              PracticeBaseStorage
	PracticeSettingsStorage          PracticeSettingsStorage
	PracticeItemStorage              PracticeItemStorage
	PracticeItemMediaStorage         PracticeItemMediaStorage
	PracticeTemplateStorage          PracticeTemplateStorage
	PracticeTemplateItemStorage      PracticeTemplateItemStorage
	PracticeTemplateItemMediaStorage PracticeTemplateItemMediaStorage
	TemplateToPracticeStorage        TemplateToPracticeStorage
}

func New(
	storage *Storage,
) *Service {
	items := NewPracticeItemService(storage.PracticeItemStorage, storage.PracticeItemMediaStorage)
	base := NewPracticeBaseService(storage.PracticeBaseStorage, storage.PracticeSettingsStorage, items)
	templateItems := NewPracticeTemplateItemService(
		storage.PracticeTemplateItemStorage,
		storage.PracticeTemplateItemMediaStorage,
	)
	templates := NewPracticeTemplateService(
		storage.PracticeTemplateStorage,
		templateItems,
	)
	templateToPractice := NewTemplateToPracticeService(
		storage.TemplateToPracticeStorage,
		base,
		templates,
	)

	return &Service{
		PracticeBaseService:         base,
		PracticeItemService:         items,
		PracticeTemplateService:     templates,
		PracticeTemplateItemService: templateItems,
		PracticeAccessService:       NewPracticeAccessService(),
		PracticeAttemptService:      NewPracticeAttemptService(),
		PracticeReviewService:       NewPracticeReviewService(),
		TemplateToPracticeService:   templateToPractice,
	}
}
