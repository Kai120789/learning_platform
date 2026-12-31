package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/timestamppb"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
	"learning-platform/practice/internal/utils"
	"time"
)

type PracticeBaseService interface {
	CreatePractice(newPractice dto.CreatePractice) (*dto.Practice, error)
	GetPracticeByID(practiceID, tutorID int64) (*dto.Practice, error)
	GetPracticesByTutorID(tutorID int64, params dto.GetWithPagination) ([]dto.Practice, int64, error)
	GetPracticesByStudentID(studentID int64, params dto.GetWithPagination) ([]dto.StudentPracticePreview, int64, error)
	UpdatePractice(updPractice dto.UpdatePractice) error
	UpdatePracticeTime(updPracticeTime dto.UpdatePracticeTime) error
	UpdatePracticeSettings(tutorID int64, newSettings dto.PracticeSettings) (*dto.PracticeSettings, error)
	DeleteOnePractice(practiceID, tutorID int64) error
	DeletePractices(practiceIDs []int64, tutorID int64) error
	DuplicatePractice(practiceID, tutorID int64) (*dto.Practice, error)
}

func (p *PracticeGRPCServer) CreatePractice(
	ctx context.Context,
	in *practiceGRPC.CreatePracticeRequest,
) (*practiceGRPC.CreatePracticeResponse, error) {
	newPractice := dto.CreatePractice{
		Title:       in.GetTitle(),
		Description: in.Description,
		SubjectID:   in.SubjectId,
		TutorID:     in.GetTutorId(),
		PracticeSettings: dto.CreatePracticeSettings{
			MaxAttempts:        in.MaxAttempts,
			AttemptDurationMin: in.AttemptDurationMin,
			ShuffleQuestions:   in.GetShuffleQuestions(),
			ShowResult:         in.GetShowResult(),
			ShowAnswers:        in.GetShowAnswers(),
		},
	}

	practice, err := p.PracticeBaseService.CreatePractice(newPractice)
	if err != nil {
		p.logger.Error(
			"failed to create practice",
			zap.String("title", in.GetTitle()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to create practice")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.CreatePracticeResponse{
		Practice: resPractice,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticeById(
	ctx context.Context,
	in *practiceGRPC.GetPracticeByIdRequest,
) (*practiceGRPC.GetPracticeByIdResponse, error) {
	practice, err := p.PracticeBaseService.GetPracticeByID(in.GetPracticeId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to get practice by id",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice by id")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.GetPracticeByIdResponse{
		Practice: resPractice,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticesByTutorId(
	ctx context.Context,
	in *practiceGRPC.GetPracticesByTutorIdRequest,
) (*practiceGRPC.GetPracticesByTutorIdResponse, error) {
	params := dto.GetWithPagination{
		Search:    in.GetSearch(),
		Page:      in.GetPage(),
		Limit:     in.GetLimit(),
		SubjectID: in.SubjectId,
	}

	practices, count, err := p.PracticeBaseService.GetPracticesByTutorID(in.GetTutorId(), params)
	if err != nil {
		p.logger.Error(
			"failed to get practices by tutor id",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practices by tutor id")
	}

	var resPractices []*practiceGRPC.OnePractice
	for _, onePractice := range practices {
		practice, err := p.practiceDtoToProto(onePractice)
		if err != nil {
			return nil, err
		}

		resPractices = append(resPractices, practice)
	}

	return &practiceGRPC.GetPracticesByTutorIdResponse{
		Count:     count,
		Practices: resPractices,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticesByStudentId(
	ctx context.Context,
	in *practiceGRPC.GetPracticesByStudentIdRequest,
) (*practiceGRPC.GetPracticesByStudentIdResponse, error) {
	params := dto.GetWithPagination{
		Search:    in.GetSearch(),
		Page:      in.GetPage(),
		Limit:     in.GetLimit(),
		SubjectID: in.SubjectId,
		Status:    in.GetStatus(),
	}

	practicePreviews, count, err := p.PracticeBaseService.GetPracticesByStudentID(in.GetStudentId(), params)
	if err != nil {
		p.logger.Error(
			"failed to get practice previews",
			zap.Int64("studentID", in.GetStudentId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice previews")
	}

	var resPracticePreviews []*practiceGRPC.StudentPracticePreview
	for _, onePracticePreview := range practicePreviews {
		var startTime, accessEndTime *timestamppb.Timestamp

		if onePracticePreview.StartTime != nil {
			startTime = timestamppb.New(*onePracticePreview.StartTime)
		}

		if onePracticePreview.AccessEndTime != nil {
			accessEndTime = timestamppb.New(*onePracticePreview.AccessEndTime)
		}

		var lastAttemptStatus *practiceGRPC.PracticeAttemptStatus
		if onePracticePreview.LastAttemptStatus != nil {
			las := enumToProtoPracticeAttemptStatus(*onePracticePreview.LastAttemptStatus)
			lastAttemptStatus = &las
		}

		resPracticePreviews = append(resPracticePreviews, &practiceGRPC.StudentPracticePreview{
			PracticeId:         onePracticePreview.ID,
			Title:              onePracticePreview.Title,
			Description:        onePracticePreview.Description,
			SubjectId:          onePracticePreview.SubjectID,
			TutorId:            onePracticePreview.TutorID,
			MaxAttempts:        onePracticePreview.MaxAttempts,
			AdditionalAttempts: onePracticePreview.AdditionalAttempts,
			UsedAttempts:       onePracticePreview.UsedAttempts,
			StartTime:          startTime,
			AccessEndTime:      accessEndTime,
			LastAttemptStatus:  lastAttemptStatus,
			LastAttemptId:      onePracticePreview.LastAttemptID,
			Score:              onePracticePreview.Score,
			AttemptDurationMin: onePracticePreview.AttemptDurationMin,
			ItemsCount:         onePracticePreview.ItemsCount,
		})
	}

	return &practiceGRPC.GetPracticesByStudentIdResponse{
		Count:     count,
		Practices: resPracticePreviews,
	}, nil
}

func (p *PracticeGRPCServer) UpdatePractice(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeRequest,
) (*practiceGRPC.UpdatePracticeResponse, error) {
	updPractice := dto.UpdatePractice{
		Title:            in.Title,
		Description:      in.Description,
		SubjectID:        in.SubjectId,
		ClearSubject:     in.GetClearSubject(),
		ClearDescription: in.GetClearDescription(),
		TutorID:          in.GetTutorId(),
		PracticeID:       in.GetPracticeId(),
	}

	err := p.PracticeBaseService.UpdatePractice(updPractice)
	if err != nil {
		p.logger.Error(
			"failed to update practice",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice")
	}

	return &practiceGRPC.UpdatePracticeResponse{}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeTime(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeTimeRequest,
) (*practiceGRPC.UpdatePracticeTimeResponse, error) {
	if err := in.GetStartTime().CheckValid(); err != nil {
		return nil, status.Error(codes.InvalidArgument, "invalid start time")
	}

	startTime := in.GetStartTime().AsTime()

	var endTime *time.Time

	if in.GetEndTime() != nil {
		if err := in.GetEndTime().CheckValid(); err != nil {
			return nil, status.Error(codes.InvalidArgument, "invalid end time")
		}

		et := in.GetEndTime().AsTime()
		endTime = &et
	}

	if endTime != nil && !endTime.After(startTime) {
		p.logger.Error(
			"end time cant be earlier than start time",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Time("startTime", startTime),
			zap.Timep("endTime", endTime),
		)
		return nil, status.Error(codes.InvalidArgument, "end time cant be earlier than start time")
	}

	updPracticeTime := dto.UpdatePracticeTime{
		PracticeID: in.GetPracticeId(),
		TutorID:    in.GetTutorId(),
		StartTime:  startTime,
		EndTime:    endTime,
	}

	err := p.PracticeBaseService.UpdatePracticeTime(updPracticeTime)
	if err != nil {
		p.logger.Error(
			"failed to update practice time",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice time")
	}

	return &practiceGRPC.UpdatePracticeTimeResponse{}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeSettings(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeSettingsRequest,
) (*practiceGRPC.UpdatePracticeSettingsResponse, error) {
	if in.GetNewPracticeSettings() == nil {
		return nil, status.Error(codes.InvalidArgument, "practice settings are required")
	}

	updPracticeSettings := dto.PracticeSettings{
		PracticeID:         in.GetNewPracticeSettings().GetPracticeId(),
		MaxAttempts:        in.GetNewPracticeSettings().MaxAttempts,
		AttemptDurationMin: in.GetNewPracticeSettings().AttemptDurationMin,
		ShuffleQuestions:   in.GetNewPracticeSettings().GetShuffleQuestions(),
		ShowResult:         in.GetNewPracticeSettings().GetShowResult(),
		ShowAnswers:        in.GetNewPracticeSettings().GetShowAnswers(),
	}

	settings, err := p.PracticeBaseService.UpdatePracticeSettings(in.GetTutorId(), updPracticeSettings)
	if err != nil {
		p.logger.Error(
			"failed to update practice settings",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetNewPracticeSettings().GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice settings")
	}

	return &practiceGRPC.UpdatePracticeSettingsResponse{
		PracticeSettings: &practiceGRPC.PracticeSettings{
			PracticeId:         settings.PracticeID,
			MaxAttempts:        settings.MaxAttempts,
			AttemptDurationMin: settings.AttemptDurationMin,
			ShuffleQuestions:   settings.ShuffleQuestions,
			ShowResult:         settings.ShowResult,
			ShowAnswers:        settings.ShowAnswers,
		},
	}, nil
}

func (p *PracticeGRPCServer) DeleteOnePractice(
	ctx context.Context,
	in *practiceGRPC.DeleteOnePracticeRequest,
) (*practiceGRPC.DeleteOnePracticeResponse, error) {
	err := p.PracticeBaseService.DeleteOnePractice(in.GetPracticeId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to delete one practice",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete one practice")
	}

	return &practiceGRPC.DeleteOnePracticeResponse{}, nil
}

func (p *PracticeGRPCServer) DeletePractices(
	ctx context.Context,
	in *practiceGRPC.DeletePracticesRequest,
) (*practiceGRPC.DeletePracticesResponse, error) {
	err := p.PracticeBaseService.DeletePractices(in.GetPracticeIds(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to delete practices",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64s("practiceIDs", in.GetPracticeIds()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete practices")
	}

	return &practiceGRPC.DeletePracticesResponse{}, nil
}

func (p *PracticeGRPCServer) DuplicatePractice(
	ctx context.Context,
	in *practiceGRPC.DuplicatePracticeRequest,
) (*practiceGRPC.DuplicatePracticeResponse, error) {
	practice, err := p.PracticeBaseService.DuplicatePractice(in.GetPracticeId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to duplicate practice",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to duplicate practice")
	}

	resPractice, err := p.practiceDtoToProto(*practice)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.DuplicatePracticeResponse{
		Practice: resPractice,
	}, nil
}

func (p *PracticeGRPCServer) practiceDtoToProto(practice dto.Practice) (*practiceGRPC.OnePractice, error) {
	var resPracticeItems []*practiceGRPC.OnePracticeItem
	for _, onePracticeItem := range practice.PracticeItems {
		item, err := p.practiceItemWithMediaToProto(onePracticeItem)
		if err != nil {
			return nil, err
		}

		resPracticeItems = append(resPracticeItems, item)
	}

	return &practiceGRPC.OnePractice{
		Id:                 practice.ID,
		Title:              practice.Title,
		Description:        practice.Description,
		SubjectId:          practice.SubjectID,
		HasAttempts:        practice.HasAttempts,
		TutorId:            practice.TutorID,
		PracticeTemplateId: practice.PracticeTemplateID,
		StartTime:          utils.TimeToProto(practice.StartTime),
		EndTime:            utils.TimeToProto(practice.EndTime),
		PracticeItems:      resPracticeItems,
		PracticeSettings: &practiceGRPC.PracticeSettings{
			PracticeId:         practice.ID,
			MaxAttempts:        practice.PracticeSettings.MaxAttempts,
			AttemptDurationMin: practice.PracticeSettings.AttemptDurationMin,
			ShuffleQuestions:   practice.PracticeSettings.ShuffleQuestions,
			ShowResult:         practice.PracticeSettings.ShowResult,
			ShowAnswers:        practice.PracticeSettings.ShowAnswers,
		},
	}, nil
}

func enumToProtoPracticeAttemptStatus(status enum.PracticeAttemptStatus) practiceGRPC.PracticeAttemptStatus {
	switch status {
	case enum.InProgress:
		return practiceGRPC.PracticeAttemptStatus_IN_PROGRESS
	case enum.Grading, enum.Submitted:
		return practiceGRPC.PracticeAttemptStatus_SUBMITTED
	case enum.Checked:
		return practiceGRPC.PracticeAttemptStatus_CHECKED
	case enum.Returned:
		return practiceGRPC.PracticeAttemptStatus_RETURNED
	default:
		return practiceGRPC.PracticeAttemptStatus_PRACTICE_ATTEMPT_STATUS_UNSPECIFIED
	}
}
