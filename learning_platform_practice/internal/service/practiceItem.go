package service

import (
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
	"learning-platform/practice/internal/utils"
)

type PracticeItemService struct {
	practiceItemStorage      PracticeItemStorage
	practiceItemMediaStorage PracticeItemMediaStorage
}

type PracticeItemStorage interface {
	CreatePracticeItem(newPracticeItem dto.CreatePracticeItem) (*models.PracticeItem, error)
	UpdatePracticeItem(updPracticeItem dto.UpdatePracticeItem) (*models.PracticeItem, error)
	DeletePracticeItem(practiceItemID, tutorID, practiceID int64) error
	ReorderPracticeItems(practiceID int64, tutorID int64, practiceItemIDs []int64) error
	DuplicatePracticeItem(
		practiceID int64,
		tutorID int64,
		practiceItemID int64,
	) (*models.PracticeItem, []models.PracticeItemMedia, error)
	GetPracticeItems(practiceID, tutorID int64) ([]models.PracticeItem, error)
}

type PracticeItemMediaStorage interface {
	CreatePracticeItemMedias(practiceItemID int64, practiceItemMediaIDs []string) ([]models.PracticeItemMedia, error)
	GetOnePracticeItemMedias(practiceItemID int64) ([]models.PracticeItemMedia, error)
	GetPracticeItemsMedias(practiceID int64) ([]models.PracticeItemMedia, error)
	DeletePracticeItemMedias(practiceItemID int64) error
	DeleteUnusedPracticeItemMedias(practiceItemID int64, mediaObjectIDs []string) error
}

func NewPracticeItemService(
	practiceItemStorage PracticeItemStorage,
	practiceItemMediaStorage PracticeItemMediaStorage,
) *PracticeItemService {
	return &PracticeItemService{
		practiceItemStorage:      practiceItemStorage,
		practiceItemMediaStorage: practiceItemMediaStorage,
	}
}

func (pi *PracticeItemService) CreatePracticeItem(newPracticeItem dto.CreatePracticeItem) (*dto.PracticeItem, error) {
	practiceItem, err := pi.practiceItemStorage.CreatePracticeItem(newPracticeItem)
	if err != nil {
		return nil, err
	}

	practiceItemMedias, err := pi.practiceItemMediaStorage.CreatePracticeItemMedias(
		practiceItem.ID,
		newPracticeItem.MediaObjectIDs,
	)
	if err != nil {
		return nil, err
	}

	var resPracticeItemMedias []dto.PracticeItemMedia
	for _, onePracticeItemMedia := range practiceItemMedias {
		resPracticeItemMedias = append(resPracticeItemMedias, dto.PracticeItemMedia{
			ID:             onePracticeItemMedia.ID,
			PracticeItemID: onePracticeItemMedia.PracticeItemID,
			MediaObjectID:  onePracticeItemMedia.MediaObjectID,
		})
	}

	resPracticeItemWithMedias := modelPracticeItemToDTO(practiceItem, resPracticeItemMedias)

	return resPracticeItemWithMedias, nil
}

func (pi *PracticeItemService) UpdatePracticeItem(updPracticeItem dto.UpdatePracticeItem) (*dto.PracticeItem, error) {
	practiceItem, err := pi.practiceItemStorage.UpdatePracticeItem(updPracticeItem)
	if err != nil {
		return nil, err
	}

	err = pi.practiceItemMediaStorage.DeleteUnusedPracticeItemMedias(practiceItem.ID, updPracticeItem.MediaObjectIDs)
	if err != nil {
		return nil, err
	}

	practiceItemMedias, err := pi.practiceItemMediaStorage.CreatePracticeItemMedias(
		practiceItem.ID,
		updPracticeItem.MediaObjectIDs,
	)
	if err != nil {
		return nil, err
	}

	var resPracticeItemMedias []dto.PracticeItemMedia
	for _, onePracticeItemMedia := range practiceItemMedias {
		resPracticeItemMedias = append(resPracticeItemMedias, dto.PracticeItemMedia{
			ID:             onePracticeItemMedia.ID,
			PracticeItemID: onePracticeItemMedia.PracticeItemID,
			MediaObjectID:  onePracticeItemMedia.MediaObjectID,
		})
	}

	resPracticeItemWithMedias := modelPracticeItemToDTO(practiceItem, resPracticeItemMedias)

	return resPracticeItemWithMedias, nil
}

