package service

import (
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
	"learning-platform/practice/internal/utils"
)

type PracticeBaseService struct {
	practiceStorage         PracticeBaseStorage
	practiceSettingsStorage PracticeSettingsStorage
	practiceItemService     PracticePracticeItemService
}

type PracticeBaseStorage interface {
	CreatePractice(newPractice dto.CreatePractice) (*models.Practice, error)
	GetPracticeByID(practiceID, tutorID int64) (*models.Practice, error)
	GetPracticesByTutorID(tutorID int64, params dto.GetWithPagination) ([]models.Practice, int64, error)
	UpdatePractice(updPractice dto.UpdatePractice) error
	UpdatePracticeTime(updPracticeTime dto.UpdatePracticeTime) error
	DeleteOnePractice(practiceID, tutorID int64) error
	DeletePractices(practiceIDs []int64, tutorID int64) error
	DuplicatePractice(practiceID, tutorID int64) (int64, error)
	GetPracticesByStudentID(studentID int64, params dto.GetWithPagination) ([]dto.StudentPracticePreview, int64, error)
}

type PracticeSettingsStorage interface {
	CreatePracticeSettings(practiceID int64, newSettings dto.CreatePracticeSettings) (*models.PracticeSettings, error)
	UpdatePracticeSettings(tutorID int64, updSettings dto.PracticeSettings) (*models.PracticeSettings, error)
	GetOnePracticeSettings(tutorID, practiceID int64) (*models.PracticeSettings, error)
	GetPracticesSettings(tutorID int64, practiceIDs []int64) ([]models.PracticeSettings, error)
}

type PracticePracticeItemService interface {
	CreatePracticeItem(newPracticeItem dto.CreatePracticeItem) (*dto.PracticeItem, error)
	UpdatePracticeItem(updPracticeItem dto.UpdatePracticeItem) (*dto.PracticeItem, error)
	DeletePracticeItem(tutorID, practiceID, practiceItemID int64) error
	GetPracticeItems(practiceID, tutorID int64) ([]dto.PracticeItem, error)
}

func NewPracticeBaseService(
	practiceStorage PracticeBaseStorage,
	practiceSettingsStorage PracticeSettingsStorage,
	practiceItemService PracticePracticeItemService,
) *PracticeBaseService {
	return &PracticeBaseService{
		practiceStorage:         practiceStorage,
		practiceSettingsStorage: practiceSettingsStorage,
		practiceItemService:     practiceItemService,
	}
}

func (p *PracticeBaseService) CreatePractice(newPractice dto.CreatePractice) (*dto.Practice, error) {
	practice, err := p.practiceStorage.CreatePractice(newPractice)
	if err != nil {
		return nil, err
	}

	practiceSettings, err := p.practiceSettingsStorage.CreatePracticeSettings(practice.ID, newPractice.PracticeSettings)
	if err != nil {
		return nil, err
	}

	practiceItems, err := p.practiceItemService.GetPracticeItems(practice.ID, newPractice.TutorID)
	if err != nil {
		return nil, err
	}

	resPractice := modelPracticeToDTO(practice, practiceSettings, practiceItems)

	return &resPractice, nil
}

