package router

import (
	"github.com/go-chi/chi/v5"
	"learning-platform/api-gateway/internal/dto/enum"
	"net/http"
)

type PracticeRouter struct{}

type PracticeHandler interface {
	CreatePractice(w http.ResponseWriter, r *http.Request)
	GetPracticeByID(w http.ResponseWriter, r *http.Request)
	GetPracticesByTutorID(w http.ResponseWriter, r *http.Request)
	GetPracticesByStudentID(w http.ResponseWriter, r *http.Request)
	UpdatePractice(w http.ResponseWriter, r *http.Request)
	UpdatePracticeTime(w http.ResponseWriter, r *http.Request)
	UpdatePracticeSettings(w http.ResponseWriter, r *http.Request)
	DeleteOnePractice(w http.ResponseWriter, r *http.Request)
	DeletePractices(w http.ResponseWriter, r *http.Request)
	DuplicatePractice(w http.ResponseWriter, r *http.Request)
	CreatePracticeItem(w http.ResponseWriter, r *http.Request)
	UpdatePracticeItem(w http.ResponseWriter, r *http.Request)
	DeletePracticeItem(w http.ResponseWriter, r *http.Request)
	ReorderPracticeItems(w http.ResponseWriter, r *http.Request)
	DuplicatePracticeItem(w http.ResponseWriter, r *http.Request)
	CreatePracticeTemplate(w http.ResponseWriter, r *http.Request)
	GetPracticeTemplateByID(w http.ResponseWriter, r *http.Request)
	GetPracticeTemplates(w http.ResponseWriter, r *http.Request)
	UpdatePracticeTemplate(w http.ResponseWriter, r *http.Request)
	DeleteOnePracticeTemplate(w http.ResponseWriter, r *http.Request)
	DeletePracticeTemplates(w http.ResponseWriter, r *http.Request)
	DuplicatePracticeTemplate(w http.ResponseWriter, r *http.Request)
	CreatePracticeTemplateItem(w http.ResponseWriter, r *http.Request)
	UpdatePracticeTemplateItem(w http.ResponseWriter, r *http.Request)
	DeletePracticeTemplateItem(w http.ResponseWriter, r *http.Request)
	ReorderPracticeTemplateItems(w http.ResponseWriter, r *http.Request)
	DuplicatePracticeTemplateItem(w http.ResponseWriter, r *http.Request)
	CreatePracticeFromTemplate(w http.ResponseWriter, r *http.Request)
	SavePracticeAsTemplate(w http.ResponseWriter, r *http.Request)
	GrantPracticeAccess(w http.ResponseWriter, r *http.Request)
	GetPracticeStudents(w http.ResponseWriter, r *http.Request)
	RevokePracticeAccess(w http.ResponseWriter, r *http.Request)
	UpdatePracticeUserDeadline(w http.ResponseWriter, r *http.Request)
	GrantAdditionalAttempts(w http.ResponseWriter, r *http.Request)
	StartPracticeAttempt(w http.ResponseWriter, r *http.Request)
	GetCurrentPracticeAttempt(w http.ResponseWriter, r *http.Request)
	SavePracticeAnswers(w http.ResponseWriter, r *http.Request)
	SubmitPracticeAttempt(w http.ResponseWriter, r *http.Request)
	GetMyPracticeAttempts(w http.ResponseWriter, r *http.Request)
	GetPracticeAttemptResultByID(w http.ResponseWriter, r *http.Request)
	GetPendingPracticeAttempts(w http.ResponseWriter, r *http.Request)
	GetPracticeAttempts(w http.ResponseWriter, r *http.Request)
	GetPracticeAttemptByID(w http.ResponseWriter, r *http.Request)
	ReviewPracticeAnswers(w http.ResponseWriter, r *http.Request)
	CompletePracticeReview(w http.ResponseWriter, r *http.Request)
	ReturnPracticeAttempt(w http.ResponseWriter, r *http.Request)
	UpdatePracticeReview(w http.ResponseWriter, r *http.Request)
	GetPracticeStatistics(w http.ResponseWriter, r *http.Request)
	GetPracticeItemStatistics(w http.ResponseWriter, r *http.Request)
	GetStudentPracticeStatistics(w http.ResponseWriter, r *http.Request)
	GetMyPracticeStatistics(w http.ResponseWriter, r *http.Request)
	AddMediaToPractice(w http.ResponseWriter, r *http.Request)
}

func NewPracticeRouter() *PracticeRouter {
	return &PracticeRouter{}
}

