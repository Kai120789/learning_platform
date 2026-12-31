package service

import (
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
	"learning-platform/practice/internal/utils"
	"time"
)

type PracticeAccessService struct {
	practiceUserStorage    PracticeUserStorage
	practiceAttemptService PracticeAttemptUserService
}

type PracticeUserStorage interface {
	CreatePracticeUsers(practiceID, tutorID int64, studentIDs []int64) error
	GetPracticeStudents(practiceID, tutorID int64, params dto.GetWithPagination) ([]models.PracticeUser, int64, error)
	RevokePracticeAccess(practiceID, tutorID int64, studentIDs []int64) error
	UpdatePracticeUserDeadline(practiceID, tutorID, studentID int64, newDeadline *time.Time) error
	GrantAdditionalAttempts(practiceID, tutorID, studentID, additionalAttempts int64) error
}

type PracticeAttemptUserService interface {
	GetStudentsAttemptsCount(practiceID int64, studentIDs []int64) (map[int64]int64, error)
}

func NewPracticeAccessService(
	practiceUserStorage PracticeUserStorage,
	practiceAttemptService PracticeAttemptUserService,
) *PracticeAccessService {
	return &PracticeAccessService{
		practiceUserStorage:    practiceUserStorage,
		practiceAttemptService: practiceAttemptService,
	}
}

func (pac *PracticeAccessService) GrantPracticeAccess(practiceID, tutorID int64, studentIDs []int64) error {
	err := pac.practiceUserStorage.CreatePracticeUsers(practiceID, tutorID, studentIDs)
	if err != nil {
		return err
	}

	return nil
}

func (pac *PracticeAccessService) GetPracticeStudents(practiceID, tutorID int64, params dto.GetWithPagination) ([]dto.PracticeStudent, int64, error) {
	students, count, err := pac.practiceUserStorage.GetPracticeStudents(practiceID, tutorID, params)
	if err != nil {
		return nil, 0, err
	}
	if len(students) == 0 {
		return []dto.PracticeStudent{}, count, nil
	}

	var studentIDs []int64
	for _, oneStudent := range students {
		studentIDs = append(studentIDs, oneStudent.UserID)
	}

	studentUsedAttemptsCount, err := pac.practiceAttemptService.GetStudentsAttemptsCount(practiceID, studentIDs)
	if err != nil {
		return nil, 0, err
	}

	var resStudentsWithAttemptsCount []dto.PracticeStudent
	for _, oneStudent := range students {
		resStudentsWithAttemptsCount = append(resStudentsWithAttemptsCount, dto.PracticeStudent{
			ID:                      oneStudent.ID,
			PracticeID:              oneStudent.PracticeID,
			StudentID:               oneStudent.UserID,
			AdditionalAttemptsCount: oneStudent.AdditionalAttempts,
			AccessEndTime:           utils.DBTimeToOptional(oneStudent.AccessEndTime),
			UsedAttemptsCount:       studentUsedAttemptsCount[oneStudent.UserID],
		})
	}

	return resStudentsWithAttemptsCount, count, nil
}

func (pac *PracticeAccessService) RevokePracticeAccess(practiceID, tutorID int64, studentIDs []int64) error {
	err := pac.practiceUserStorage.RevokePracticeAccess(practiceID, tutorID, studentIDs)
	if err != nil {
		return err
	}

	return nil
}

func (pac *PracticeAccessService) UpdatePracticeUserDeadline(
	practiceID, tutorID, studentID int64,
	newDeadline *time.Time,
) error {
	err := pac.practiceUserStorage.UpdatePracticeUserDeadline(practiceID, tutorID, studentID, newDeadline)
	if err != nil {
		return err
	}

	return nil
}

func (pac *PracticeAccessService) GrantAdditionalAttempts(
	practiceID, tutorID, studentID, additionalAttempts int64,
) error {
	err := pac.practiceUserStorage.GrantAdditionalAttempts(practiceID, tutorID, studentID, additionalAttempts)
	if err != nil {
		return err
	}

	return nil
}
