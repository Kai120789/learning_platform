package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/utils"
	"time"
)

type PracticeAccessService interface {
	GrantPracticeAccess(practiceID, tutorID int64, studentIDs []int64) error
	GetPracticeStudents(practiceID, tutorID int64, params dto.GetWithPagination) ([]dto.PracticeStudent, int64, error)
	RevokePracticeAccess(practiceID, tutorID int64, studentIDs []int64) error
	UpdatePracticeUserDeadline(practiceID, tutorID, studentID int64, newDeadline *time.Time) error
	GrantAdditionalAttempts(practiceID, tutorID, studentID, additionalAttempts int64) error
}

func (p *PracticeGRPCServer) GrantPracticeAccess(
	ctx context.Context,
	in *practiceGRPC.GrantPracticeAccessRequest,
) (*practiceGRPC.GrantPracticeAccessResponse, error) {
	err := p.PracticeAccessService.GrantPracticeAccess(in.GetPracticeId(), in.GetTutorId(), in.GetStudentIds())
	if err != nil {
		p.logger.Error(
			"failed to grant practice access",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64s("studentIDs", in.GetStudentIds()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to grant practice access")
	}

	return &practiceGRPC.GrantPracticeAccessResponse{}, nil
}

func (p *PracticeGRPCServer) GetPracticeStudents(
	ctx context.Context,
	in *practiceGRPC.GetPracticeStudentsRequest,
) (*practiceGRPC.GetPracticeStudentsResponse, error) {
	params := dto.GetWithPagination{
		Search:     in.GetSearch(),
		Page:       in.GetPage(),
		Limit:      in.GetLimit(),
		StudentIDs: in.GetStudentIds(),
	}

	students, count, err := p.PracticeAccessService.GetPracticeStudents(in.GetPracticeId(), in.GetTutorId(), params)
	if err != nil {
		p.logger.Error(
			"failed to get practice students",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice students")
	}

	var resPracticeStudents []*practiceGRPC.OnePracticeStudent
	for _, oneStudent := range students {
		resPracticeStudents = append(resPracticeStudents, &practiceGRPC.OnePracticeStudent{
			Id:                      oneStudent.ID,
			StudentId:               oneStudent.StudentID,
			PracticeId:              oneStudent.PracticeID,
			AdditionalAttemptsCount: oneStudent.AdditionalAttemptsCount,
			AccessEndTime:           utils.TimeToProto(oneStudent.AccessEndTime),
			UsedAttemptsCount:       oneStudent.UsedAttemptsCount,
		})
	}

	return &practiceGRPC.GetPracticeStudentsResponse{
		Count:    count,
		Students: resPracticeStudents,
	}, nil
}

func (p *PracticeGRPCServer) RevokePracticeAccess(
	ctx context.Context,
	in *practiceGRPC.RevokePracticeAccessRequest,
) (*practiceGRPC.RevokePracticeAccessResponse, error) {
	err := p.PracticeAccessService.RevokePracticeAccess(in.GetPracticeId(), in.GetTutorId(), in.GetStudentIds())
	if err != nil {
		p.logger.Error(
			"failed to revoke practice access",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64s("studentIDs", in.GetStudentIds()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to revoke practice access")
	}

	return &practiceGRPC.RevokePracticeAccessResponse{}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeUserDeadline(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeUserDeadlineRequest,
) (*practiceGRPC.UpdatePracticeUserDeadlineResponse, error) {
	var newDeadline *time.Time
	if in.GetNewAccessEndTime() != nil {
		if err := in.GetNewAccessEndTime().CheckValid(); err != nil {
			return nil, status.Error(
				codes.InvalidArgument,
				"incorrect new access end time",
			)
		}

		deadline := in.GetNewAccessEndTime().AsTime()
		newDeadline = &deadline
	}

	err := p.PracticeAccessService.UpdatePracticeUserDeadline(
		in.GetPracticeId(),
		in.GetTutorId(),
		in.GetStudentId(),
		newDeadline,
	)
	if err != nil {
		p.logger.Error(
			"failed to update practice student deadline",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice student deadline")
	}

	return &practiceGRPC.UpdatePracticeUserDeadlineResponse{}, nil
}

func (p *PracticeGRPCServer) GrantAdditionalAttempts(
	ctx context.Context,
	in *practiceGRPC.GrantAdditionalAttemptsRequest,
) (*practiceGRPC.GrantAdditionalAttemptsResponse, error) {
	err := p.PracticeAccessService.GrantAdditionalAttempts(
		in.GetPracticeId(),
		in.GetTutorId(),
		in.GetStudentId(),
		in.GetAddedAdditionalAttempts(),
	)
	if err != nil {
		p.logger.Error(
			"failed to grant additional attempts",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to grant additional attempts")
	}

	return &practiceGRPC.GrantAdditionalAttemptsResponse{}, nil
}
