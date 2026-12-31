package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"go.uber.org/zap"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"learning-platform/practice/internal/dto"
)

type PracticeTemplateService interface {
	CreatePracticeTemplate(newTemplate dto.CreatePracticeTemplate) (*dto.PracticeTemplate, error)
	GetPracticeTemplates(tutorID int64, params dto.GetWithPagination) ([]dto.PracticeTemplate, int64, error)
	GetPracticeTemplateByID(templateID, tutorID int64) (*dto.PracticeTemplate, error)
	UpdatePracticeTemplate(upd dto.UpdatePracticeTemplate) error
	DeleteOnePracticeTemplate(templateID, tutorID int64) error
	DeletePracticeTemplates(templateIDs []int64, tutorID int64) error
	DuplicatePracticeTemplate(templateID, tutorID int64) (*dto.PracticeTemplate, error)
}

func (p *PracticeGRPCServer) CreatePracticeTemplate(
	ctx context.Context,
	in *practiceGRPC.CreatePracticeTemplateRequest,
) (*practiceGRPC.CreatePracticeTemplateResponse, error) {
	newTemplate := dto.CreatePracticeTemplate{
		Title:       in.GetTitle(),
		Description: in.Description,
		SubjectID:   in.SubjectId,
		TutorID:     in.GetTutorId(),
	}

	result, err := p.PracticeTemplateService.CreatePracticeTemplate(newTemplate)
	if err != nil {
		p.logger.Error(
			"failed to create practice template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to create practice template")
	}

	res, err := p.practiceTemplateDtoToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.CreatePracticeTemplateResponse{
		PracticeTemplate: res,
	}, nil
}

func (p *PracticeGRPCServer) GetPracticeTemplates(
	ctx context.Context,
	in *practiceGRPC.GetPracticeTemplatesRequest,
) (*practiceGRPC.GetPracticeTemplatesResponse, error) {
	params := dto.GetWithPagination{
		Search:    in.GetSearch(),
		Page:      in.GetPage(),
		Limit:     in.GetLimit(),
		SubjectID: in.SubjectId,
	}

	result, count, err := p.PracticeTemplateService.GetPracticeTemplates(in.GetTutorId(), params)
	if err != nil {
		p.logger.Error(
			"failed to get practice templates",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice templates")
	}

	res := &practiceGRPC.GetPracticeTemplatesResponse{Count: count}
	for _, template := range result {
		oneTemplate, err := p.practiceTemplateDtoToProto(template)
		if err != nil {
			return nil, err
		}
		res.PracticeTemplates = append(res.PracticeTemplates, oneTemplate)
	}
	return res, nil
}

func (p *PracticeGRPCServer) GetPracticeTemplateById(
	ctx context.Context,
	in *practiceGRPC.GetPracticeTemplateByIdRequest,
) (*practiceGRPC.GetPracticeTemplateByIdResponse, error) {
	result, err := p.PracticeTemplateService.GetPracticeTemplateByID(in.GetPracticeTemplateId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to get practice template by id",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to get practice template by id")
	}

	res, err := p.practiceTemplateDtoToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.GetPracticeTemplateByIdResponse{
		PracticeTemplate: res,
	}, nil
}

func (p *PracticeGRPCServer) UpdatePracticeTemplate(
	ctx context.Context,
	in *practiceGRPC.UpdatePracticeTemplateRequest,
) (*practiceGRPC.UpdatePracticeTemplateResponse, error) {
	updTemplate := dto.UpdatePracticeTemplate{
		PracticeTemplateID: in.GetPracticeTemplateId(),
		TutorID:            in.GetTutorId(),
		Title:              in.Title,
		Description:        in.Description,
		SubjectID:          in.SubjectId,
		ClearSubject:       in.GetClearSubject(),
		ClearDescription:   in.GetClearDescription(),
	}

	err := p.PracticeTemplateService.UpdatePracticeTemplate(updTemplate)
	if err != nil {
		p.logger.Error(
			"failed to update practice template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to update practice template")
	}

	return &practiceGRPC.UpdatePracticeTemplateResponse{}, nil
}

func (p *PracticeGRPCServer) DeleteOnePracticeTemplate(
	ctx context.Context,
	in *practiceGRPC.DeleteOnePracticeTemplateRequest,
) (*practiceGRPC.DeleteOnePracticeTemplateResponse, error) {
	err := p.PracticeTemplateService.DeleteOnePracticeTemplate(in.GetPracticeTemplateId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to delete one practice template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete one practice template")
	}

	return &practiceGRPC.DeleteOnePracticeTemplateResponse{}, nil
}

func (p *PracticeGRPCServer) DeletePracticeTemplates(
	ctx context.Context,
	in *practiceGRPC.DeletePracticeTemplatesRequest,
) (*practiceGRPC.DeletePracticeTemplatesResponse, error) {
	err := p.PracticeTemplateService.DeletePracticeTemplates(in.GetPracticeTemplateIds(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to delete practice templates",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to delete practice templates")
	}

	return &practiceGRPC.DeletePracticeTemplatesResponse{}, nil
}

func (p *PracticeGRPCServer) DuplicatePracticeTemplate(
	ctx context.Context,
	in *practiceGRPC.DuplicatePracticeTemplateRequest,
) (*practiceGRPC.DuplicatePracticeTemplateResponse, error) {
	result, err := p.PracticeTemplateService.DuplicatePracticeTemplate(in.GetPracticeTemplateId(), in.GetTutorId())
	if err != nil {
		p.logger.Error(
			"failed to duplicate practice template",
			zap.Int64("tutorID", in.GetTutorId()),
			zap.Int64("practiceTemplateID", in.GetPracticeTemplateId()),
			zap.Error(err),
		)
		return nil, status.Error(codes.Internal, "failed to duplicate practice template")
	}

	res, err := p.practiceTemplateDtoToProto(*result)
	if err != nil {
		return nil, err
	}

	return &practiceGRPC.DuplicatePracticeTemplateResponse{
		PracticeTemplate: res,
	}, nil
}

func (p *PracticeGRPCServer) practiceTemplateDtoToProto(
	practiceTemplate dto.PracticeTemplate,
) (*practiceGRPC.OnePracticeTemplate, error) {
	var resPracticeTemplateItems []*practiceGRPC.OnePracticeTemplateItem
	for _, onePracticeTemplateItem := range practiceTemplate.PracticeTemplateItems {
		item, err := p.practiceTemplateItemWithMediaToProto(onePracticeTemplateItem)
		if err != nil {
			return nil, err
		}

		resPracticeTemplateItems = append(resPracticeTemplateItems, item)
	}

	return &practiceGRPC.OnePracticeTemplate{
		Id:                    practiceTemplate.ID,
		Title:                 practiceTemplate.Title,
		Description:           practiceTemplate.Description,
		SubjectId:             practiceTemplate.SubjectID,
		TutorId:               practiceTemplate.TutorID,
		PracticeTemplateItems: resPracticeTemplateItems,
	}, nil
}
