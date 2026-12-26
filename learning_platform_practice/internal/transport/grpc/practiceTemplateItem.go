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

type PracticeTemplateItemService interface {
	CreatePracticeTemplateItem(newItem dto.CreatePracticeTemplateItem) (*dto.PracticeTemplateItem, error)
	UpdatePracticeTemplateItem(upd dto.UpdatePracticeTemplateItem) (*dto.PracticeTemplateItem, error)
	DeletePracticeTemplateItem(templateID, tutorID, itemID int64) error
	ReorderPracticeTemplateItems(templateID, tutorID int64, itemIDs []int64) error
	DuplicatePracticeTemplateItem(templateID, tutorID, itemID int64) (*dto.PracticeTemplateItem, error)
}

func (p *PracticeGRPCServer) CreatePracticeTemplateItem(
	ctx context.Context,
	in *practiceGRPC.CreatePracticeTemplateItemRequest,
) (*practiceGRPC.CreatePracticeTemplateItemResponse, error) {
	if in.GetContent() == nil {
		return nil, status.Error(codes.InvalidArgument, "practice template item content is required")
	}

	content, err := utils.StructToRawMessage(in.GetContent())
	if err != nil {
		p.logger.Error(
			"invalid practice template item content",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.InvalidArgument, "invalid practice template item content")
	}

	item := dto.CreatePracticeTemplateItem{
		TutorID:            in.GetTutorId(),
		PracticeTemplateID: in.GetPracticeTemplateId(),
		Type:               protoToEnumPracticeItemType(in.GetType()),
		GradingType:        protoToEnumGradingType(in.GetGradingType()),
		MaxScore:           in.MaxScore,
		Content:            content,
		MediaObjectIDs:     in.GetMediaObjectIds(),
	}

	result, err := p.PracticeTemplateItemService.CreatePracticeTemplateItem(item)
	if err != nil {
		p.logger.Error(
			"failed to create practice template item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to create practice template item")
	}

	res, err := p.practiceTemplateItemWithMediaToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.CreatePracticeTemplateItemResponse{
		PracticeTemplateItem: res,
	}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeTemplateItem(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeTemplateItemRequest,
) (*practiceGRPC.UpdatePracticeTemplateItemResponse, error) {
	if in.GetContent() == nil {
		return nil, status.Error(codes.InvalidArgument, "practice template item content is required")
	}

	content, err := utils.StructToRawMessage(in.GetContent())
	if err != nil {
		p.logger.Error(
			"invalid practice template item content",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.InvalidArgument, "invalid practice template item content")
	}

	item := dto.CreatePracticeTemplateItem{
		TutorID:            in.GetTutorId(),
		PracticeTemplateID: in.GetPracticeTemplateId(),
		Type:               protoToEnumPracticeItemType(in.GetType()),
		GradingType:        protoToEnumGradingType(in.GetGradingType()),
		MaxScore:           in.MaxScore,
		Content:            content,
		MediaObjectIDs:     in.GetMediaObjectIds(),
	}
	updItem := dto.UpdatePracticeTemplateItem{
		PracticeTemplateItemID:     in.GetPracticeTemplateItemId(),
		CreatePracticeTemplateItem: item,
	}

	result, err := p.PracticeTemplateItemService.UpdatePracticeTemplateItem(updItem)
	if err != nil {
		p.logger.Error(
			"failed to update practice template item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Int64("practiceTemplateItemID", in.GetPracticeTemplateItemId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice template item")
	}

	res, err := p.practiceTemplateItemWithMediaToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.UpdatePracticeTemplateItemResponse{
		PracticeTemplateItem: res,
	}, nil
}

func (p *PracticeGRPCServer) DeletePracticeTemplateItem(
	ctx context.Context,
	in *practiceGRPC.DeletePracticeTemplateItemRequest,
) (*practiceGRPC.DeletePracticeTemplateItemResponse, error) {
	err := p.PracticeTemplateItemService.DeletePracticeTemplateItem(in.GetPracticeTemplateId(), in.GetTutorId(), in.GetPracticeTemplateItemId())
	if err != nil {
		p.logger.Error(
			"failed to delete practice template item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Int64("practiceTemplateItemID", in.GetPracticeTemplateItemId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete practice template item")
	}

	return &practiceGRPC.DeletePracticeTemplateItemResponse{}, nil
}

func (p *PracticeGRPCServer) ReorderPracticeTemplateItems(
	ctx context.Context,
	in *practiceGRPC.ReorderPracticeTemplateItemsRequest,
) (*practiceGRPC.ReorderPracticeTemplateItemsResponse, error) {
	err := p.PracticeTemplateItemService.ReorderPracticeTemplateItems(in.GetPracticeTemplateId(), in.GetTutorId(), in.GetPracticeTemplateItemIds())
	if err != nil {
		p.logger.Error(
			"failed to reorder practice template items",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to reorder practice template items")
	}

	return &practiceGRPC.ReorderPracticeTemplateItemsResponse{}, nil
}

func (p *PracticeGRPCServer) DuplicatePracticeTemplateItem(
	ctx context.Context,
	in *practiceGRPC.DuplicatePracticeTemplateItemRequest,
) (*practiceGRPC.DuplicatePracticeTemplateItemResponse, error) {
	result, err := p.PracticeTemplateItemService.DuplicatePracticeTemplateItem(in.GetPracticeTemplateId(), in.GetTutorId(), in.GetPracticeTemplateItemId())
	if err != nil {
		p.logger.Error(
			"failed to duplicate practice template item",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Int64("practiceTemplateItemID", in.GetPracticeTemplateItemId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to duplicate practice template item")
	}

	res, err := p.practiceTemplateItemWithMediaToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.DuplicatePracticeTemplateItemResponse{
		PracticeTemplateItem: res,
	}, nil
}

func (p *PracticeGRPCServer) practiceTemplateItemWithMediaToProto(
	practiceTemplateItem dto.PracticeTemplateItem,
) (*practiceGRPC.OnePracticeTemplateItem, error) {
	var resPracticeTemplateItemMedias []*practiceGRPC.OnePracticeTemplateItemMedia
	for _, onePracticeTemplateItemMedia := range practiceTemplateItem.PracticeTemplateItemMedias {
		resPracticeTemplateItemMedias = append(resPracticeTemplateItemMedias, &practiceGRPC.OnePracticeTemplateItemMedia{
			Id:                     onePracticeTemplateItemMedia.ID,
			PracticeTemplateItemId: onePracticeTemplateItemMedia.PracticeTemplateItemID,
			MediaObjectId:          onePracticeTemplateItemMedia.MediaObjectID,
		})
	}

	content, err := utils.RawMessageToStruct(practiceTemplateItem.Content)
	if err != nil {
		p.logger.Error(
			"incorrect practice template item content",
			zap.Int64("practiceTemplateID", practiceTemplateItem.PracticeTemplateID),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "incorrect practice template item content")
	}

	return &practiceGRPC.OnePracticeTemplateItem{
		Id:                         practiceTemplateItem.ID,
		PracticeTemplateId:         practiceTemplateItem.PracticeTemplateID,
		SerialNumber:               practiceTemplateItem.SerialNumber,
		Type:                       enumToProtoPracticeItemType(practiceTemplateItem.Type),
		GradingType:                enumToProtoGradingType(practiceTemplateItem.GradingType),
		MaxScore:                   practiceTemplateItem.MaxScore,
		Content:                    content,
		PracticeTemplateItemMedias: resPracticeTemplateItemMedias,
	}, nil
}
