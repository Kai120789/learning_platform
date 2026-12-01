package grpc

import (
	"context"
	tutorGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/tutor"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/tutors/internal/dto"
)

type TutorBoardLimitService interface {
	SetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error)
	GetTutorBoardLimit(tutorID int64) (*dto.TutorBoardLimit, error)
	UpdateTutorBoardLimit(tutorBoardLimit dto.TutorBoardLimit) (*dto.TutorBoardLimit, error)
}

func (t *TutorGRPCServer) SetTutorBoardLimit(
	ctx context.Context,
	in *tutorGRPC.SetTutorBoardLimitRequest,
) (*tutorGRPC.SetTutorBoardLimitResponse, error) {
	tutorBoardLimit, err := t.TutorBoardLimitService.SetTutorBoardLimit(in.GetTutorId())
	if err != nil {
		t.logger.Error(
			"failed to set tutor board limit",
			zap.Int64("tutorID", in.GetTutorId()),
		)
		return nil, status.Error(codes.Internal, "failed to set tutor board limit")
	}

	return &tutorGRPC.SetTutorBoardLimitResponse{
		TutorId:    tutorBoardLimit.TutorID,
		BoardLimit: tutorBoardLimit.BoardLimit,
	}, nil
}

func (t *TutorGRPCServer) GetTutorBoardLimit(
	ctx context.Context,
	in *tutorGRPC.GetTutorBoardLimitRequest,
) (*tutorGRPC.GetTutorBoardLimitResponse, error) {
	tutorBoardLimit, err := t.TutorBoardLimitService.GetTutorBoardLimit(in.GetTutorId())
	if err != nil {
		t.logger.Error(
			"failed to get tutor board limit",
			zap.Int64("tutorID", in.GetTutorId()),
		)
		return nil, status.Error(codes.Internal, "failed to get tutor board limit")
	}

	return &tutorGRPC.GetTutorBoardLimitResponse{
		TutorId:    tutorBoardLimit.TutorID,
		BoardLimit: tutorBoardLimit.BoardLimit,
	}, nil
}

func (t *TutorGRPCServer) UpdateTutorBoardLimit(
	ctx context.Context,
	in *tutorGRPC.UpdateTutorBoardLimitRequest,
) (*tutorGRPC.UpdateTutorBoardLimitResponse, error) {
	tutorBoardLimit, err := t.TutorBoardLimitService.UpdateTutorBoardLimit(
		dto.TutorBoardLimit{
			TutorID:    in.GetTutorId(),
			BoardLimit: in.GetNewBoardLimit(),
		},
	)
	if err != nil {
		t.logger.Error(
			"failed to update tutor board limit",
			zap.Int64("tutorID", in.GetTutorId()),
		)
		return nil, status.Error(codes.Internal, "failed to update tutor board limit")
	}

	return &tutorGRPC.UpdateTutorBoardLimitResponse{
		TutorId:    tutorBoardLimit.TutorID,
		BoardLimit: tutorBoardLimit.BoardLimit,
	}, nil
}
