package service

import (
	"learning-platform/api-gateway/internal/dto/boardDto"
	"learning-platform/api-gateway/internal/dto/mediaDto"
	"learning-platform/api-gateway/internal/dto/tutorDto"
)

type BoardService struct {
	client BoardClient
	tutor  BoardTutorService
	media  BoardMediaService
}

type BoardClient interface {
	GetBoard(boardID int64) (*boardDto.Board, error)
	CreateBoard(title string, tutorID, tutorBoardsLimit int64) (*boardDto.Board, error)
	GetTutorBoards(tutorID int64) ([]boardDto.Board, error)
	DeleteBoard(boardID, tutorID int64) error
	UpdateBoard(title string, tutorID, boardID int64) (*boardDto.Board, error)
}

type BoardTutorService interface {
	GetTutorBoardLimit(tutorID int64) (*tutorDto.TutorBoardLimit, error)
}

type BoardMediaService interface {
	CreateOne(file mediaDto.FileDataType) (string, error)
	CreateMany(files []mediaDto.FileDataType) ([]string, error)
	GetOne(objectID string) (string, error)
	GetMany(objectIDs []string) ([]string, error)
	DeleteOne(objectID string) error
	DeleteMany(objectIDs []string) error
}

func NewBoardService(
	client BoardClient,
	tutor BoardTutorService,
	media BoardMediaService,
) *BoardService {
	return &BoardService{
		client: client,
		tutor:  tutor,
		media:  media,
	}
}

func (b *BoardService) GetBoard(boardID int64) (*boardDto.Board, error) {
	// TODO: Добавить проверку доступа к доске (мб во внутреннем сервисе)
	res, err := b.client.GetBoard(boardID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (b *BoardService) CreateBoard(title string, tutorID int64) (*boardDto.Board, error) {
	tutorBoardLimit, err := b.tutor.GetTutorBoardLimit(tutorID)
	if err != nil {
		return nil, err
	}

	res, err := b.client.CreateBoard(title, tutorID, tutorBoardLimit.BoardLimit)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (b *BoardService) GetTutorBoards(tutorID int64) ([]boardDto.Board, error) {
	res, err := b.client.GetTutorBoards(tutorID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (b *BoardService) DeleteBoard(boardID, tutorID int64) error {
	err := b.client.DeleteBoard(boardID, tutorID)
	if err != nil {
		return err
	}

	return nil
}

func (b *BoardService) UpdateBoard(title string, tutorID, boardID int64) (*boardDto.Board, error) {
	res, err := b.client.UpdateBoard(title, tutorID, boardID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (b *BoardService) AddMediaToBoard(userID, boardID int64, files []mediaDto.FileDataType) ([]string, error) {
	objectIDs, err := b.media.CreateMany(files)
	if err != nil {
		return nil, err
	}

	return objectIDs, nil
}
