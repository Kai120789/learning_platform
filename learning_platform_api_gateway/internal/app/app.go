package app

import (
	"fmt"
	"go.uber.org/zap"
	"learning-platform/api-gateway/internal/config"
	"learning-platform/api-gateway/internal/middleware"
	"learning-platform/api-gateway/internal/redis"
	"learning-platform/api-gateway/internal/service"
	"learning-platform/api-gateway/internal/transport/grpc"
	"learning-platform/api-gateway/internal/transport/http/handler"
	"learning-platform/api-gateway/internal/transport/http/router"
	"learning-platform/api-gateway/pkg/logger"
	"net/http"
)

func Start() {
	cfg := config.GetConfig()

	zapLog, err := logger.New(cfg.LogLevel)
	if err != nil {
		fmt.Println(err.Error())
	}

	log := zapLog.ZapLogger

	redisConn, err := redis.Connection(cfg.RedisUrl)
	if err != nil {
		log.Fatal("error connect to redis", zap.Error(err))
	}

	defer redisConn.Close()

	redisLayer := redis.New(redisConn)

	client, err := grpc.NewClient(
		cfg.UserServiceUrl,
		cfg.AuthServiceUrl,
		cfg.GroupServiceUrl,
		cfg.LessonServiceUrl,
		cfg.ScheduleServiceUrl,
		cfg.SubjectServiceUrl,
		cfg.MediaServiceUrl,
		cfg.MaterialServiceUrl,
		cfg.TutorServiceUrl,
		cfg.BoardServiceUrl,
		cfg.PracticeServiceUrl,
	)
	if err != nil {
		log.Fatal("init grpc client error", zap.Error(err))
	}

	serviceLayer := service.New(&service.Client{
		UserClient:     client.UserClient,
		AuthClient:     client.AuthClient,
		GroupClient:    client.GroupClient,
		LessonClient:   client.LessonClient,
		ScheduleClient: client.ScheduleClient,
		SubjectClient:  client.SubjectClient,
		MediaClient:    client.MediaClient,
		MaterialClient: client.MaterialClient,
		TutorClient:    client.TutorClient,
		BoardClient:    client.BoardClient,
		PracticeClient: client.PracticeClient,
	}, redisLayer)

	_ = serviceLayer

	handlerLayer := handler.New(&handler.Service{
		AuthService:     serviceLayer.AuthService,
		UserService:     serviceLayer.UserService,
		GroupService:    serviceLayer.GroupService,
		LessonService:   serviceLayer.LessonService,
		ScheduleService: serviceLayer.ScheduleService,
		SubjectService:  serviceLayer.SubjectService,
		MaterialService: serviceLayer.MaterialService,
		TutorService:    serviceLayer.TutorService,
		BoardService:    serviceLayer.BoardService,
		PracticeService: serviceLayer.PracticeService,
	}, log, cfg)

	jwtMiddleware := middleware.JWT([]byte(cfg.SignedKey), cfg.RefreshTokenLiveTime, serviceLayer.AuthService)

	r := router.New(&router.Handler{
		AuthHandler:     handlerLayer.AuthHandler,
		UserHandler:     handlerLayer.UserHandler,
		GroupHandler:    handlerLayer.GroupHandler,
		LessonHandler:   handlerLayer.LessonHandler,
		ScheduleHandler: handlerLayer.ScheduleHandler,
		SubjectHandler:  handlerLayer.SubjectHandler,
		MaterialHandler: handlerLayer.MaterialHandler,
		TutorHandler:    handlerLayer.TutorHandler,
		BoardHandler:    handlerLayer.BoardHandler,
		PracticeHandler: handlerLayer.PracticeHandler,
	}, jwtMiddleware, middleware.MinNeededRole)

	server := &http.Server{
		Addr:    cfg.ServerAddress,
		Handler: r,
	}

	log.Info("http server started", zap.String("address", cfg.ServerAddress))
	if err := server.ListenAndServe(); err != nil {
		log.Error("failed to start http server", zap.Error(err))
	}
}
