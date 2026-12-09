package handler

import (
	"encoding/json"
	"github.com/go-chi/chi/v5"
	"go.uber.org/zap"
	"learning-platform/api-gateway/internal/config"
	"learning-platform/api-gateway/internal/dto/authDto"
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/utils"
	"net/http"
	"strconv"
	"time"
)

type AuthHandler struct {
	service AuthService
	logger  *zap.Logger
	cfg     *config.Config
}

type AuthService interface {
	Login(loginReq authDto.LoginRequest) (*authDto.LoginResponse, error)
	Register(registerReq authDto.RegisterRequest) (*authDto.RegisterResponse, error)
	Logout(accessToken string) error
	LogoutAll(userId int64) error
}

func NewAuthHandler(
	service AuthService,
	logger *zap.Logger,
	cfg *config.Config,
) *AuthHandler {
	return &AuthHandler{
		service: service,
		logger:  logger,
		cfg:     cfg,
	}
}

func (a *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var loginReq authDto.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&loginReq); err != nil {
		a.logger.Error("failed decode login request", zap.Error(err))
		http.Error(w, "invalid input", http.StatusBadRequest)
		return
	}

	res, err := a.service.Login(loginReq)
	if err != nil {
		a.logger.Error("failed login user", zap.Error(err))
		http.Error(w, "failed login user", http.StatusInternalServerError)
		return
	}

	cookie := utils.CreateCookie(
		"session_id",
		res.SessionID,
		time.Now().Add(time.Duration(a.cfg.RefreshTokenLiveTime)*time.Hour*24),
	)
	http.SetCookie(w, cookie)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (a *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var registerReq authDto.RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&registerReq); err != nil {
		a.logger.Error("failed decode register body", zap.Error(err))
		http.Error(w, "invalid input", http.StatusBadRequest)
		return
	}

	if registerReq.Role != enum.RoleStudent && registerReq.Role != enum.RoleTutor {
		http.Error(w, "invalid registration role", http.StatusBadRequest)
		return
	}

	res, err := a.service.Register(registerReq)
	if err != nil {
		a.logger.Error("failed registration user", zap.Error(err))
		http.Error(w, "failed registration user", http.StatusInternalServerError)
		return
	}

	cookie := utils.CreateCookie(
		"session_id",
		res.SessionID,
		time.Now().Add(time.Duration(a.cfg.RefreshTokenLiveTime)*time.Hour*24),
	)
	http.SetCookie(w, cookie)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (a *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_id")
	if err != nil {
		a.logger.Error("failed get request cookie", zap.Error(err))
		http.Error(w, "cookie not found", http.StatusUnauthorized)
		return
	}

	if cookie.Value == "" {
		a.logger.Error("incorrect cookie value", zap.Error(err))
		http.Error(w, "incorrect cookie value", http.StatusUnauthorized)
		return
	}

	err = a.service.Logout(cookie.Value)
	if err != nil {
		a.logger.Error("failed logout user", zap.Error(err))
		http.Error(w, "failed logout user", http.StatusUnauthorized)
		return
	}

	http.SetCookie(w, utils.DeleteCookie("session_id"))
	w.WriteHeader(http.StatusOK)
}

func (a *AuthHandler) LogoutAll(w http.ResponseWriter, r *http.Request) {
	strUserId := chi.URLParam(r, "userID")
	if strUserId == "" {
		a.logger.Error("invalid param user id")
		http.Error(w, "invalid param user id", http.StatusBadRequest)
		return
	}

	userId, err := strconv.Atoi(strUserId)
	if err != nil {
		a.logger.Error("error convert string param to int", zap.Error(err))
		http.Error(w, "error convert string param to int", http.StatusInternalServerError)
		return
	}

	err = a.service.LogoutAll(int64(userId))
	if err != nil {
		a.logger.Error("failed logout all", zap.Error(err))
		http.Error(w, "failed logout all", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}
