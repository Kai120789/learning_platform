package service

import "learning-platform/tutors/internal/dto"

type TutorBoardLimitService struct {
	storage TutorBoardLimitStorage
}

type TutorBoardLimitStorage interface {
	SetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error)
	GetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error)
	UpdateTutorBoardLimit(tutorBoardLimit dto.TutorBoardLimit) (*dto.TutorBoardLimit, error)
}

func NewTutorBoardLimitService(storage TutorBoardLimitStorage) *TutorBoardLimitService {
	return &TutorBoardLimitService{
		storage: storage,
	}
}

func (tbl *TutorBoardLimitService) SetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error) {
	res, err := tbl.storage.SetTutorBoardLimit(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (tbl *TutorBoardLimitService) GetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error) {
	res, err := tbl.storage.GetTutorBoardLimit(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (tbl *TutorBoardLimitService) UpdateTutorBoardLimit(tutorBoardLimit dto.TutorBoardLimit) (*dto.TutorBoardLimit, error) {
	res, err := tbl.storage.UpdateTutorBoardLimit(tutorBoardLimit)
	if err != nil {
		return nil, err
	}

	return res, nil
}
