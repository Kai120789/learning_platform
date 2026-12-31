package service

import (
	"context"
	"io"
	"learning-platform/api-gateway/internal/dto/mediaDto"
)

type MediaService struct {
	client MediaClient
}

type MediaClient interface {
	CreateOneStream(ctx context.Context, file *mediaDto.UploadFile) (*mediaDto.UploadedFile, error)
	CreateOne(file mediaDto.FileDataType) (string, error)
	CreateMany(files []mediaDto.FileDataType) ([]string, error)
	GetOne(objectID string) (string, error)
	GetMany(objectIDs []string) ([]string, error)
	DeleteOne(objectID string) error
	DeleteMany(objectIDs []string) error
}

func NewMediaService(client MediaClient) *MediaService {
	return &MediaService{
		client: client,
	}
}

func (m *MediaService) CreateOne(file mediaDto.FileDataType) (string, error) {
	res, err := m.client.CreateOne(file)
	if err != nil {
		return "", err
	}
	return res, nil
}

func (m *MediaService) CreateMany(files []mediaDto.FileDataType) ([]string, error) {
	res, err := m.client.CreateMany(files)
	if err != nil {
		return nil, err
	}
	return res, nil
}

func (m *MediaService) UploadFiles(ctx context.Context, next mediaDto.NextFile) ([]mediaDto.UploadedFile, error) {
	var files []mediaDto.UploadedFile
	var err error
	for {
		var file *mediaDto.UploadFile
		file, err = next()
		if err == io.EOF {
			return files, nil
		}
		if err != nil {
			break
		}

		var uploaded *mediaDto.UploadedFile
		uploaded, err = m.client.CreateOneStream(ctx, file)
		if err != nil {
			break
		}
		files = append(files, *uploaded)
	}

	if len(files) > 0 {
		ids := make([]string, len(files))
		for i, uploaded := range files {
			ids[i] = uploaded.ObjectID
		}
		_ = m.client.DeleteMany(ids)
	}
	return nil, err
}

func (m *MediaService) GetOne(objectID string) (string, error) {
	res, err := m.client.GetOne(objectID)
	if err != nil {
		return "", err
	}
	return res, nil
}

func (m *MediaService) GetMany(objectIDs []string) ([]string, error) {
	res, err := m.client.GetMany(objectIDs)
	if err != nil {
		return nil, err
	}
	return res, nil
}

func (m *MediaService) DeleteOne(objectID string) error {
	err := m.client.DeleteOne(objectID)
	if err != nil {
		return err
	}

	return nil
}

func (m *MediaService) DeleteMany(objectIDs []string) error {
	err := m.client.DeleteMany(objectIDs)
	if err != nil {
		return err
	}

	return nil
}
