package handler

import (
	"encoding/json"
	"fmt"
	"github.com/go-chi/chi/v5"
	"go.uber.org/zap"
	"io"
	"slices"
	"strings"

	"learning-platform/api-gateway/internal/dto/mediaDto"
	"learning-platform/api-gateway/internal/dto/practiceDto"
	"net/http"
	"strconv"
)

type PracticeHandler struct {
	service PracticeService
	logger  *zap.Logger
}

type PracticeService interface {
	CreatePractice(tutorID int64, req practiceDto.CreatePractice) (*practiceDto.Practice, error)
	GetPracticeByID(tutorID int64, practiceID int64) (*practiceDto.Practice, error)
	GetPracticesByTutorID(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.Practice, int64, error)
	GetPracticesByStudentID(studentID int64, params practiceDto.GetWithPagination) ([]practiceDto.StudentPracticePreview, int64, error)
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
	GetPracticeTemplates(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeTemplate, int64, error)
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
	GrantPracticeAccess(tutorID int64, practiceID int64, req practiceDto.GrantPracticeAccess) error
	GetPracticeStudents(tutorID int64, practiceID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeStudent, int64, error)
	RevokePracticeAccess(tutorID int64, practiceID int64, req practiceDto.RevokePracticeAccess) error
	UpdatePracticeUserDeadline(tutorID int64, practiceID int64, studentID int64, req practiceDto.UpdatePracticeUserDeadline) error
	GrantAdditionalAttempts(tutorID int64, practiceID int64, studentID int64, req practiceDto.GrantAdditionalAttempts) error
	StartPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error)
	GetCurrentPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error)
	SavePracticeAnswers(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SavePracticeAnswers) (*practiceDto.PracticeRevision, error)
	SubmitPracticeAttempt(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SubmitPracticeAttempt) (*practiceDto.PracticeAttempt, error)
	GetMyPracticeAttempts(studentID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error)
	GetPracticeAttemptResultByID(studentID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeWithAttempt, error)
	GetPendingPracticeAttempts(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.PendingPracticeAttempt, int64, error)
	GetPracticeAttempts(tutorID int64, practiceID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeAttempt, int64, error)
	GetPracticeAttemptByID(tutorID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeAttempt, error)
	ReviewPracticeAnswers(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReviewPracticeAnswers) error
	CompletePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.CompletePracticeReview) error
	ReturnPracticeAttempt(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReturnPracticeAttempt) error
	UpdatePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.UpdatePracticeReview) error
	GetPracticeStatistics() error
	GetPracticeItemStatistics() error
	GetStudentPracticeStatistics() error
	GetMyPracticeStatistics() error
	AddMediaToPractice(files []mediaDto.FileDataType) ([]string, error)
}

func NewPracticeHandler(service PracticeService, logger *zap.Logger) *PracticeHandler {
	return &PracticeHandler{
		service: service,
		logger:  logger,
	}
}

