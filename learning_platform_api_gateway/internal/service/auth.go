package service

import (
	"fmt"
	"learning-platform/api-gateway/internal/dto/authDto"
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/dto/userDto"
	"learning-platform/api-gateway/internal/redis"
)

type AuthService struct {
	client      AuthClient
	userService UserAuthService
	redis       RedisStorage
}

type AuthClient interface {
	Login(req authDto.LoginRequest, userID int64, role enum.UserRole) (*authDto.LoginResponse, error)
	Register(req authDto.RegisterRequest, userID int64) (*authDto.RegisterResponse, error)
	RefreshTokens(accessToken string) (*string, error)
	CheckPassword(password string, passwordHash string) (bool, error)
	GeneratePasswordHash(password string) (*string, error)
	Logout(accessToken string) error
	LogoutAll(userID int64) error
}

type UserAuthService interface {
	GetUserByEmail(email string) (*userDto.GetUser, error)
	CreateUser(newUser authDto.RegisterRequest) (*int64, error)
	GetUserByID(id int64) (*userDto.GetUser, error)
}

type RedisStorage interface {
	GetTokens(sessionID string) (*authDto.RedisTokens, error)
}

func NewAuthService(
	client AuthClient,
	userService UserAuthService,
	redis *redis.RedisStorage,
) *AuthService {
	return &AuthService{
		client:      client,
		userService: userService,
		redis:       redis,
	}
}

func (a *AuthService) Login(loginReq authDto.LoginRequest) (*authDto.LoginResponse, error) {
	user, err := a.userService.GetUserByEmail(loginReq.Email)
	if err != nil {
		return nil, err
	}

	if user == nil {
		return nil, fmt.Errorf("user does not exists, %w", err)
	}

	isValid, err := a.client.CheckPassword(loginReq.Password, user.PasswordHash)
	if err != nil {
		return nil, err
	}

	if !isValid {
		return nil, fmt.Errorf("invalid credentials")
	}

	res, err := a.client.Login(loginReq, user.UserID, user.Role)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (a *AuthService) Register(registerReq authDto.RegisterRequest) (*authDto.RegisterResponse, error) {
	passwordHash, err := a.client.GeneratePasswordHash(registerReq.Password)
	if err != nil {
		return nil, err
	}

	registerReq.Password = *passwordHash

	userID, err := a.userService.CreateUser(registerReq)
	if err != nil {
		return nil, err
	}

	res, err := a.client.Register(registerReq, *userID)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (a *AuthService) RefreshTokens(refreshToken string) (*string, error) {
	res, err := a.client.RefreshTokens(refreshToken)
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (a *AuthService) Logout(sessionID string) error {
	tokens, err := a.redis.GetTokens(sessionID)
	if err != nil {
		return err
	}

	err = a.client.Logout(tokens.AccessToken)
	if err != nil {
		return err
	}

	return nil
}

func (a *AuthService) LogoutAll(userID int64) error {
	err := a.client.LogoutAll(userID)
	if err != nil {
		return err
	}

	return nil
}

func (a *AuthService) GetTokens(sessionID string) (*authDto.RedisTokens, error) {
	tokens, err := a.redis.GetTokens(sessionID)
	if err != nil {
		return nil, err
	}

	return tokens, nil
}
