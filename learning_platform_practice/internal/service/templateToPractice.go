package service

import (
	"learning-platform/practice/internal/dto"
)

type TemplateToPracticeService struct {
	templateToPracticeStorage TemplateToPracticeStorage
	practiceService           TemplateToPracticeBaseService
	templateService           TemplateToPracticeTemplateService
}

type TemplateToPracticeStorage interface {
	CreatePracticeFromTemplate(templateID, tutorID int64) (int64, error)
	SavePracticeAsTemplate(practiceID, tutorID int64) (int64, error)
}

type TemplateToPracticeBaseService interface {
	GetPracticeById(practiceID, tutorID int64) (*dto.Practice, error)
}

type TemplateToPracticeTemplateService interface {
	GetPracticeTemplateById(templateID, tutorID int64) (*dto.PracticeTemplate, error)
}

func NewTemplateToPracticeService(
	templateToPracticeStorage TemplateToPracticeStorage,
	practiceService TemplateToPracticeBaseService,
	templateService TemplateToPracticeTemplateService,
) *TemplateToPracticeService {
	return &TemplateToPracticeService{
		templateToPracticeStorage: templateToPracticeStorage,
		practiceService:           practiceService,
		templateService:           templateService,
	}
}

func (tp *TemplateToPracticeService) CreatePracticeFromTemplate(templateID, tutorID int64) (*dto.Practice, error) {
	practiceID, err := tp.templateToPracticeStorage.CreatePracticeFromTemplate(templateID, tutorID)
	if err != nil {
		return nil, err
	}

	return tp.practiceService.GetPracticeById(practiceID, tutorID)
}

func (tp *TemplateToPracticeService) SavePracticeAsTemplate(practiceID, tutorID int64) (*dto.PracticeTemplate, error) {
	templateID, err := tp.templateToPracticeStorage.SavePracticeAsTemplate(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	return tp.templateService.GetPracticeTemplateById(templateID, tutorID)
}
