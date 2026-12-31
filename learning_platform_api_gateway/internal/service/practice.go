package service

import (
	"errors"
	"learning-platform/api-gateway/internal/dto/groupDto"
	"learning-platform/api-gateway/internal/dto/mediaDto"
	"learning-platform/api-gateway/internal/dto/practiceDto"
	"slices"
)

type PracticeService struct {
	client PracticeClient
	group  PracticeGroupService
	media  PracticeMediaService
}

type PracticeClient interface {
	CreatePractice(tutorID int64, req practiceDto.CreatePractice) (*practiceDto.Practice, error)
	GetPracticeByID(tutorID int64, practiceID int64) (*practiceDto.Practice, error)
	GetPracticesByTutorID(tutorID int64) ([]practiceDto.Practice, error)
	GetPracticesByStudentID(studentID int64) ([]practiceDto.StudentPracticePreview, error)
	UpdatePractice(tutorID int64, practiceID int64, req practiceDto.UpdatePractice) error
	UpdatePracticeTime(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeTime) error
	UpdatePracticeSettings(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeSettings) (*practiceDto.PracticeSettings, error)
	DeleteOnePractice(tutorID int64, practiceID int64) error
	DeletePractices(tutorID int64, req practiceDto.DeletePractices) error
	DuplicatePractice(tutorID int64, practiceID int64) (*practiceDto.Practice, error)
	CreatePracticeItem(tutorID int64, practiceID int64, req practiceDto.CreatePracticeItem) (*practiceDto.PracticeItem, error)
	UpdatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64, req practiceDto.UpdatePracticeItem) (*practiceDto.PracticeItem, error)
	DeletePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) error
	ReorderPracticeItems(tutorID int64, practiceID int64, req practiceDto.ReorderPracticeItems) error
	DuplicatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) (*practiceDto.PracticeItem, error)
	CreatePracticeTemplate(tutorID int64, req practiceDto.CreatePracticeTemplate) (*practiceDto.PracticeTemplate, error)
	GetPracticeTemplateByID(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error)
	GetPracticeTemplates(tutorID int64) ([]practiceDto.PracticeTemplate, error)
	UpdatePracticeTemplate(tutorID int64, practiceTemplateID int64, req practiceDto.UpdatePracticeTemplate) error
	DeleteOnePracticeTemplate(tutorID int64, practiceTemplateID int64) error
	DeletePracticeTemplates(tutorID int64, req practiceDto.DeletePracticeTemplates) error
	DuplicatePracticeTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error)
	CreatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, req practiceDto.CreatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error)
	UpdatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64, req practiceDto.UpdatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error)
	DeletePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) error
	ReorderPracticeTemplateItems(tutorID int64, practiceTemplateID int64, req practiceDto.ReorderPracticeTemplateItems) error
	DuplicatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) (*practiceDto.PracticeTemplateItem, error)
	CreatePracticeFromTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.Practice, error)
	SavePracticeAsTemplate(tutorID int64, practiceID int64) (*practiceDto.PracticeTemplate, error)
	GrantPracticeAccess(tutorID int64, practiceID int64, studentIDs []int64) error
	GetPracticeStudents(tutorID int64, practiceID int64) ([]practiceDto.PracticeStudent, error)
	RevokePracticeAccess(tutorID int64, practiceID int64, req practiceDto.RevokePracticeAccess) error
	UpdatePracticeUserDeadline(tutorID int64, practiceID int64, studentID int64, req practiceDto.UpdatePracticeUserDeadline) error
	GrantAdditionalAttempts(tutorID int64, practiceID int64, studentID int64, req practiceDto.GrantAdditionalAttempts) error
	StartPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error)
	GetCurrentPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error)
	SavePracticeAnswers(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SavePracticeAnswers) (*practiceDto.PracticeRevision, error)
	SubmitPracticeAttempt(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SubmitPracticeAttempt) (*practiceDto.PracticeAttempt, error)
	GetMyPracticeAttempts(studentID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error)
	GetPracticeAttemptResultByID(studentID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeWithAttempt, error)
	GetPendingPracticeAttempts(tutorID int64) ([]practiceDto.PendingPracticeAttempt, error)
	GetPracticeAttempts(tutorID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error)
	GetPracticeAttemptByID(tutorID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeAttempt, error)
	ReviewPracticeAnswers(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReviewPracticeAnswers) error
	CompletePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.CompletePracticeReview) error
	ReturnPracticeAttempt(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReturnPracticeAttempt) error
	UpdatePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.UpdatePracticeReview) error
	GetPracticeStatistics() error
	GetPracticeItemStatistics() error
	GetStudentPracticeStatistics() error
	GetMyPracticeStatistics() error
}

type PracticeGroupService interface {
	GetGroupByID(groupID int64) (*groupDto.GroupResponse, error)
	GetGroupUsers(groupID int64) ([]int64, error)
}

