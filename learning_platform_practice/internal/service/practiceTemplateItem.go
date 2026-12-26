package service

import (
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models"
	"learning-platform/practice/internal/utils"
)

type PracticeTemplateItemService struct {
	practiceTemplateItemStorage      PracticeTemplateItemStorage
	practiceTemplateItemMediaStorage PracticeTemplateItemMediaStorage
}

type PracticeTemplateItemStorage interface {
	GetPracticeTemplateItems(templateID, tutorID int64) ([]models.PracticeTemplateItem, error)
	CreatePracticeTemplateItem(newItem dto.CreatePracticeTemplateItem) (*models.PracticeTemplateItem, error)
	UpdatePracticeTemplateItem(upd dto.UpdatePracticeTemplateItem) (*models.PracticeTemplateItem, error)
	DeletePracticeTemplateItem(templateID, tutorID, itemID int64) error
	ReorderPracticeTemplateItems(templateID, tutorID int64, itemIDs []int64) error
	DuplicatePracticeTemplateItem(templateID, tutorID, itemID int64) (*models.PracticeTemplateItem, []models.PracticeTemplateItemMedia, error)
}

type PracticeTemplateItemMediaStorage interface {
	GetPracticeTemplateItemsMedias(templateID, tutorID int64) ([]models.PracticeTemplateItemMedia, error)
	CreatePracticeTemplateItemMedias(practiceTemplateItemID int64, mediaObjectIDs []string) ([]models.PracticeTemplateItemMedia, error)
	DeleteUnusedPracticeTemplateItemMedias(practiceTemplateItemID int64, mediaObjectIDs []string) error
}

func NewPracticeTemplateItemService(
	practiceTemplateItemStorage PracticeTemplateItemStorage,
	practiceTemplateItemMediaStorage PracticeTemplateItemMediaStorage,
) *PracticeTemplateItemService {
	return &PracticeTemplateItemService{
		practiceTemplateItemStorage:      practiceTemplateItemStorage,
		practiceTemplateItemMediaStorage: practiceTemplateItemMediaStorage,
	}
}

func (pt *PracticeTemplateItemService) CreatePracticeTemplateItem(newItem dto.CreatePracticeTemplateItem) (*dto.PracticeTemplateItem, error) {
	item, err := pt.practiceTemplateItemStorage.CreatePracticeTemplateItem(newItem)
	if err != nil {
		return nil, err
	}

	medias, err := pt.practiceTemplateItemMediaStorage.CreatePracticeTemplateItemMedias(
		item.ID,
		newItem.MediaObjectIDs,
	)
	if err != nil {
		return nil, err
	}

	return modelPracticeTemplateItemToDTO(item, medias), nil
}

func (pt *PracticeTemplateItemService) UpdatePracticeTemplateItem(upd dto.UpdatePracticeTemplateItem) (*dto.PracticeTemplateItem, error) {
	item, err := pt.practiceTemplateItemStorage.UpdatePracticeTemplateItem(upd)
	if err != nil {
		return nil, err
	}

	err = pt.practiceTemplateItemMediaStorage.DeleteUnusedPracticeTemplateItemMedias(item.ID, upd.MediaObjectIDs)
	if err != nil {
		return nil, err
	}

	medias, err := pt.practiceTemplateItemMediaStorage.CreatePracticeTemplateItemMedias(
		item.ID,
		upd.MediaObjectIDs,
	)
	if err != nil {
		return nil, err
	}

	return modelPracticeTemplateItemToDTO(item, medias), nil
}

func (pt *PracticeTemplateItemService) DeletePracticeTemplateItem(templateID, tutorID, itemID int64) error {
	return pt.practiceTemplateItemStorage.DeletePracticeTemplateItem(templateID, tutorID, itemID)
}

func (pt *PracticeTemplateItemService) ReorderPracticeTemplateItems(templateID, tutorID int64, itemIDs []int64) error {
	return pt.practiceTemplateItemStorage.ReorderPracticeTemplateItems(templateID, tutorID, itemIDs)
}

func (pt *PracticeTemplateItemService) DuplicatePracticeTemplateItem(templateID, tutorID, itemID int64) (*dto.PracticeTemplateItem, error) {
	item, medias, err := pt.practiceTemplateItemStorage.DuplicatePracticeTemplateItem(templateID, tutorID, itemID)
	if err != nil {
		return nil, err
	}
	return modelPracticeTemplateItemToDTO(item, medias), nil
}

func (pt *PracticeTemplateItemService) GetPracticeTemplateItems(templateID, tutorID int64) ([]dto.PracticeTemplateItem, error) {
	items, err := pt.practiceTemplateItemStorage.GetPracticeTemplateItems(templateID, tutorID)
	if err != nil {
		return nil, err
	}
	if len(items) == 0 {
		return nil, nil
	}

	medias, err := pt.practiceTemplateItemMediaStorage.GetPracticeTemplateItemsMedias(templateID, tutorID)
	if err != nil {
		return nil, err
	}

	mediasMap := make(map[int64][]models.PracticeTemplateItemMedia)
	for _, media := range medias {
		mediasMap[media.PracticeTemplateItemID] = append(mediasMap[media.PracticeTemplateItemID], media)
	}

	res := make([]dto.PracticeTemplateItem, 0, len(items))
	for _, item := range items {
		res = append(res, *modelPracticeTemplateItemToDTO(&item, mediasMap[item.ID]))
	}
	return res, nil
}

func modelPracticeTemplateItemToDTO(item *models.PracticeTemplateItem, medias []models.PracticeTemplateItemMedia) *dto.PracticeTemplateItem {
	res := &dto.PracticeTemplateItem{
		ID:                 item.ID,
		PracticeTemplateID: item.PracticeTemplateID,
		SerialNumber:       item.SerialNumber,
		Type:               item.Type,
		GradingType:        item.GradingType,
		MaxScore:           utils.DBInt8ToOptional(item.MaxScore),
		Content:            item.Content,
	}
	for _, media := range medias {
		res.PracticeTemplateItemMedias = append(res.PracticeTemplateItemMedias, dto.PracticeTemplateItemMedia{
			ID: media.ID, PracticeTemplateItemID: media.PracticeTemplateItemID, MediaObjectID: media.MediaObjectID,
		})
	}
	return res
}
