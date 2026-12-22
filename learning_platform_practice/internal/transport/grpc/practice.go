package grpc

import (
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
)

type PracticeGRPCServer struct {
	practiceGRPC.UnimplementedPracticeServer
	PracticeBaseService         PracticeBaseService
	PracticeItemService         PracticeItemService
	PracticeTemplateService     PracticeTemplateService
	PracticeTemplateItemService PracticeTemplateItemService
	PracticeAccessService       PracticeAccessService
	PracticeAttemptService      PracticeAttemptService
	PracticeReviewService       PracticeReviewService
	TemplateToPracticeService   TemplateToPracticeService
	logger                      *zap.Logger
}

func NewPracticeGRPCServer(
	base PracticeBaseService,
	item PracticeItemService,
	template PracticeTemplateService,
	templateItem PracticeTemplateItemService,
	access PracticeAccessService,
	attempt PracticeAttemptService,
	review PracticeReviewService,
	templateToPractice TemplateToPracticeService,
	logger *zap.Logger,
) practiceGRPC.PracticeServer {
	return &PracticeGRPCServer{
		PracticeBaseService:         base,
		PracticeItemService:         item,
		PracticeTemplateService:     template,
		PracticeTemplateItemService: templateItem,
		PracticeAccessService:       access,
		PracticeAttemptService:      attempt,
		PracticeReviewService:       review,
		TemplateToPracticeService:   templateToPractice,
		logger:                      logger,
	}
}