func (p *PracticeHandler) CreatePractice(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var req practiceDto.CreatePractice
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || (req.SubjectID != nil && *req.SubjectID <= 0) {
		p.logger.Error("invalid create practice dto", zap.Error(err))
		http.Error(w, "invalid create practice dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.CreatePractice(userID, req)
	if err != nil {
		p.logger.Error("failed to create practice", zap.Error(err))
		http.Error(w, "failed to create practice", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPracticeByID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetPracticeByID(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to get practice by id", zap.Error(err))
		http.Error(w, "failed to get practice by id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPracticesByTutorID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	params, err := practicePagination(r, "subject_id")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPracticesByTutorID(userID, params)
	if err != nil {
		p.logger.Error("failed to get practices by tutor id", zap.Error(err))
		http.Error(w, "failed to get practices by tutor id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		Practices []practiceDto.Practice `json:"practices"`
		Count     int64                  `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{Practices: res, Count: count})
}

func (p *PracticeHandler) GetPracticesByStudentID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	params, err := practicePagination(r, "subject_id", "status")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	switch params.Status {
	case "", "all", "todo", "sent":
	default:
		http.Error(w, "invalid param status", http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPracticesByStudentID(userID, params)
	if err != nil {
		p.logger.Error("failed to get practices by student id", zap.Error(err))
		http.Error(w, "failed to get practices by student id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		Practices []practiceDto.StudentPracticePreview `json:"practices"`
		Count     int64                                `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{Practices: res, Count: count})
}

func (p *PracticeHandler) UpdatePractice(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePractice
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || (req.SubjectID != nil && *req.SubjectID <= 0) {
		p.logger.Error("invalid update practice dto", zap.Error(err))
		http.Error(w, "invalid update practice dto", http.StatusBadRequest)
		return
	}

	err = p.service.UpdatePractice(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to update practice", zap.Error(err))
		http.Error(w, "failed to update practice", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) UpdatePracticeTime(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeTime
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice time dto", zap.Error(err))
		http.Error(w, "invalid update practice time dto", http.StatusBadRequest)
		return
	}

	err = p.service.UpdatePracticeTime(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to update practice time", zap.Error(err))
		http.Error(w, "failed to update practice time", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) UpdatePracticeSettings(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeSettings
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice settings dto", zap.Error(err))
		http.Error(w, "invalid update practice settings dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.UpdatePracticeSettings(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to update practice settings", zap.Error(err))
		http.Error(w, "failed to update practice settings", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) DeleteOnePractice(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	err = p.service.DeleteOnePractice(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to delete one practice", zap.Error(err))
		http.Error(w, "failed to delete one practice", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DeletePractices(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var req practiceDto.DeletePractices
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid delete practices dto", zap.Error(err))
		http.Error(w, "invalid delete practices dto", http.StatusBadRequest)
		return
	}

	err := p.service.DeletePractices(userID, req)
	if err != nil {
		p.logger.Error("failed to delete practices", zap.Error(err))
		http.Error(w, "failed to delete practices", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DuplicatePractice(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.DuplicatePractice(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to duplicate practice", zap.Error(err))
		http.Error(w, "failed to duplicate practice", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) CreatePracticeItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.CreatePracticeItem
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid create practice item dto", zap.Error(err))
		http.Error(w, "invalid create practice item dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.CreatePracticeItem(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to create practice item", zap.Error(err))
		http.Error(w, "failed to create practice item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) UpdatePracticeItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice item id", zap.Error(err))
		http.Error(w, "invalid param practice item id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeItem
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice item dto", zap.Error(err))
		http.Error(w, "invalid update practice item dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.UpdatePracticeItem(userID, practiceID, practiceItemID, req)
	if err != nil {
		p.logger.Error("failed to update practice item", zap.Error(err))
		http.Error(w, "failed to update practice item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) DeletePracticeItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice item id", zap.Error(err))
		http.Error(w, "invalid param practice item id", http.StatusBadRequest)
		return
	}

	err = p.service.DeletePracticeItem(userID, practiceID, practiceItemID)
	if err != nil {
		p.logger.Error("failed to delete practice item", zap.Error(err))
		http.Error(w, "failed to delete practice item", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) ReorderPracticeItems(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.ReorderPracticeItems
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid reorder practice items dto", zap.Error(err))
		http.Error(w, "invalid reorder practice items dto", http.StatusBadRequest)
		return
	}

	err = p.service.ReorderPracticeItems(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to reorder practice items", zap.Error(err))
		http.Error(w, "failed to reorder practice items", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DuplicatePracticeItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice item id", zap.Error(err))
		http.Error(w, "invalid param practice item id", http.StatusBadRequest)
		return
	}

	res, err := p.service.DuplicatePracticeItem(userID, practiceID, practiceItemID)
	if err != nil {
		p.logger.Error("failed to duplicate practice item", zap.Error(err))
		http.Error(w, "failed to duplicate practice item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) CreatePracticeTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var req practiceDto.CreatePracticeTemplate
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || (req.SubjectID != nil && *req.SubjectID <= 0) {
		p.logger.Error("invalid create practice template dto", zap.Error(err))
		http.Error(w, "invalid create practice template dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.CreatePracticeTemplate(userID, req)
	if err != nil {
		p.logger.Error("failed to create practice template", zap.Error(err))
		http.Error(w, "failed to create practice template", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPracticeTemplateByID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetPracticeTemplateByID(userID, practiceTemplateID)
	if err != nil {
		p.logger.Error("failed to get practice template by id", zap.Error(err))
		http.Error(w, "failed to get practice template by id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPracticeTemplates(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	params, err := practicePagination(r, "subject_id")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPracticeTemplates(userID, params)
	if err != nil {
		p.logger.Error("failed to get practice templates", zap.Error(err))
		http.Error(w, "failed to get practice templates", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		PracticeTemplates []practiceDto.PracticeTemplate `json:"practice_templates"`
		Count             int64                          `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{PracticeTemplates: res, Count: count})
}

func (p *PracticeHandler) UpdatePracticeTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeTemplate
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || (req.SubjectID != nil && *req.SubjectID <= 0) {
		p.logger.Error("invalid update practice template dto", zap.Error(err))
		http.Error(w, "invalid update practice template dto", http.StatusBadRequest)
		return
	}

	err = p.service.UpdatePracticeTemplate(userID, practiceTemplateID, req)
	if err != nil {
		p.logger.Error("failed to update practice template", zap.Error(err))
		http.Error(w, "failed to update practice template", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DeleteOnePracticeTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	err = p.service.DeleteOnePracticeTemplate(userID, practiceTemplateID)
	if err != nil {
		p.logger.Error("failed to delete one practice template", zap.Error(err))
		http.Error(w, "failed to delete one practice template", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DeletePracticeTemplates(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var req practiceDto.DeletePracticeTemplates
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid delete practice templates dto", zap.Error(err))
		http.Error(w, "invalid delete practice templates dto", http.StatusBadRequest)
		return
	}

	err := p.service.DeletePracticeTemplates(userID, req)
	if err != nil {
		p.logger.Error("failed to delete practice templates", zap.Error(err))
		http.Error(w, "failed to delete practice templates", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DuplicatePracticeTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	res, err := p.service.DuplicatePracticeTemplate(userID, practiceTemplateID)
	if err != nil {
		p.logger.Error("failed to duplicate practice template", zap.Error(err))
		http.Error(w, "failed to duplicate practice template", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) CreatePracticeTemplateItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	var req practiceDto.CreatePracticeTemplateItem
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid create practice template item dto", zap.Error(err))
		http.Error(w, "invalid create practice template item dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.CreatePracticeTemplateItem(userID, practiceTemplateID, req)
	if err != nil {
		p.logger.Error("failed to create practice template item", zap.Error(err))
		http.Error(w, "failed to create practice template item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) UpdatePracticeTemplateItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	practiceTemplateItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template item id", zap.Error(err))
		http.Error(w, "invalid param practice template item id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeTemplateItem
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice template item dto", zap.Error(err))
		http.Error(w, "invalid update practice template item dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.UpdatePracticeTemplateItem(userID, practiceTemplateID, practiceTemplateItemID, req)
	if err != nil {
		p.logger.Error("failed to update practice template item", zap.Error(err))
		http.Error(w, "failed to update practice template item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) DeletePracticeTemplateItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	practiceTemplateItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template item id", zap.Error(err))
		http.Error(w, "invalid param practice template item id", http.StatusBadRequest)
		return
	}

	err = p.service.DeletePracticeTemplateItem(userID, practiceTemplateID, practiceTemplateItemID)
	if err != nil {
		p.logger.Error("failed to delete practice template item", zap.Error(err))
		http.Error(w, "failed to delete practice template item", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) ReorderPracticeTemplateItems(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	var req practiceDto.ReorderPracticeTemplateItems
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid reorder practice template items dto", zap.Error(err))
		http.Error(w, "invalid reorder practice template items dto", http.StatusBadRequest)
		return
	}

	err = p.service.ReorderPracticeTemplateItems(userID, practiceTemplateID, req)
	if err != nil {
		p.logger.Error("failed to reorder practice template items", zap.Error(err))
		http.Error(w, "failed to reorder practice template items", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) DuplicatePracticeTemplateItem(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	practiceTemplateItemID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateItemID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template item id", zap.Error(err))
		http.Error(w, "invalid param practice template item id", http.StatusBadRequest)
		return
	}

	res, err := p.service.DuplicatePracticeTemplateItem(userID, practiceTemplateID, practiceTemplateItemID)
	if err != nil {
		p.logger.Error("failed to duplicate practice template item", zap.Error(err))
		http.Error(w, "failed to duplicate practice template item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) CreatePracticeFromTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceTemplateID, err := strconv.ParseInt(chi.URLParam(r, "practiceTemplateID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice template id", zap.Error(err))
		http.Error(w, "invalid param practice template id", http.StatusBadRequest)
		return
	}

	res, err := p.service.CreatePracticeFromTemplate(userID, practiceTemplateID)
	if err != nil {
		p.logger.Error("failed to create practice from template", zap.Error(err))
		http.Error(w, "failed to create practice from template", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) SavePracticeAsTemplate(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.SavePracticeAsTemplate(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to save practice as template", zap.Error(err))
		http.Error(w, "failed to save practice as template", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GrantPracticeAccess(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.GrantPracticeAccess
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid grant practice access dto", zap.Error(err))
		http.Error(w, "invalid grant practice access dto", http.StatusBadRequest)
		return
	}

	err = p.service.GrantPracticeAccess(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to grant practice access", zap.Error(err))
		http.Error(w, "failed to grant practice access", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GetPracticeStudents(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	params, err := practicePagination(r)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPracticeStudents(userID, practiceID, params)
	if err != nil {
		p.logger.Error("failed to get practice students", zap.Error(err))
		http.Error(w, "failed to get practice students", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		Students []practiceDto.PracticeStudent `json:"students"`
		Count    int64                         `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{Students: res, Count: count})
}

func (p *PracticeHandler) RevokePracticeAccess(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	var req practiceDto.RevokePracticeAccess
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid revoke practice access dto", zap.Error(err))
		http.Error(w, "invalid revoke practice access dto", http.StatusBadRequest)
		return
	}

	err = p.service.RevokePracticeAccess(userID, practiceID, req)
	if err != nil {
		p.logger.Error("failed to revoke practice access", zap.Error(err))
		http.Error(w, "failed to revoke practice access", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) UpdatePracticeUserDeadline(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	studentID, err := strconv.ParseInt(chi.URLParam(r, "studentID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param student id", zap.Error(err))
		http.Error(w, "invalid param student id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeUserDeadline
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice user deadline dto", zap.Error(err))
		http.Error(w, "invalid update practice user deadline dto", http.StatusBadRequest)
		return
	}

	err = p.service.UpdatePracticeUserDeadline(userID, practiceID, studentID, req)
	if err != nil {
		p.logger.Error("failed to update practice user deadline", zap.Error(err))
		http.Error(w, "failed to update practice user deadline", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GrantAdditionalAttempts(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	studentID, err := strconv.ParseInt(chi.URLParam(r, "studentID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param student id", zap.Error(err))
		http.Error(w, "invalid param student id", http.StatusBadRequest)
		return
	}

	var req practiceDto.GrantAdditionalAttempts
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid grant additional attempts dto", zap.Error(err))
		http.Error(w, "invalid grant additional attempts dto", http.StatusBadRequest)
		return
	}

	err = p.service.GrantAdditionalAttempts(userID, practiceID, studentID, req)
	if err != nil {
		p.logger.Error("failed to grant additional attempts", zap.Error(err))
		http.Error(w, "failed to grant additional attempts", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) StartPracticeAttempt(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.StartPracticeAttempt(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to start practice attempt", zap.Error(err))
		http.Error(w, "failed to start practice attempt", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetCurrentPracticeAttempt(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetCurrentPracticeAttempt(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to get current practice attempt", zap.Error(err))
		http.Error(w, "failed to get current practice attempt", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) SavePracticeAnswers(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.SavePracticeAnswers
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid save practice answers dto", zap.Error(err))
		http.Error(w, "invalid save practice answers dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.SavePracticeAnswers(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to save practice answers", zap.Error(err))
		http.Error(w, "failed to save practice answers", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) SubmitPracticeAttempt(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.SubmitPracticeAttempt
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid submit practice attempt dto", zap.Error(err))
		http.Error(w, "invalid submit practice attempt dto", http.StatusBadRequest)
		return
	}

	res, err := p.service.SubmitPracticeAttempt(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to submit practice attempt", zap.Error(err))
		http.Error(w, "failed to submit practice attempt", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetMyPracticeAttempts(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetMyPracticeAttempts(userID, practiceID)
	if err != nil {
		p.logger.Error("failed to get my practice attempts", zap.Error(err))
		http.Error(w, "failed to get my practice attempts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPracticeAttemptResultByID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetPracticeAttemptResultByID(userID, practiceID, practiceAttemptID)
	if err != nil {
		p.logger.Error("failed to get practice attempt result by id", zap.Error(err))
		http.Error(w, "failed to get practice attempt result by id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) GetPendingPracticeAttempts(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	params, err := practicePagination(r, "group_id")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPendingPracticeAttempts(userID, params)
	if err != nil {
		p.logger.Error("failed to get pending practice attempts", zap.Error(err))
		http.Error(w, "failed to get pending practice attempts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		Attempts []practiceDto.PendingPracticeAttempt `json:"attempts"`
		Count    int64                                `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{Attempts: res, Count: count})
}

func (p *PracticeHandler) GetPracticeAttempts(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	params, err := practicePagination(r, "student_id", "status")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	switch params.Status {
	case "", "IN_PROGRESS", "SUBMITTED", "CHECKED", "RETURNED":
	default:
		http.Error(w, "invalid param status", http.StatusBadRequest)
		return
	}

	res, count, err := p.service.GetPracticeAttempts(userID, practiceID, params)
	if err != nil {
		p.logger.Error("failed to get practice attempts", zap.Error(err))
		http.Error(w, "failed to get practice attempts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if params.Limit == 0 {
		json.NewEncoder(w).Encode(res)
		return
	}
	type responseDTO struct {
		Attempts []practiceDto.PracticeAttempt `json:"attempts"`
		Count    int64                         `json:"count"`
	}
	json.NewEncoder(w).Encode(responseDTO{Attempts: res, Count: count})
}

func (p *PracticeHandler) GetPracticeAttemptByID(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	res, err := p.service.GetPracticeAttemptByID(userID, practiceID, practiceAttemptID)
	if err != nil {
		p.logger.Error("failed to get practice attempt by id", zap.Error(err))
		http.Error(w, "failed to get practice attempt by id", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(res)
}

func (p *PracticeHandler) ReviewPracticeAnswers(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.ReviewPracticeAnswers
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid review practice answers dto", zap.Error(err))
		http.Error(w, "invalid review practice answers dto", http.StatusBadRequest)
		return
	}

	err = p.service.ReviewPracticeAnswers(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to review practice answers", zap.Error(err))
		http.Error(w, "failed to review practice answers", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) CompletePracticeReview(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.CompletePracticeReview
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && err != io.EOF {
		p.logger.Error("invalid complete practice review dto", zap.Error(err))
		http.Error(w, "invalid complete practice review dto", http.StatusBadRequest)
		return
	}

	err = p.service.CompletePracticeReview(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to complete practice review", zap.Error(err))
		http.Error(w, "failed to complete practice review", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) ReturnPracticeAttempt(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.ReturnPracticeAttempt
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && err != io.EOF {
		p.logger.Error("invalid return practice attempt dto", zap.Error(err))
		http.Error(w, "invalid return practice attempt dto", http.StatusBadRequest)
		return
	}

	err = p.service.ReturnPracticeAttempt(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to return practice attempt", zap.Error(err))
		http.Error(w, "failed to return practice attempt", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) UpdatePracticeReview(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error("user unauthorized", zap.Int64("userID", userID))
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	practiceID, err := strconv.ParseInt(chi.URLParam(r, "practiceID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice id", zap.Error(err))
		http.Error(w, "invalid param practice id", http.StatusBadRequest)
		return
	}

	practiceAttemptID, err := strconv.ParseInt(chi.URLParam(r, "practiceAttemptID"), 10, 64)
	if err != nil {
		p.logger.Error("invalid param practice attempt id", zap.Error(err))
		http.Error(w, "invalid param practice attempt id", http.StatusBadRequest)
		return
	}

	var req practiceDto.UpdatePracticeReview
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		p.logger.Error("invalid update practice review dto", zap.Error(err))
		http.Error(w, "invalid update practice review dto", http.StatusBadRequest)
		return
	}

	err = p.service.UpdatePracticeReview(userID, practiceID, practiceAttemptID, req)
	if err != nil {
		p.logger.Error("failed to update practice review", zap.Error(err))
		http.Error(w, "failed to update practice review", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GetPracticeStatistics(w http.ResponseWriter, r *http.Request) {
	err := p.service.GetPracticeStatistics()
	if err != nil {
		p.logger.Error("failed to get practice statistics", zap.Error(err))
		http.Error(w, "failed to get practice statistics", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GetPracticeItemStatistics(w http.ResponseWriter, r *http.Request) {
	err := p.service.GetPracticeItemStatistics()
	if err != nil {
		p.logger.Error("failed to get practice item statistics", zap.Error(err))
		http.Error(w, "failed to get practice item statistics", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GetStudentPracticeStatistics(w http.ResponseWriter, r *http.Request) {
	err := p.service.GetStudentPracticeStatistics()
	if err != nil {
		p.logger.Error("failed to get student practice statistics", zap.Error(err))
		http.Error(w, "failed to get student practice statistics", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) GetMyPracticeStatistics(w http.ResponseWriter, r *http.Request) {
	err := p.service.GetMyPracticeStatistics()
	if err != nil {
		p.logger.Error("failed to get my practice statistics", zap.Error(err))
		http.Error(w, "failed to get my practice statistics", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

func (p *PracticeHandler) AddMediaToPractice(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value("user_id").(int64)
	if !ok {
		p.logger.Error(
			"user unauthorized",
			zap.Int64("userID", userID),
		)
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	if err := r.ParseMultipartForm(100 << 20); err != nil {
		p.logger.Error("failed to parse multipart form", zap.Error(err))
		http.Error(w, "invalid multipart form", http.StatusBadRequest)
		return
	}

	fileHeaders := r.MultipartForm.File["files"]
	if len(fileHeaders) == 0 {
		http.Error(w, "files are required", http.StatusBadRequest)
		return
	}

	files := make([]mediaDto.FileDataType, 0, len(fileHeaders))

	for _, header := range fileHeaders {
		file, err := header.Open()
		if err != nil {
			p.logger.Error(
				"failed to open uploaded file",
				zap.String("fileName", header.Filename),
				zap.Error(err),
			)
			http.Error(w, "failed to open file", http.StatusBadRequest)
			return
		}

		data, err := io.ReadAll(file)
		_ = file.Close()

		if err != nil {
			p.logger.Error(
				"failed to read uploaded file",
				zap.String("fileName", header.Filename),
				zap.Error(err),
			)
			http.Error(w, "failed to read file", http.StatusBadRequest)
			return
		}

		contentType := header.Header.Get("Content-Type")
		if contentType == "" {
			contentType = http.DetectContentType(data)
		}

		files = append(files, mediaDto.FileDataType{
			FileMetadata: mediaDto.FileMetadata{
				FileName:    header.Filename,
				ContentType: contentType,
				Size:        uint64(len(data)),
			},
			Data: data,
		})
	}

	res, err := p.service.AddMediaToPractice(files)
	if err != nil {
		p.logger.Error("failed to add media to practice", zap.Error(err))
		http.Error(w, "failed to add media to practice", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}

func practicePagination(r *http.Request, filters ...string) (practiceDto.GetWithPagination, error) {
	var params practiceDto.GetWithPagination
	query := r.URL.Query()
	hasFilters := false
	for _, key := range []string{"status", "subject_id", "student_id", "group_id"} {
		if !query.Has(key) {
			continue
		}
		hasFilters = true
		if !slices.Contains(filters, key) {
			return params, fmt.Errorf("invalid param %s", key)
		}
		if key == "status" {
			params.Status = query.Get(key)
			continue
		}

		id, err := strconv.ParseInt(query.Get(key), 10, 64)
		if err != nil || id < 1 {
			return params, fmt.Errorf("invalid param %s", key)
		}
		switch key {
		case "subject_id":
			params.SubjectID = &id
		case "student_id":
			params.StudentID = &id
		case "group_id":
			params.GroupID = &id
		}
	}

	// Keep the original array response until the client requests a page or a filter.
	if !query.Has("page") && !query.Has("limit") && !query.Has("search") && !hasFilters {
		return params, nil
	}
	params.Page, params.Limit = 1, 20
	var err error
	if query.Has("page") {
		params.Page, err = strconv.ParseInt(query.Get("page"), 10, 32)
		if err != nil || params.Page < 1 {
			return params, fmt.Errorf("invalid param page")
		}
	}
	if query.Has("limit") {
		params.Limit, err = strconv.ParseInt(query.Get("limit"), 10, 32)
		if err != nil || params.Limit < 1 || params.Limit > 100 {
			return params, fmt.Errorf("invalid param limit")
		}
	}
	params.Search = strings.TrimSpace(query.Get("search"))
	return params, nil
}
