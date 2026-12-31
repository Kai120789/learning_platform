package grpc

import (
	"fmt"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"github.com/grpc-ecosystem/go-grpc-middleware/v2/interceptors/recovery"
	"go.uber.org/zap"
	goGRPC "google.golang.org/grpc"
	"google.golang.org/grpc/reflection"
	"learning-platform/practice/internal/config"
	"net"
)

type GRPCServer struct {
	server *goGRPC.Server
	logger *zap.Logger
	config *config.Config
}

func New(
	logger *zap.Logger,
	config *config.Config,
	practice *PracticeGRPCServer,
) *GRPCServer {
	gRPCServer := goGRPC.NewServer(goGRPC.ChainUnaryInterceptor(
		recovery.UnaryServerInterceptor(),
	))

	practiceGRPC.RegisterPracticeServer(
		gRPCServer,
		NewPracticeGRPCServer(
			practice.PracticeBaseService,
			practice.PracticeItemService,
			practice.PracticeTemplateService,
			practice.PracticeTemplateItemService,
			practice.PracticeAccessService,
			practice.PracticeAttemptService,
			practice.PracticeReviewService,
			practice.TemplateToPracticeService,
			logger,
		),
	)

	reflection.Register(gRPCServer)

	return &GRPCServer{
		server: gRPCServer,
		logger: logger,
		config: config,
	}
}

func (g *GRPCServer) Run() error {
	const op = "grpcapp.Run"

	listener, err := net.Listen("tcp", g.config.GRPCServerAddress)
	if err != nil {
		return fmt.Errorf("%s: %w", op, err)
	}

	if err := g.server.Serve(listener); err != nil {
		return fmt.Errorf("%s: %w", op, err)
	}

	return nil
}

func (g *GRPCServer) Stop() {
	g.server.GracefulStop()
}
