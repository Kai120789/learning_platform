package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
	"learning-platform/practice/internal/utils"
)

type PracticeItemService interface {
	CreatePracticeItem(newPracticeItem dto.CreatePracticeItem) (*dto.PracticeItem, error)
	UpdatePracticeItem(updPracticeItem dto.UpdatePracticeItem) (*dto.PracticeItem, error)
	DeletePracticeItem(tutorID, practiceID, practiceItemID int64) error
	ReorderPracticeItems(practiceID int64, tutorID int64, practiceItemIDs []int64) error
	DuplicatePracticeItem(practiceID int64, tutorID int64, practiceItemID int64) (*dto.PracticeItem, error)
}

func (p *PracticeGRPCServer) CreatePracticeItem(
	ctx context.Context,
	in *practiceGRPC.CreatePracticeItemRequest,
) (*practiceGRPC.CreatePracticeItemResponse, error) {
	if in.GetContent() == nil {
		return nil, status.Error(
			codes.InvalidArgument,
			"practice item content is required",
		)
	}

	content, err := utils.StructToRawMessage(in.GetContent())
	if err != nil {
		p.logger.Error(
			"invalid practice item content",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.InvalidArgument, "invalid practice item content")
	}

	newPracticeItem := dto.CreatePracticeItem{
		TutorID:        in.GetTutorId(),
		PracticeID:     in.GetPracticeId(),
		Type:           protoToEnumPracticeItemType(in.GetType()),
		GradingType:    protoToEnumGradingType(in.GetGradingType()),
		MaxScore:       in.MaxScore,
		Content:        content,
		MediaObjectIDs: in.GetMediaObjectIds(),
	}

	practiceItem, err := p.PracticeItemService.CreatePracticeItem(newPracticeItem)
	if err != nil {
		p.logger.Error(
			"failed to create practice item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to create practice item")
	}

	resPracticeItem, err := p.practiceItemWithMediaToProto(*practiceItem)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.CreatePracticeItemResponse{
		PracticeItem: resPracticeItem,
	}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeItem(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeItemRequest,
) (*practiceGRPC.UpdatePracticeItemResponse, error) {
	if in.GetContent() == nil {
		return nil, status.Error(
			codes.InvalidArgument,
			"practice item content is required",
		)
	}

	content, err := utils.StructToRawMessage(in.GetContent())
	if err != nil {
		p.logger.Error(
			"invalid practice item content",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.InvalidArgument, "invalid practice item content")
	}

	updPracticeItem := dto.UpdatePracticeItem{
		TutorID:        in.GetTutorId(),
		PracticeID:     in.GetPracticeId(),
		PracticeItemID: in.GetPracticeItemId(),
		Type:           protoToEnumPracticeItemType(in.GetType()),
		GradingType:    protoToEnumGradingType(in.GetGradingType()),
		MaxScore:       in.MaxScore,
		Content:        content,
		MediaObjectIDs: in.GetMediaObjectIds(),
	}

	practiceItem, err := p.PracticeItemService.UpdatePracticeItem(updPracticeItem)
	if err != nil {
		p.logger.Error(
			"failed to update practice item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice item")
	}

	resPracticeItem, err := p.practiceItemWithMediaToProto(*practiceItem)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.UpdatePracticeItemResponse{
		PracticeItem: resPracticeItem,
	}, nil
}

func (p *PracticeGRPCServer) DeletePracticeItem(
	ctx context.Context,
	in *practiceGRPC.DeletePracticeItemRequest,
) (*practiceGRPC.DeletePracticeItemResponse, error) {
	err := p.PracticeItemService.DeletePracticeItem(in.GetTutorId(), in.GetPracticeId(), in.GetPracticeItemId())
	if err != nil {
		p.logger.Error(
			"failed to delete practice item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("practiceItemID", in.GetPracticeItemId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete practice item")
	}

	return &practiceGRPC.DeletePracticeItemResponse{}, nil
}

func (p *PracticeGRPCServer) ReorderPracticeItems(
	ctx context.Context,
	in *practiceGRPC.ReorderPracticeItemsRequest,
) (*practiceGRPC.ReorderPracticeItemsResponse, error) {
	err := p.PracticeItemService.ReorderPracticeItems(in.GetPracticeId(), in.GetTutorId(), in.GetPracticeItemIds())
	if err != nil {
		p.logger.Error(
			"failed to reorder practice items",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to reorder practice items")
	}

	return &practiceGRPC.ReorderPracticeItemsResponse{}, nil
}

func (p *PracticeGRPCServer) DuplicatePracticeItem(
	ctx context.Context,
	in *practiceGRPC.DuplicatePracticeItemRequest,
) (*practiceGRPC.DuplicatePracticeItemResponse, error) {
	practiceItem, err := p.PracticeItemService.DuplicatePracticeItem(
		in.GetPracticeId(),
		in.GetTutorId(),
		in.GetPracticeItemId(),
	)
	if err != nil {
		p.logger.Error(
			"failed to duplicate practice item",
			zap.Int64("practiceID", in.GetPracticeId()),
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceItemID", in.GetPracticeItemId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to duplicate practice item")
	}

	resPracticeItem, err := p.practiceItemWithMediaToProto(*practiceItem)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.DuplicatePracticeItemResponse{
		PracticeItem: resPracticeItem,
	}, nil
}

func (p *PracticeGRPCServer) practiceItemWithMediaToProto(
	practiceItem dto.PracticeItem,
) (*practiceGRPC.OnePracticeItem, error) {
	var resPracticeItemMedias []*practiceGRPC.OnePracticeItemMedia
	for _, onePracticeItemMedia := range practiceItem.PracticeItemMedias {
		resPracticeItemMedias = append(resPracticeItemMedias, &practiceGRPC.OnePracticeItemMedia{
			Id:             onePracticeItemMedia.ID,
			PracticeItemId: onePracticeItemMedia.PracticeItemID,
			MediaObjectId:  onePracticeItemMedia.MediaObjectID,
		})
	}

	content, err := utils.RawMessageToStruct(practiceItem.Content)
	if err != nil {
		p.logger.Error(
			"incorrect practice item content",
			zap.Int64("practiceID", practiceItem.PracticeID),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "incorrect practice item content")
	}

	return &practiceGRPC.OnePracticeItem{
		Id:                 practiceItem.ID,
		PracticeId:         practiceItem.PracticeID,
		SerialNumber:       practiceItem.SerialNumber,
		Type:               enumToProtoPracticeItemType(practiceItem.Type),
		GradingType:        enumToProtoGradingType(practiceItem.GradingType),
		MaxScore:           practiceItem.MaxScore,
		Content:            content,
		PracticeItemMedias: resPracticeItemMedias,
	}, nil
}

func protoToEnumPracticeItemType(practiceItemType practiceGRPC.PracticeItemType) enum.PracticeItemType {
	switch practiceItemType {
	case practiceGRPC.PracticeItemType_THEORY:
		return enum.Theory
	case practiceGRPC.PracticeItemType_SELECT_ONE:
		return enum.SelectOne
	case practiceGRPC.PracticeItemType_SELECT_MANY:
		return enum.SelectMany
	case practiceGRPC.PracticeItemType_TEXT_INPUT:
		return enum.TextInput
	case practiceGRPC.PracticeItemType_NUMBER_INPUT:
		return enum.NumberInput
	case practiceGRPC.PracticeItemType_OPEN_ANSWER:
		return enum.OpenAnswer
	case practiceGRPC.PracticeItemType_MATCHING:
		return enum.Matching
	case practiceGRPC.PracticeItemType_FILL_GAPS_SELECT:
		return enum.FillGapsSelect
	case practiceGRPC.PracticeItemType_FILL_GAPS_INPUT:
		return enum.FillGapsInput
	case practiceGRPC.PracticeItemType_ORDERING:
		return enum.Ordering
	case practiceGRPC.PracticeItemType_AUDIO_ANSWER:
		return enum.AudioAnswer
	case practiceGRPC.PracticeItemType_RATING:
		return enum.Rating
	default:
		return ""
	}
}

func protoToEnumGradingType(gradingType practiceGRPC.GradingType) enum.GradingType {
	switch gradingType {
	case practiceGRPC.GradingType_AUTO:
		return enum.Auto
	case practiceGRPC.GradingType_MANUAL:
		return enum.Manual
	case practiceGRPC.GradingType_NONE:
		return enum.None
	default:
		return ""
	}
}

func enumToProtoPracticeItemType(practiceItemType enum.PracticeItemType) practiceGRPC.PracticeItemType {
	switch practiceItemType {
	case enum.Theory:
		return practiceGRPC.PracticeItemType_THEORY
	case enum.SelectOne:
		return practiceGRPC.PracticeItemType_SELECT_ONE
	case enum.SelectMany:
		return practiceGRPC.PracticeItemType_SELECT_MANY
	case enum.TextInput:
		return practiceGRPC.PracticeItemType_TEXT_INPUT
	case enum.NumberInput:
		return practiceGRPC.PracticeItemType_NUMBER_INPUT
	case enum.OpenAnswer:
		return practiceGRPC.PracticeItemType_OPEN_ANSWER
	case enum.Matching:
		return practiceGRPC.PracticeItemType_MATCHING
	case enum.FillGapsSelect:
		return practiceGRPC.PracticeItemType_FILL_GAPS_SELECT
	case enum.FillGapsInput:
		return practiceGRPC.PracticeItemType_FILL_GAPS_INPUT
	case enum.Ordering:
		return practiceGRPC.PracticeItemType_ORDERING
	case enum.AudioAnswer:
		return practiceGRPC.PracticeItemType_AUDIO_ANSWER
	case enum.Rating:
		return practiceGRPC.PracticeItemType_RATING
	default:
		return practiceGRPC.PracticeItemType_PRACTICE_ITEM_TYPE_UNSPECIFIED
	}
}

func enumToProtoGradingType(gradingType enum.GradingType) practiceGRPC.GradingType {
	switch gradingType {
	case enum.Auto:
		return practiceGRPC.GradingType_AUTO
	case enum.Manual:
		return practiceGRPC.GradingType_MANUAL
	case enum.None:
		return practiceGRPC.GradingType_NONE
	default:
		return practiceGRPC.GradingType_GRADING_TYPE_UNSPECIFIED
	}
}
