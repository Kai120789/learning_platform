package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/practice/internal/dto"
)

type TemplateToPracticeService interface {
	CreatePracticeFromTemplate(templateID, tutorID int64) (*dto.Practice, error)
	SavePracticeAsTemplate(practiceID, tutorID int64) (*dto.PracticeTemplate, error)
}

func (p *PracticeGRPCServer) CreatePracticeFromTemplate(
	ctx context.Context,
	in *practiceGRPC.CreatePracticeFromTemplateRequest,
) (*practiceGRPC.CreatePracticeFromTemplateResponse, error) {
	result, err := p.TemplateToPracticeService.CreatePracticeFromTemplate(in.GetPracticeTemplateId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to create practice from template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to create practice from template")
	}

	res, err := p.practiceDtoToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.CreatePracticeFromTemplateResponse{
		Practice: res,
	}, nil
}

func (p *PracticeGRPCServer) SavePracticeAsTemplate(
	ctx context.Context,
	in *practiceGRPC.SavePracticeAsTemplateRequest,
) (*practiceGRPC.SavePracticeAsTemplateResponse, error) {
	result, err := p.TemplateToPracticeService.SavePracticeAsTemplate(in.GetPracticeId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to save practice as template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to save practice as template")
	}

	res, err := p.practiceTemplateDtoToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.SavePracticeAsTemplateResponse{
		PracticeTemplate: res,
	}, nil
}
