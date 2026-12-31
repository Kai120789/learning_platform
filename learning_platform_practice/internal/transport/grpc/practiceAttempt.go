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

type PracticeAttemptService interface {
	StartPracticeAttempt(practiceID, studentID int64) (*dto.Practice, *dto.PracticeAttempt, error)
	GetCurrentPracticeAttempt(practiceID, studentID int64) (*dto.Practice, *dto.PracticeAttempt, error)
	SavePracticeAnswers(practiceID, studentID, practiceAttemptID, revision int64, answers []dto.PracticeAnswerData) (int64, error)
	SubmitPracticeAttempt(practiceID, studentID, practiceAttemptID, revision int64) (*dto.PracticeAttempt, error)
	GetMyPracticeAttempts(practiceID, studentID int64) ([]dto.PracticeAttempt, error)
	GetPracticeAttemptResultByID(practiceID, studentID, practiceAttemptID int64) (*dto.Practice, *dto.PracticeAttempt, error)
	GetPendingPracticeAttempts(tutorID int64, params dto.GetWithPagination) ([]dto.PendingPracticeAttempt, int64, error)
	GetPracticeAttempts(practiceID, tutorID int64, params dto.GetWithPagination) ([]dto.PracticeAttempt, int64, error)
	GetPracticeAttemptByID(practiceID, tutorID, practiceAttemptID int64) (*dto.PracticeAttempt, error)
}

