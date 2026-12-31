package service

import (
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
	"learning-platform/practice/internal/utils"
)

type PracticeTemplateService struct {
	practiceTemplateItemService TemplatePracticeItemService
	practiceTemplateStorage     PracticeTemplateStorage
}

type PracticeTemplateStorage interface {
	CreatePracticeTemplate(newTemplate dto.CreatePracticeTemplate) (*models.PracticeTemplate, error)
	GetPracticeTemplates(tutorID int64, params dto.GetWithPagination) ([]models.PracticeTemplate, int64, error)
	GetPracticeTemplateByID(templateID, tutorID int64) (*models.PracticeTemplate, error)
	UpdatePracticeTemplate(upd dto.UpdatePracticeTemplate) error
	DeletePracticeTemplates(templateIDs []int64, tutorID int64) error
	DuplicatePracticeTemplate(templateID, tutorID int64) (int64, error)
}

type TemplatePracticeItemService interface {
	GetPracticeTemplateItems(templateID, tutorID int64) ([]dto.PracticeTemplateItem, error)
}

func NewPracticeTemplateService(
	practiceTemplateStorage PracticeTemplateStorage,
	practiceTemplateItemService TemplatePracticeItemService,
) *PracticeTemplateService {
	return &PracticeTemplateService{
		practiceTemplateStorage:     practiceTemplateStorage,
		practiceTemplateItemService: practiceTemplateItemService,
	}
}

func (pt *PracticeTemplateService) CreatePracticeTemplate(newTemplate dto.CreatePracticeTemplate) (*dto.PracticeTemplate, error) {
	template, err := pt.practiceTemplateStorage.CreatePracticeTemplate(newTemplate)
	if err != nil {
		return nil, err
	}
	return modelPracticeTemplateToDTO(*template), nil
}

func (pt *PracticeTemplateService) GetPracticeTemplates(tutorID int64, params dto.GetWithPagination) ([]dto.PracticeTemplate, int64, error) {
	templates, count, err := pt.practiceTemplateStorage.GetPracticeTemplates(tutorID, params)
	if err != nil {
		return nil, 0, err
	}
	res := make([]dto.PracticeTemplate, 0, len(templates))
	for _, template := range templates {
		res = append(res, *modelPracticeTemplateToDTO(template))
	}
	return res, count, nil
}

func (pt *PracticeTemplateService) GetPracticeTemplateByID(templateID, tutorID int64) (*dto.PracticeTemplate, error) {
	template, err := pt.practiceTemplateStorage.GetPracticeTemplateByID(templateID, tutorID)
	if err != nil {
		return nil, err
	}
	items, err := pt.practiceTemplateItemService.GetPracticeTemplateItems(templateID, tutorID)
	if err != nil {
		return nil, err
	}

	res := modelPracticeTemplateToDTO(*template)
	res.PracticeTemplateItems = items
	return res, nil
}

func (pt *PracticeTemplateService) UpdatePracticeTemplate(upd dto.UpdatePracticeTemplate) error {
	return pt.practiceTemplateStorage.UpdatePracticeTemplate(upd)
}

func (pt *PracticeTemplateService) DeleteOnePracticeTemplate(templateID, tutorID int64) error {
	return pt.DeletePracticeTemplates([]int64{templateID}, tutorID)
}

func (pt *PracticeTemplateService) DeletePracticeTemplates(templateIDs []int64, tutorID int64) error {
	return pt.practiceTemplateStorage.DeletePracticeTemplates(templateIDs, tutorID)
}

func (pt *PracticeTemplateService) DuplicatePracticeTemplate(templateID, tutorID int64) (*dto.PracticeTemplate, error) {
	newID, err := pt.practiceTemplateStorage.DuplicatePracticeTemplate(templateID, tutorID)
	if err != nil {
		return nil, err
	}
	return pt.GetPracticeTemplateByID(newID, tutorID)
}

func modelPracticeTemplateToDTO(template models.PracticeTemplate) *dto.PracticeTemplate {
	return &dto.PracticeTemplate{
		ID:          template.ID,
		TutorID:     template.TutorID,
		Title:       template.Title,
		Description: utils.DBStringToOptional(template.Description),
		SubjectID:   utils.DBInt8ToOptional(template.SubjectID),
	}
}