func (pi *PracticeItemService) DeletePracticeItem(tutorID, practiceID, practiceItemID int64) error {
	err := pi.practiceItemStorage.DeletePracticeItem(practiceItemID, tutorID, practiceID)
	if err != nil {
		return err
	}

	return nil
}

func (pi *PracticeItemService) GetPracticeItems(practiceID, tutorID int64) ([]dto.PracticeItem, error) {
	practiceItems, err := pi.practiceItemStorage.GetPracticeItems(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	practiceItemMedias, err := pi.practiceItemMediaStorage.GetPracticeItemsMedias(practiceID)
	if err != nil {
		return nil, err
	}

	mediasMap := make(map[int64][]dto.PracticeItemMedia)
	for _, onePracticeItemMedia := range practiceItemMedias {
		mediasMap[onePracticeItemMedia.PracticeItemID] = append(mediasMap[onePracticeItemMedia.PracticeItemID], dto.PracticeItemMedia{
			ID:             onePracticeItemMedia.ID,
			PracticeItemID: onePracticeItemMedia.PracticeItemID,
			MediaObjectID:  onePracticeItemMedia.MediaObjectID,
		})
	}

	var resPracticeItems []dto.PracticeItem
	for _, onePracticeItem := range practiceItems {
		onePracticeItemMedias := mediasMap[onePracticeItem.ID]
		oneResPracticeItem := modelPracticeItemToDTO(&onePracticeItem, onePracticeItemMedias)
		resPracticeItems = append(resPracticeItems, *oneResPracticeItem)
	}

	return resPracticeItems, nil
}

func (pi *PracticeItemService) ReorderPracticeItems(
	practiceID int64,
	tutorID int64,
	practiceItemIDs []int64,
) error {
	err := pi.practiceItemStorage.ReorderPracticeItems(practiceID, tutorID, practiceItemIDs)
	if err != nil {
		return err
	}

	return nil
}

func (pi *PracticeItemService) DuplicatePracticeItem(
	practiceID int64,
	tutorID int64,
	practiceItemID int64,
) (*dto.PracticeItem, error) {
	practiceItem, practiceItemMedias, err := pi.practiceItemStorage.DuplicatePracticeItem(
		practiceID,
		tutorID,
		practiceItemID,
	)
	if err != nil {
		return nil, err
	}

	var resPracticeItemMedias []dto.PracticeItemMedia
	for _, onePracticeItemMedia := range practiceItemMedias {
		resPracticeItemMedias = append(resPracticeItemMedias, dto.PracticeItemMedia{
			ID:             onePracticeItemMedia.ID,
			PracticeItemID: onePracticeItemMedia.PracticeItemID,
			MediaObjectID:  onePracticeItemMedia.MediaObjectID,
		})
	}

	resPracticeItemWithMedias := modelPracticeItemToDTO(practiceItem, resPracticeItemMedias)

	return resPracticeItemWithMedias, nil
}

func modelPracticeItemToDTO(
	onePracticeItem *models.PracticeItem,
	practiceItemMedias []dto.PracticeItemMedia,
) *dto.PracticeItem {
	return &dto.PracticeItem{
		ID:                 onePracticeItem.ID,
		PracticeID:         onePracticeItem.PracticeID,
		SerialNumber:       onePracticeItem.SerialNumber,
		Type:               onePracticeItem.Type,
		GradingType:        onePracticeItem.GradingType,
		MaxScore:           utils.DBInt8ToOptional(onePracticeItem.MaxScore),
		Content:            onePracticeItem.Content,
		PracticeItemMedias: practiceItemMedias,
	}
}
