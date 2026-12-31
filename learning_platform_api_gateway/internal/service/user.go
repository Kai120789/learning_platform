package service

import (
	"learning-platform/api-gateway/internal/dto/authDto"
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/dto/tutorDto"
	"learning-platform/api-gateway/internal/dto/userDto"
)

type UserService struct {
	client UserClient
	tutor  UserTutorService
}

type UserClient interface {
	GetUserByEmail(email string) (*userDto.GetUser, error)
	GetUserByID(id int64) (*userDto.GetUser, error)
	GetUserData(id int64) (*userDto.UserData, error)
	CreateUser(newUser authDto.RegisterRequest) (*int64, error)
	UpdateUserInfo(userID int64, userInfo userDto.UserInfoRequest) (*userDto.UserInfoResponse, error)
	UpdateUserSettings(userID int64, userSettings userDto.UserSettingsRequest) (*userDto.UserSettingsResponse, error)
	UpdateUserTheme(userID int64, theme enum.UserTheme) error
	UpdateUserAvatar(userID int64, avatar string) error
	GetUsersShortInfo(userIDs []int64) ([]userDto.UserShortInfo, error)
	SearchStudentIDs(search string) ([]int64, error)
	GetUsersWithPagination(request userDto.GetWithPagination) (*userDto.UsersWithCount, error)
}

type UserTutorService interface {
	SetTutorBoardLimit(tutorID int64) (*tutorDto.TutorBoardLimit, error)
}

func NewUserService(client UserClient, tutor UserTutorService) *UserService {
	return &UserService{
		client: client,
		tutor:  tutor,
	}
}

func (u *UserService) GetUserByEmail(email string) (*userDto.GetUser, error) {
	res, err := u.client.GetUserByEmail(email)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) GetUserByID(id int64) (*userDto.GetUser, error) {
	res, err := u.client.GetUserByID(id)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) GetUserData(id int64) (*userDto.UserData, error) {
	res, err := u.client.GetUserData(id)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) CreateUser(newUser authDto.RegisterRequest) (*int64, error) {
	res, err := u.client.CreateUser(newUser)
	if err != nil {
		return nil, err
	}

	if newUser.Role == enum.RoleTutor {
		_, err = u.tutor.SetTutorBoardLimit(*res)
		if err != nil {
			return nil, err
		}
	}

	return res, nil
}

func (u *UserService) UpdateUserInfo(userID int64, userInfo userDto.UserInfoRequest) (*userDto.UserInfoResponse, error) {
	res, err := u.client.UpdateUserInfo(userID, userInfo)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) UpdateUserSettings(userID int64, userSettings userDto.UserSettingsRequest) (*userDto.UserSettingsResponse, error) {
	res, err := u.client.UpdateUserSettings(userID, userSettings)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) UpdateUserTheme(userID int64, theme enum.UserTheme) error {
	err := u.client.UpdateUserTheme(userID, theme)
	if err != nil {
		return err
	}

	return nil
}

func (u *UserService) UpdateUserAvatar(userID int64, avatar string) error {
	err := u.client.UpdateUserAvatar(userID, avatar)
	if err != nil {
		return err
	}

	return nil
}

func (u *UserService) GetUsersShortInfo(userIDs []int64) ([]userDto.UserShortInfo, error) {
	res, err := u.client.GetUsersShortInfo(userIDs)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) GetUsersWithPagination(request userDto.GetWithPagination) (*userDto.UsersWithCount, error) {
	res, err := u.client.GetUsersWithPagination(request)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (u *UserService) SearchStudentIDs(search string) ([]int64, error) {
	studentIDs, err := u.client.SearchStudentIDs(search)
	if err != nil {
		return nil, err
	}
	return studentIDs, nil
}