func (p *PracticeBaseService) GetPracticeByID(practiceID, tutorID int64) (*dto.Practice, error) {
	practice, err := p.practiceStorage.GetPracticeByID(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	practiceSettings, err := p.practiceSettingsStorage.GetOnePracticeSettings(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	practiceItems, err := p.practiceItemService.GetPracticeItems(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	resPractice := modelPracticeToDTO(practice, practiceSettings, practiceItems)

	return &resPractice, nil
}

func (p *PracticeBaseService) GetPracticesByTutorID(tutorID int64, params dto.GetWithPagination) ([]dto.Practice, int64, error) {
	practices, count, err := p.practiceStorage.GetPracticesByTutorID(tutorID, params)
	if err != nil {
		return nil, 0, err
	}
	if len(practices) == 0 {
		return []dto.Practice{}, count, nil
	}

	var practiceIDs []int64
	for _, onePractice := range practices {
		practiceIDs = append(practiceIDs, onePractice.ID)
	}

	practicesSettings, err := p.practiceSettingsStorage.GetPracticesSettings(tutorID, practiceIDs)
	if err != nil {
		return nil, 0, err
	}

	settingsMap := make(map[int64]models.PracticeSettings)
	for _, settings := range practicesSettings {
		settingsMap[settings.PracticeID] = settings
	}

	var resPractices []dto.Practice
	for _, onePractice := range practices {
		onePracticeSettings := settingsMap[onePractice.ID]
		resPractices = append(resPractices, modelPracticeToDTO(&onePractice, &onePracticeSettings, nil))
	}

	return resPractices, count, nil
}

func (p *PracticeBaseService) GetPracticesByStudentID(studentID int64, params dto.GetWithPagination) ([]dto.StudentPracticePreview, int64, error) {
	practices, count, err := p.practiceStorage.GetPracticesByStudentID(studentID, params)
	if err != nil {
		return nil, 0, err
	}

	return practices, count, nil
}

func (p *PracticeBaseService) UpdatePractice(updPractice dto.UpdatePractice) error {
	err := p.practiceStorage.UpdatePractice(updPractice)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeBaseService) UpdatePracticeTime(updPracticeTime dto.UpdatePracticeTime) error {
	err := p.practiceStorage.UpdatePracticeTime(updPracticeTime)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeBaseService) UpdatePracticeSettings(tutorID int64, newSettings dto.PracticeSettings) (*dto.PracticeSettings, error) {
	practiceSettings, err := p.practiceSettingsStorage.UpdatePracticeSettings(tutorID, newSettings)
	if err != nil {
		return nil, err
	}

	return &dto.PracticeSettings{
		PracticeID:         practiceSettings.PracticeID,
		MaxAttempts:        utils.DBInt8ToOptional(practiceSettings.MaxAttempts),
		AttemptDurationMin: utils.DBInt8ToOptional(practiceSettings.AttemptDurationMin),
		ShuffleQuestions:   practiceSettings.ShuffleQuestions,
		ShowResult:         practiceSettings.ShowResult,
		ShowAnswers:        practiceSettings.ShowAnswers,
	}, nil
}

func (p *PracticeBaseService) DeleteOnePractice(practiceID, tutorID int64) error {
	err := p.practiceStorage.DeleteOnePractice(practiceID, tutorID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeBaseService) DeletePractices(practiceIDs []int64, tutorID int64) error {
	err := p.practiceStorage.DeletePractices(practiceIDs, tutorID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeBaseService) DuplicatePractice(practiceID, tutorID int64) (*dto.Practice, error) {
	newID, err := p.practiceStorage.DuplicatePractice(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	return p.GetPracticeByID(newID, tutorID)
}

func modelPracticeToDTO(
	practice *models.Practice,
	practiceSettings *models.PracticeSettings,
	practiceItems []dto.PracticeItem,
) dto.Practice {
	return dto.Practice{
		ID:                 practice.ID,
		Title:              practice.Title,
		Description:        utils.DBStringToOptional(practice.Description),
		SubjectID:          utils.DBInt8ToOptional(practice.SubjectID),
		HasAttempts:        practice.HasAttempts,
		PracticeTemplateID: utils.DBInt8ToOptional(practice.PracticeTemplateID),
		TutorID:            practice.TutorID,
		StartTime:          utils.DBTimeToOptional(practice.StartTime),
		EndTime:            utils.DBTimeToOptional(practice.EndTime),
		PracticeItems:      practiceItems,
		PracticeSettings: dto.PracticeSettings{
			PracticeID:         practiceSettings.PracticeID,
			MaxAttempts:        utils.DBInt8ToOptional(practiceSettings.MaxAttempts),
			AttemptDurationMin: utils.DBInt8ToOptional(practiceSettings.AttemptDurationMin),
			ShuffleQuestions:   practiceSettings.ShuffleQuestions,
			ShowResult:         practiceSettings.ShowResult,
			ShowAnswers:        practiceSettings.ShowAnswers,
		},
	}
}