func (p *PracticeGRPCServer) StartPracticeAttempt(
	ctx context.Context,
	in *practiceGRPC.StartPracticeAttemptRequest,
) (*practiceGRPC.StartPracticeAttemptResponse, error) {
	practice, practiceAttempt, err := p.PracticeAttemptService.StartPracticeAttempt(
		in.GetPracticeId(),
		in.GetStudentId(),
	)
	if err != nil {
		p.logger.Error("failed to start practice attempt",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to start practice attempt")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	resAttempt, err := p.practiceAttemptDtoToProto(*practiceAttempt)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.StartPracticeAttemptResponse{
		Practice: resPractice,
		Attempt:  resAttempt,
	}, nil
}

func (p *PracticeGRPCServer) GetCurrentPracticeAttempt(
	ctx context.Context,
	in *practiceGRPC.GetCurrentPracticeAttemptRequest,
) (*practiceGRPC.GetCurrentPracticeAttemptResponse, error) {
	practice, practiceAttempt, err := p.PracticeAttemptService.GetCurrentPracticeAttempt(
		in.GetPracticeId(),
		in.GetStudentId(),
	)

	if err != nil {
		p.logger.Error("failed to get current practice attempt",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get current practice attempt")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	resAttempt, err := p.practiceAttemptDtoToProto(*practiceAttempt)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.GetCurrentPracticeAttemptResponse{
		Practice: resPractice,
		Attempt:  resAttempt,
	}, nil
}

func (p *PracticeGRPCServer) SavePracticeAnswers(
	ctx context.Context,
	in *practiceGRPC.SavePracticeAnswersRequest,
) (*practiceGRPC.SavePracticeAnswersResponse, error) {
	answers := make([]dto.PracticeAnswerData, 0, len(in.GetAnswers()))
	for _, oneAnswer := range in.GetAnswers() {
		answer, err := utils.StructToRawMessage(oneAnswer.GetAnswer())
		if err != nil {
			return nil, status.Error(codes.InvalidArgument, "invalid practice answer")
		}
		if oneAnswer.GetAnswer() == nil {
			answer = []byte("{}")
		}

		answers = append(answers, dto.PracticeAnswerData{
			PracticeItemID: oneAnswer.GetPracticeItemId(),
			Answer:         answer,
			MediaObjectIDs: oneAnswer.GetMediaObjectIds(),
		})
	}

	revision, err := p.PracticeAttemptService.SavePracticeAnswers(
		in.GetPracticeId(),
		in.GetStudentId(),
		in.GetPracticeAttemptId(),
		in.GetRevision(),
		answers,
	)
	if err != nil {
		p.logger.Error("failed to save practice answers",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to save practice answers")
	}

	return &practiceGRPC.SavePracticeAnswersResponse{Revision: revision}, nil
}

func (p *PracticeGRPCServer) SubmitPracticeAttempt(
	ctx context.Context,
	in *practiceGRPC.SubmitPracticeAttemptRequest,
) (*practiceGRPC.SubmitPracticeAttemptResponse, error) {
	practiceAttempt, err := p.PracticeAttemptService.SubmitPracticeAttempt(
		in.GetPracticeId(),
		in.GetStudentId(),
		in.GetPracticeAttemptId(),
		in.GetRevision(),
	)
	if err != nil {
		p.logger.Error("failed to submit practice attempt",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to submit practice attempt")
	}

	resAttempt, err := p.practiceAttemptDtoToProto(*practiceAttempt)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.SubmitPracticeAttemptResponse{
		Attempt: resAttempt,
	}, nil
}

func (p *PracticeGRPCServer) GetMyPracticeAttempts(
	ctx context.Context,
	in *practiceGRPC.GetMyPracticeAttemptsRequest,
) (*practiceGRPC.GetMyPracticeAttemptsResponse, error) {
	practiceAttempts, err := p.PracticeAttemptService.GetMyPracticeAttempts(
		in.GetPracticeId(),
		in.GetStudentId(),
	)

	if err != nil {
		p.logger.Error("failed to get student practice attempts",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get student practice attempts")
	}

	var resPracticeAttempts []*practiceGRPC.OnePracticeAttempt
	for _, oneAttempt := range practiceAttempts {
		oneResAttempt, err := p.practiceAttemptDtoToProto(oneAttempt)
		if err != nil {
			return nil, err
		}

		resPracticeAttempts = append(resPracticeAttempts, oneResAttempt)
	}

	return &practiceGRPC.GetMyPracticeAttemptsResponse{
		Attempts: resPracticeAttempts,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticeAttemptResultById(
	ctx context.Context,
	in *practiceGRPC.GetPracticeAttemptResultByIdRequest,
) (*practiceGRPC.GetPracticeAttemptResultByIdResponse, error) {
	practice, practiceAttempt, err := p.PracticeAttemptService.GetPracticeAttemptResultByID(
		in.GetPracticeId(),
		in.GetStudentId(),
		in.GetPracticeAttemptId(),
	)
	if err != nil {
		p.logger.Error("failed to get practice attempt result by id",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("studentID", in.GetStudentId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice attempt result by id")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	resAttempt, err := p.practiceAttemptDtoToProto(*practiceAttempt)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.GetPracticeAttemptResultByIdResponse{
		Practice: resPractice,
		Attempt:  resAttempt,
	}, nil
}

func (p *PracticeGRPCServer) GetPendingPracticeAttempts(
	ctx context.Context,
	in *practiceGRPC.GetPendingPracticeAttemptsRequest,
) (*practiceGRPC.GetPendingPracticeAttemptsResponse, error) {
	params := dto.GetWithPagination{
		Search:          in.GetSearch(),
		Page:            in.GetPage(),
		Limit:           in.GetLimit(),
		StudentIDs:      in.GetStudentIds(),
		GroupStudentIDs: in.GetGroupStudentIds(),
	}

	practiceAttempts, count, err := p.PracticeAttemptService.GetPendingPracticeAttempts(in.GetTutorId(), params)
	if err != nil {
		p.logger.Error("failed to get pending practice attempts",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get pending practice attempts")
	}

	var resPracticeAttempts []*practiceGRPC.PendingPracticeAttempt
	for _, oneAttempt := range practiceAttempts {
		resPracticeAttempts = append(resPracticeAttempts, &practiceGRPC.PendingPracticeAttempt{
			PracticeAttemptId: oneAttempt.PracticeAttemptID,
			PracticeId:        oneAttempt.PracticeID,
			PracticeTitle:     oneAttempt.PracticeTitle,
			SubjectId:         oneAttempt.SubjectID,
			StudentId:         oneAttempt.StudentID,
			AttemptNumber:     oneAttempt.AttemptNumber,
			SubmittedAt:       utils.TimeToProto(oneAttempt.SubmittedAt),
		})
	}

	return &practiceGRPC.GetPendingPracticeAttemptsResponse{
		Count:    count,
		Attempts: resPracticeAttempts,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticeAttempts(
	ctx context.Context,
	in *practiceGRPC.GetPracticeAttemptsRequest,
) (*practiceGRPC.GetPracticeAttemptsResponse, error) {
	var attemptStatus string
	if in.GetStatus() != practiceGRPC.PracticeAttemptStatus_PRACTICE_ATTEMPT_STATUS_UNSPECIFIED {
		attemptStatus = in.GetStatus().String()
	}

	params := dto.GetWithPagination{
		Search:     in.GetSearch(),
		Page:       in.GetPage(),
		Limit:      in.GetLimit(),
		StudentIDs: in.GetStudentIds(),
		Status:     attemptStatus,
	}

	practiceAttempts, count, err := p.PracticeAttemptService.GetPracticeAttempts(in.GetPracticeId(), in.GetTutorId(), params)
	if err != nil {
		p.logger.Error("failed to get practice attempts",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice attempts")
	}

	var resPracticeAttempts []*practiceGRPC.OnePracticeAttempt
	for _, oneAttempt := range practiceAttempts {
		oneResAttempt, err := p.practiceAttemptDtoToProto(oneAttempt)
		if err != nil {
			return nil, err
		}

		resPracticeAttempts = append(resPracticeAttempts, oneResAttempt)
	}

	return &practiceGRPC.GetPracticeAttemptsResponse{
		Count:    count,
		Attempts: resPracticeAttempts,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticeAttemptById(
	ctx context.Context,
	in *practiceGRPC.GetPracticeAttemptByIdRequest,
) (*practiceGRPC.GetPracticeAttemptByIdResponse, error) {
	practiceAttempt, err := p.PracticeAttemptService.GetPracticeAttemptByID(
		in.GetPracticeId(),
		in.GetTutorId(),
		in.GetPracticeAttemptId(),
	)
	if err != nil {
		p.logger.Error("failed to get practice attempt by id",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceAttemptID", in.GetPracticeAttemptId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice attempt by id")
	}

	resAttempt, err := p.practiceAttemptDtoToProto(*practiceAttempt)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.GetPracticeAttemptByIdResponse{
		Attempt: resAttempt,
	}, nil
}

func (p *PracticeGRPCServer) practiceAttemptDtoToProto(
	practiceAttempt dto.PracticeAttempt,
) (*practiceGRPC.OnePracticeAttempt, error) {
	var resPracticeAttemptAnswers []*practiceGRPC.OnePracticeAnswer
	for _, onePracticeAnswer := range practiceAttempt.PracticeAttemptAnswers {
		answer, err := p.practiceAttemptAnswerWithMediaToProto(onePracticeAnswer)
		if err != nil {
			return nil, err
		}

		resPracticeAttemptAnswers = append(resPracticeAttemptAnswers, answer)
	}

	return &practiceGRPC.OnePracticeAttempt{
		Id:             practiceAttempt.ID,
		PracticeUserId: practiceAttempt.PracticeUserID,
		Status:         enumToProtoPracticeAttemptStatus(practiceAttempt.Status),
		Score:          practiceAttempt.Score,
		QuestionsOrder: practiceAttempt.QuestionsOrder,
		SubmittedAt:    utils.TimeToProto(practiceAttempt.SubmittedAt),
		StartedAt:      utils.TimeToProto(practiceAttempt.StartedAt),
		ExpiresAt:      utils.TimeToProto(practiceAttempt.ExpiresAt),
		CheckedAt:      utils.TimeToProto(practiceAttempt.CheckedAt),
		Revision:       practiceAttempt.Revision,
		Answers:        resPracticeAttemptAnswers,
		Comment:        practiceAttempt.Comment,
		AttemptNumber:  practiceAttempt.AttemptNumber,
		StudentId:      practiceAttempt.StudentID,
	}, nil
}

func (p *PracticeGRPCServer) practiceAttemptAnswerWithMediaToProto(
	practiceAttemptAnswer dto.PracticeAttemptAnswer,
) (*practiceGRPC.OnePracticeAnswer, error) {
	var resPracticeAttemptAnswerMedias []*practiceGRPC.OnePracticeAttemptAnswerMedia
	for _, onePracticeAttemptAnswerMedia := range practiceAttemptAnswer.PracticeAttemptAnswerMedias {
		annotations, err := utils.RawMessageToStruct(onePracticeAttemptAnswerMedia.Annotations)
		if err != nil {
			p.logger.Error("incorrect practice media annotations", zap.Error(err))
			return nil, status.Error(codes.Internal, "incorrect practice media annotations")
		}
		resPracticeAttemptAnswerMedias = append(resPracticeAttemptAnswerMedias, &practiceGRPC.OnePracticeAttemptAnswerMedia{
			Id:                      onePracticeAttemptAnswerMedia.ID,
			PracticeAttemptAnswerId: onePracticeAttemptAnswerMedia.PracticeAttemptAnswerID,
			MediaObjectId:           onePracticeAttemptAnswerMedia.MediaObjectID,
			Annotations:             annotations,
		})
	}

	answer, err := utils.RawMessageToStruct(practiceAttemptAnswer.Answer)
	if err != nil {
		p.logger.Error(
			"incorrect practice item answer",
			zap.Int64("practiceItemID", practiceAttemptAnswer.PracticeItemID),
			zap.Int64("practiceAttemptID", practiceAttemptAnswer.PracticeAttemptID),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "incorrect practice item content")
	}

	return &practiceGRPC.OnePracticeAnswer{
		Id:                          practiceAttemptAnswer.ID,
		PracticeItemId:              practiceAttemptAnswer.PracticeItemID,
		PracticeAttemptId:           practiceAttemptAnswer.PracticeAttemptID,
		Answer:                      answer,
		Score:                       practiceAttemptAnswer.Score,
		ReviewComment:               practiceAttemptAnswer.ReviewComment,
		PracticeAttemptAnswerMedias: resPracticeAttemptAnswerMedias,
	}, nil
}
