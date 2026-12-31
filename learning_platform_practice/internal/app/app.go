package app

import (
	"context"
	"fmt"
	"go.uber.org/zap"
	"learning-platform/practice/internal/config"
	"learning-platform/practice/internal/service"
	"learning-platform/practice/internal/storage"
	"learning-platform/practice/internal/transport/grpc"
	"learning-platform/practice/internal/worker"
	"learning-platform/practice/pkg/logger"
	"os"
	"os/signal"
	"sync"
	"syscall"
)

func StartApp() {
	cfg := config.GetConfig()

	zapLog, err := logger.New(cfg.LogLevel)
	if err != nil {
		fmt.Println(err.Error())
	}

	log := zapLog.ZapLogger

	dbConn, err := storage.Connection(cfg.DBDSN)
	if err != nil {
		log.Fatal("error connect to db: ", zap.Error(err))
	}
	defer dbConn.Close()

	storageLayer := storage.New(dbConn)

	serviceLayer := service.New(&service.Storage{
		PracticeBaseStorage:              storageLayer.PracticeBaseStorage,
		PracticeSettingsStorage:          storageLayer.PracticeSettingsStorage,
		PracticeItemStorage:              storageLayer.PracticeItemStorage,
		PracticeItemMediaStorage:         storageLayer.PracticeMediaStorage,
		PracticeTemplateStorage:          storageLayer.PracticeTemplateStorage,
		PracticeTemplateItemStorage:      storageLayer.PracticeTemplateItemStorage,
		PracticeTemplateItemMediaStorage: storageLayer.PracticeTemplateItemMediaStorage,
		TemplateToPracticeStorage:        storageLayer.TemplateToPracticeStorage,
		PracticeUserStorage:              storageLayer.PracticeUserStorage,
		PracticeAttemptStorage:           storageLayer.PracticeAttemptStorage,
		PracticeReviewStorage:            storageLayer.PracticeReviewStorage,
	})

	grpcServer := grpc.New(log, cfg, &grpc.PracticeGRPCServer{
		PracticeBaseService:         serviceLayer.PracticeBaseService,
		PracticeItemService:         serviceLayer.PracticeItemService,
		PracticeTemplateService:     serviceLayer.PracticeTemplateService,
		PracticeTemplateItemService: serviceLayer.PracticeTemplateItemService,
		TemplateToPracticeService:   serviceLayer.TemplateToPracticeService,
		PracticeAccessService:       serviceLayer.PracticeAccessService,
		PracticeAttemptService:      serviceLayer.PracticeAttemptService,
		PracticeReviewService:       serviceLayer.PracticeReviewService,
	})

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	workers := worker.NewPracticeWorker(serviceLayer.PracticeAttemptService, log)
	var wg sync.WaitGroup
	wg.Go(func() {
		workers.Run(ctx)
	})
	wg.Go(func() {
		<-ctx.Done()
		grpcServer.Stop()
	})

	log.Info("grpc server started", zap.String("address", cfg.GRPCServerAddress))
	if err := grpcServer.Run(); err != nil {
		log.Error("failed to start gRPC server", zap.Error(err))
	}
	stop()
	wg.Wait()
}