type PracticeMediaService interface {
	CreateOne(file mediaDto.FileDataType) (string, error)
	CreateMany(files []mediaDto.FileDataType) ([]string, error)
	GetOne(objectID string) (string, error)
	GetMany(objectIDs []string) ([]string, error)
	DeleteOne(objectID string) error
	DeleteMany(objectIDs []string) error
}

func NewPracticeService(
	client PracticeClient,
	group PracticeGroupService,
	media PracticeMediaService,
) *PracticeService {
	return &PracticeService{
		client: client,
		group:  group,
		media:  media,
	}
}

func (p *PracticeService) CreatePractice(tutorID int64, req practiceDto.CreatePractice) (*practiceDto.Practice, error) {
	res, err := p.client.CreatePractice(tutorID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeByID(tutorID int64, practiceID int64) (*practiceDto.Practice, error) {
	res, err := p.client.GetPracticeByID(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticesByTutorID(tutorID int64) ([]practiceDto.Practice, error) {
	res, err := p.client.GetPracticesByTutorID(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticesByStudentID(studentID int64) ([]practiceDto.StudentPracticePreview, error) {
	res, err := p.client.GetPracticesByStudentID(studentID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) UpdatePractice(tutorID int64, practiceID int64, req practiceDto.UpdatePractice) error {
	err := p.client.UpdatePractice(tutorID, practiceID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) UpdatePracticeTime(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeTime) error {
	err := p.client.UpdatePracticeTime(tutorID, practiceID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) UpdatePracticeSettings(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeSettings) (*practiceDto.PracticeSettings, error) {
	res, err := p.client.UpdatePracticeSettings(tutorID, practiceID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) DeleteOnePractice(tutorID int64, practiceID int64) error {
	err := p.client.DeleteOnePractice(tutorID, practiceID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DeletePractices(tutorID int64, req practiceDto.DeletePractices) error {
	err := p.client.DeletePractices(tutorID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DuplicatePractice(tutorID int64, practiceID int64) (*practiceDto.Practice, error) {
	res, err := p.client.DuplicatePractice(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) CreatePracticeItem(tutorID int64, practiceID int64, req practiceDto.CreatePracticeItem) (*practiceDto.PracticeItem, error) {
	res, err := p.client.CreatePracticeItem(tutorID, practiceID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) UpdatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64, req practiceDto.UpdatePracticeItem) (*practiceDto.PracticeItem, error) {
	res, err := p.client.UpdatePracticeItem(tutorID, practiceID, practiceItemID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) DeletePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) error {
	err := p.client.DeletePracticeItem(tutorID, practiceID, practiceItemID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) ReorderPracticeItems(tutorID int64, practiceID int64, req practiceDto.ReorderPracticeItems) error {
	err := p.client.ReorderPracticeItems(tutorID, practiceID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DuplicatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) (*practiceDto.PracticeItem, error) {
	res, err := p.client.DuplicatePracticeItem(tutorID, practiceID, practiceItemID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) CreatePracticeTemplate(tutorID int64, req practiceDto.CreatePracticeTemplate) (*practiceDto.PracticeTemplate, error) {
	res, err := p.client.CreatePracticeTemplate(tutorID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeTemplateByID(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error) {
	res, err := p.client.GetPracticeTemplateByID(tutorID, practiceTemplateID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeTemplates(tutorID int64) ([]practiceDto.PracticeTemplate, error) {
	res, err := p.client.GetPracticeTemplates(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) UpdatePracticeTemplate(tutorID int64, practiceTemplateID int64, req practiceDto.UpdatePracticeTemplate) error {
	err := p.client.UpdatePracticeTemplate(tutorID, practiceTemplateID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DeleteOnePracticeTemplate(tutorID int64, practiceTemplateID int64) error {
	err := p.client.DeleteOnePracticeTemplate(tutorID, practiceTemplateID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DeletePracticeTemplates(tutorID int64, req practiceDto.DeletePracticeTemplates) error {
	err := p.client.DeletePracticeTemplates(tutorID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DuplicatePracticeTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error) {
	res, err := p.client.DuplicatePracticeTemplate(tutorID, practiceTemplateID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) CreatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, req practiceDto.CreatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error) {
	res, err := p.client.CreatePracticeTemplateItem(tutorID, practiceTemplateID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) UpdatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64, req practiceDto.UpdatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error) {
	res, err := p.client.UpdatePracticeTemplateItem(tutorID, practiceTemplateID, practiceTemplateItemID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) DeletePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) error {
	err := p.client.DeletePracticeTemplateItem(tutorID, practiceTemplateID, practiceTemplateItemID)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) ReorderPracticeTemplateItems(tutorID int64, practiceTemplateID int64, req practiceDto.ReorderPracticeTemplateItems) error {
	err := p.client.ReorderPracticeTemplateItems(tutorID, practiceTemplateID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) DuplicatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) (*practiceDto.PracticeTemplateItem, error) {
	res, err := p.client.DuplicatePracticeTemplateItem(tutorID, practiceTemplateID, practiceTemplateItemID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) CreatePracticeFromTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.Practice, error) {
	res, err := p.client.CreatePracticeFromTemplate(tutorID, practiceTemplateID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) SavePracticeAsTemplate(tutorID int64, practiceID int64) (*practiceDto.PracticeTemplate, error) {
	res, err := p.client.SavePracticeAsTemplate(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GrantPracticeAccess(tutorID int64, practiceID int64, req practiceDto.GrantPracticeAccess) error {
	studentIDs := req.StudentIDs
	if req.GroupID != nil {
		group, err := p.group.GetGroupByID(*req.GroupID)
		if err != nil {
			return err
		}
		if group.TutorID != tutorID {
			return errors.New("group does not belong to tutor")
		}

		groupUsers, err := p.group.GetGroupUsers(*req.GroupID)
		if err != nil {
			return err
		}

		for _, userID := range groupUsers {
			if !slices.Contains(studentIDs, userID) {
				studentIDs = append(studentIDs, userID)
			}
		}
	}

	err := p.client.GrantPracticeAccess(tutorID, practiceID, studentIDs)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GetPracticeStudents(tutorID int64, practiceID int64) ([]practiceDto.PracticeStudent, error) {
	res, err := p.client.GetPracticeStudents(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) RevokePracticeAccess(tutorID int64, practiceID int64, req practiceDto.RevokePracticeAccess) error {
	err := p.client.RevokePracticeAccess(tutorID, practiceID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) UpdatePracticeUserDeadline(tutorID int64, practiceID int64, studentID int64, req practiceDto.UpdatePracticeUserDeadline) error {
	err := p.client.UpdatePracticeUserDeadline(tutorID, practiceID, studentID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GrantAdditionalAttempts(tutorID int64, practiceID int64, studentID int64, req practiceDto.GrantAdditionalAttempts) error {
	err := p.client.GrantAdditionalAttempts(tutorID, practiceID, studentID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) StartPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error) {
	res, err := p.client.StartPracticeAttempt(studentID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetCurrentPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error) {
	res, err := p.client.GetCurrentPracticeAttempt(studentID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) SavePracticeAnswers(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SavePracticeAnswers) (*practiceDto.PracticeRevision, error) {
	res, err := p.client.SavePracticeAnswers(studentID, practiceID, practiceAttemptID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) SubmitPracticeAttempt(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SubmitPracticeAttempt) (*practiceDto.PracticeAttempt, error) {
	res, err := p.client.SubmitPracticeAttempt(studentID, practiceID, practiceAttemptID, req)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetMyPracticeAttempts(studentID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error) {
	res, err := p.client.GetMyPracticeAttempts(studentID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeAttemptResultByID(studentID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeWithAttempt, error) {
	res, err := p.client.GetPracticeAttemptResultByID(studentID, practiceID, practiceAttemptID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPendingPracticeAttempts(tutorID int64) ([]practiceDto.PendingPracticeAttempt, error) {
	res, err := p.client.GetPendingPracticeAttempts(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeAttempts(tutorID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error) {
	res, err := p.client.GetPracticeAttempts(tutorID, practiceID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) GetPracticeAttemptByID(tutorID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeAttempt, error) {
	res, err := p.client.GetPracticeAttemptByID(tutorID, practiceID, practiceAttemptID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (p *PracticeService) ReviewPracticeAnswers(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReviewPracticeAnswers) error {
	err := p.client.ReviewPracticeAnswers(tutorID, practiceID, practiceAttemptID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) CompletePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.CompletePracticeReview) error {
	err := p.client.CompletePracticeReview(tutorID, practiceID, practiceAttemptID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) ReturnPracticeAttempt(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReturnPracticeAttempt) error {
	err := p.client.ReturnPracticeAttempt(tutorID, practiceID, practiceAttemptID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) UpdatePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.UpdatePracticeReview) error {
	err := p.client.UpdatePracticeReview(tutorID, practiceID, practiceAttemptID, req)
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GetPracticeStatistics() error {
	err := p.client.GetPracticeStatistics()
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GetPracticeItemStatistics() error {
	err := p.client.GetPracticeItemStatistics()
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GetStudentPracticeStatistics() error {
	err := p.client.GetStudentPracticeStatistics()
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) GetMyPracticeStatistics() error {
	err := p.client.GetMyPracticeStatistics()
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeService) AddMediaToPractice(files []mediaDto.FileDataType) ([]string, error) {
	objectIDs, err := p.media.CreateMany(files)
	if err != nil {
		return nil, err
	}

	return objectIDs, nil
}
