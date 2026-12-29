package router

import (
	"github.com/go-chi/cors"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/middleware"
	"net/http"

	"github.com/go-chi/chi/v5"
)

type Router struct {
	UserRouter     *UserRouter
	AuthRouter     *AuthRouter
	GroupRouter    *GroupRouter
	LessonRouter   *LessonRouter
	ScheduleRouter *ScheduleRouter
	SubjectRouter  *SubjectRouter
	MaterialRouter *MaterialRouter
	TutorRouter    *TutorRouter
	BoardRouter    *BoardRouter
	PracticeRouter *PracticeRouter
}

type Handler struct {
	UserHandler     UserHandler
	AuthHandler     AuthHandler
	GroupHandler    GroupHandler
	LessonHandler   LessonHandler
	ScheduleHandler ScheduleHandler
	SubjectHandler  SubjectHandler
	MaterialHandler MaterialHandler
	TutorHandler    TutorHandler
	BoardHandler    BoardHandler
	PracticeHandler PracticeHandler
}

func New(
	handler *Handler,
	jwtMiddleware func(http.Handler) http.Handler,
	roleMiddleware func(minNeededRole enum.UserRole) func(http.Handler) http.Handler,
) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.HTTPMetrics)

	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: []string{
			"http://localhost:5173",
			"http://localhost:5174",
			"http://192.168.1.101:5173",
		},
		AllowedMethods: []string{
			"GET",
			"POST",
			"PATCH",
			"PUT",
			"DELETE",
			"OPTIONS",
		},
		AllowedHeaders: []string{
			"Accept",
			"Authorization",
			"Content-Type",
		},
		AllowCredentials: true,
	}))

	router := &Router{
		AuthRouter:     NewAuthRouter(),
		UserRouter:     NewUserRouter(),
		GroupRouter:    NewGroupRouter(),
		LessonRouter:   NewLessonRouter(),
		ScheduleRouter: NewScheduleRouter(),
		SubjectRouter:  NewSubjectRouter(),
		MaterialRouter: NewMaterialRouter(),
		TutorRouter:    NewTutorRouter(),
		BoardRouter:    NewBoardRouter(),
		PracticeRouter: NewPracticeRouter(),
	}

	router.UserRouter.UserRoutes(r, handler.UserHandler, jwtMiddleware, roleMiddleware)
	router.AuthRouter.AuthRoutes(r, handler.AuthHandler, jwtMiddleware, roleMiddleware)
	router.GroupRouter.GroupRoutes(r, handler.GroupHandler, jwtMiddleware, roleMiddleware)
	router.LessonRouter.LessonRoutes(r, handler.LessonHandler, jwtMiddleware, roleMiddleware)
	router.ScheduleRouter.ScheduleRoutes(r, handler.ScheduleHandler, jwtMiddleware, roleMiddleware)
	router.SubjectRouter.SubjectRoutes(r, handler.SubjectHandler, jwtMiddleware, roleMiddleware)
	router.MaterialRouter.MaterialRoutes(r, handler.MaterialHandler, jwtMiddleware, roleMiddleware)
	router.TutorRouter.TutorRoutes(r, handler.TutorHandler, jwtMiddleware, roleMiddleware)
	router.BoardRouter.BoardRoutes(r, handler.BoardHandler, jwtMiddleware, roleMiddleware)
	router.PracticeRouter.PracticeRoutes(r, handler.PracticeHandler, jwtMiddleware, roleMiddleware)

	r.Handle("/metrics", promhttp.Handler())

	return r
}
