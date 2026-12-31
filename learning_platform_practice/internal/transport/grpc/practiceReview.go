package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/utils"
)

type PracticeReviewService interface {
	ReviewPracticeAnswers(tutorID, practiceID, practiceAttemptID int64, newPracticeReviews []dto.NewPracticeReview) error
	CompletePracticeReview(tutorID, practiceID, practiceAttemptID int64, comment *string) error
	ReturnPracticeAttempt(tutorID, practiceID, practiceAttemptID int64, comment *string) error
	UpdatePracticeReview(tutorID, practiceID, practiceAttemptID int64, newPracticeReviews []dto.NewPracticeReview, comment *string) error
}

func (p *PracticeGRPCServer) ReviewPracticeAnswers(
	ctx context.Context,
	in *practiceGRPC.ReviewPracticeAnswersRequest,
) (*practiceGRPC.ReviewPracticeAnswersResponse, error) {
	newPracticeReviews, err := p.protoToPracticeReviews(in.GetAnswerReviews())
	if err != nil {
		return nil, err
	}

	err = p.PracticeReviewService.ReviewPracticeAnswers(
		in.GetTutorId(),
		in.GetPracticeId(),
		in.GetPracticeAttemptId(),
		newPracticeReviews,
	)
	if err != nil {
		p.logger.Error(
			"failed to review practice answers",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to review practice answers")
	}

	return &practiceGRPC.ReviewPracticeAnswersResponse{}, nil
}

func (p *PracticeGRPCServer) CompletePracticeReview(
	ctx context.Context,
	in *practiceGRPC.CompletePracticeReviewRequest,
) (*practiceGRPC.CompletePracticeReviewResponse, error) {
	err := p.PracticeReviewService.CompletePracticeReview(
		in.GetTutorId(),
		in.GetPracticeId(),
		in.GetPracticeAttemptId(),
		in.Comment,
	)
	if err != nil {
		p.logger.Error(
			"failed to complete practice review",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to complete practice review")
	}

	return &practiceGRPC.CompletePracticeReviewResponse{}, nil
}

func (p *PracticeGRPCServer) ReturnPracticeAttempt(
	ctx context.Context,
	in *practiceGRPC.ReturnPracticeAttemptRequest,
) (*practiceGRPC.ReturnPracticeAttemptResponse, error) {
	err := p.PracticeReviewService.ReturnPracticeAttempt(
		in.GetTutorId(),
		in.GetPracticeId(),
		in.GetPracticeAttemptId(),
		in.Comment,
	)
	if err != nil {
		p.logger.Error(
			"failed to return practice attempt",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to return practice attempt")
	}

	return &practiceGRPC.ReturnPracticeAttemptResponse{}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeReview(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeReviewRequest,
) (*practiceGRPC.UpdatePracticeReviewResponse, error) {
	newPracticeReviews, err := p.protoToPracticeReviews(in.GetAnswerReviews())
	if err != nil {
		return nil, err
	}

	err = p.PracticeReviewService.UpdatePracticeReview(
		in.GetTutorId(),
		in.GetPracticeId(),
		in.GetPracticeAttemptId(),
		newPracticeReviews,
		in.Comment,
	)
	if err != nil {
		p.logger.Error(
			"failed to update practice review",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice review")
	}

	return &practiceGRPC.UpdatePracticeReviewResponse{}, nil
}

func (p *PracticeGRPCServer) protoToPracticeReviews(
	reviews []*practiceGRPC.OnePracticeReview,
) ([]dto.NewPracticeReview, error) {
	var newPracticeReviews []dto.NewPracticeReview
	for _, oneReview := range reviews {
		var mediaReviews []dto.PracticeMediaReview
		for _, oneMedia := range oneReview.GetMediaReviews() {
			media := dto.PracticeMediaReview{
				PracticeAttemptAnswerMediaID: oneMedia.GetPracticeAttemptAnswerMediaId(),
			}
			if oneMedia.GetAnnotations() != nil {
				annotations, err := utils.StructToRawMessage(oneMedia.GetAnnotations())
				if err != nil {
					p.logger.Error("incorrect practice media annotations", zap.Error(err))
					return nil, status.Error(codes.InvalidArgument, "incorrect practice media annotations")
				}
				media.Annotations = annotations
			}
			mediaReviews = append(mediaReviews, media)
		}
		newPracticeReviews = append(newPracticeReviews, dto.NewPracticeReview{
			PracticeItemId: oneReview.GetPracticeItemId(),
			Score:          oneReview.GetScore(),
			ReviewComment:  oneReview.GetReviewComment(),
			MediaReviews:   mediaReviews,
		})
	}

	return newPracticeReviews, nil
}