func (p *PracticeRouter) PracticeRoutes(
	r chi.Router,
	h PracticeHandler,
	jwtMiddleware func(http.Handler) http.Handler,
	roleMiddleware func(minNeededRole enum.UserRole) func(http.Handler) http.Handler,
) {
	r.With(jwtMiddleware).Route("/api/practice", func(r chi.Router) {
		r.With(roleMiddleware(enum.RoleTutor)).Post("/", h.CreatePractice)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/{practiceID}", h.GetPracticeByID)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/tutor", h.GetPracticesByTutorID)
		r.With(roleMiddleware(enum.RoleStudent)).Get("/student", h.GetPracticesByStudentID)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}", h.UpdatePractice)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}/time", h.UpdatePracticeTime)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}/settings", h.UpdatePracticeSettings)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/{practiceID}", h.DeleteOnePractice)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/", h.DeletePractices)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/duplicate", h.DuplicatePractice)

		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/item", h.CreatePracticeItem)
		r.With(roleMiddleware(enum.RoleTutor)).Put("/{practiceID}/item/{practiceItemID}", h.UpdatePracticeItem)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/{practiceID}/item/{practiceItemID}", h.DeletePracticeItem)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}/item/reorder", h.ReorderPracticeItems)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/item/{practiceItemID}/duplicate", h.DuplicatePracticeItem)

		r.With(roleMiddleware(enum.RoleTutor)).Post("/template", h.CreatePracticeTemplate)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/template/{practiceTemplateID}", h.GetPracticeTemplateByID)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/template", h.GetPracticeTemplates)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/template/{practiceTemplateID}", h.UpdatePracticeTemplate)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/template/{practiceTemplateID}", h.DeleteOnePracticeTemplate)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/template", h.DeletePracticeTemplates)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/template/{practiceTemplateID}/duplicate", h.DuplicatePracticeTemplate)

		r.With(roleMiddleware(enum.RoleTutor)).Post("/template/{practiceTemplateID}/item", h.CreatePracticeTemplateItem)
		r.With(roleMiddleware(enum.RoleTutor)).Put("/template/{practiceTemplateID}/item/{practiceTemplateItemID}", h.UpdatePracticeTemplateItem)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/template/{practiceTemplateID}/item/{practiceTemplateItemID}", h.DeletePracticeTemplateItem)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/template/{practiceTemplateID}/item/reorder", h.ReorderPracticeTemplateItems)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/template/{practiceTemplateID}/item/{practiceTemplateItemID}/duplicate", h.DuplicatePracticeTemplateItem)

		r.With(roleMiddleware(enum.RoleTutor)).Post("/template/{practiceTemplateID}/create-practice", h.CreatePracticeFromTemplate)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/save-as-template", h.SavePracticeAsTemplate)

		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/access", h.GrantPracticeAccess)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/{practiceID}/students", h.GetPracticeStudents)
		r.With(roleMiddleware(enum.RoleTutor)).Delete("/{practiceID}/access", h.RevokePracticeAccess)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}/student/{studentID}/deadline", h.UpdatePracticeUserDeadline)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/student/{studentID}/additional-attempts", h.GrantAdditionalAttempts)

		r.With(roleMiddleware(enum.RoleStudent)).Post("/{practiceID}/attempt", h.StartPracticeAttempt)
		r.With(roleMiddleware(enum.RoleStudent)).Get("/{practiceID}/attempt/current", h.GetCurrentPracticeAttempt)
		r.With(roleMiddleware(enum.RoleStudent)).Patch("/{practiceID}/attempt/{practiceAttemptID}/answers", h.SavePracticeAnswers)
		r.With(roleMiddleware(enum.RoleStudent)).Post("/{practiceID}/attempt/{practiceAttemptID}/submit", h.SubmitPracticeAttempt)
		r.With(roleMiddleware(enum.RoleStudent)).Get("/{practiceID}/attempt/my", h.GetMyPracticeAttempts)
		r.With(roleMiddleware(enum.RoleStudent)).Get("/{practiceID}/attempt/{practiceAttemptID}/result", h.GetPracticeAttemptResultByID)

		r.With(roleMiddleware(enum.RoleTutor)).Get("/attempt/pending", h.GetPendingPracticeAttempts)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/{practiceID}/attempt", h.GetPracticeAttempts)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/{practiceID}/attempt/{practiceAttemptID}", h.GetPracticeAttemptByID)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/attempt/{practiceAttemptID}/review", h.ReviewPracticeAnswers)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/attempt/{practiceAttemptID}/review/complete", h.CompletePracticeReview)
		r.With(roleMiddleware(enum.RoleTutor)).Post("/{practiceID}/attempt/{practiceAttemptID}/return", h.ReturnPracticeAttempt)
		r.With(roleMiddleware(enum.RoleTutor)).Patch("/{practiceID}/attempt/{practiceAttemptID}/review", h.UpdatePracticeReview)

		r.With(roleMiddleware(enum.RoleTutor)).Get("/statistics", h.GetPracticeStatistics)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/statistics/item", h.GetPracticeItemStatistics)
		r.With(roleMiddleware(enum.RoleTutor)).Get("/statistics/student", h.GetStudentPracticeStatistics)
		r.With(roleMiddleware(enum.RoleStudent)).Get("/statistics/my", h.GetMyPracticeStatistics)

		r.With(roleMiddleware(enum.RoleStudent)).Post("/media", h.AddMediaToPractice)
	})
}
