package grpc

import (
	"context"
	practiceGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/practice"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
	"google.golang.org/protobuf/types/known/structpb"
	"google.golang.org/protobuf/types/known/timestamppb"
	"learning-platform/api-gateway/internal/dto/enum"
	"learning-platform/api-gateway/internal/dto/practiceDto"
	"time"
)

type PracticeClient struct {
	client practiceGRPC.PracticeClient
}

func NewPracticeGrpcConnection(practiceGrpcUrl string) (*grpc.ClientConn, error) {
	conn, err := grpc.NewClient(
		practiceGrpcUrl,
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		return nil, err
	}

	return conn, nil
}

func NewPracticeClient(connection *grpc.ClientConn) *PracticeClient {
	return &PracticeClient{
		client: practiceGRPC.NewPracticeClient(connection),
	}
}

func (p *PracticeClient) CreatePractice(tutorID int64, req practiceDto.CreatePractice) (*practiceDto.Practice, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.CreatePractice(ctx, &practiceGRPC.CreatePracticeRequest{
		Title:              req.Title,
		Description:        req.Description,
		SubjectId:          req.SubjectID,
		TutorId:            tutorID,
		MaxAttempts:        req.MaxAttempts,
		AttemptDurationMin: req.AttemptDurationMin,
		ShuffleQuestions:   req.ShuffleQuestions,
		ShowResult:         req.ShowResult,
		ShowAnswers:        req.ShowAnswers,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeToDTO(res.GetPractice()), nil
}

func (p *PracticeClient) GetPracticeByID(tutorID int64, practiceID int64) (*practiceDto.Practice, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeById(ctx, &practiceGRPC.GetPracticeByIdRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeToDTO(res.GetPractice()), nil
}

func (p *PracticeClient) GetPracticesByTutorID(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.Practice, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticesByTutorId(ctx, &practiceGRPC.GetPracticesByTutorIdRequest{
		Search:    params.Search,
		Page:      params.Page,
		Limit:     params.Limit,
		SubjectId: params.SubjectID,
		TutorId:   tutorID,
	})
	if err != nil {
		return nil, 0, err
	}

	practices := make([]practiceDto.Practice, 0, len(res.GetPractices()))
	for _, one := range res.GetPractices() {
		practices = append(practices, *grpcPracticeToDTO(one))
	}

	return practices, res.GetCount(), nil
}

func (p *PracticeClient) GetPracticesByStudentID(studentID int64, params practiceDto.GetWithPagination) ([]practiceDto.StudentPracticePreview, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticesByStudentId(ctx, &practiceGRPC.GetPracticesByStudentIdRequest{
		Search:    params.Search,
		Page:      params.Page,
		Limit:     params.Limit,
		SubjectId: params.SubjectID,
		Status:    params.Status,
		StudentId: studentID,
	})
	if err != nil {
		return nil, 0, err
	}

	practices := make([]practiceDto.StudentPracticePreview, 0, len(res.GetPractices()))
	for _, one := range res.GetPractices() {
		practices = append(practices, *grpcStudentPracticePreviewToDTO(one))
	}

	return practices, res.GetCount(), nil
}

func (p *PracticeClient) UpdatePractice(tutorID int64, practiceID int64, req practiceDto.UpdatePractice) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.UpdatePractice(ctx, &practiceGRPC.UpdatePracticeRequest{
		PracticeId:       practiceID,
		TutorId:          tutorID,
		Title:            req.Title,
		Description:      req.Description,
		SubjectId:        req.SubjectID,
		ClearSubject:     req.ClearSubject,
		ClearDescription: req.ClearDescription,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) UpdatePracticeTime(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeTime) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var startTime *timestamppb.Timestamp
	if req.StartTime != nil {
		startTime = timestamppb.New(*req.StartTime)
	}

	var endTime *timestamppb.Timestamp
	if req.EndTime != nil {
		endTime = timestamppb.New(*req.EndTime)
	}

	_, err := p.client.UpdatePracticeTime(ctx, &practiceGRPC.UpdatePracticeTimeRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
		StartTime:  startTime,
		EndTime:    endTime,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) UpdatePracticeSettings(tutorID int64, practiceID int64, req practiceDto.UpdatePracticeSettings) (*practiceDto.PracticeSettings, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.UpdatePracticeSettings(ctx, &practiceGRPC.UpdatePracticeSettingsRequest{
		TutorId: tutorID,
		NewPracticeSettings: &practiceGRPC.PracticeSettings{
			PracticeId:         practiceID,
			MaxAttempts:        req.MaxAttempts,
			AttemptDurationMin: req.AttemptDurationMin,
			ShuffleQuestions:   req.ShuffleQuestions,
			ShowResult:         req.ShowResult,
			ShowAnswers:        req.ShowAnswers,
		},
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeSettingsToDTO(res.GetPracticeSettings()), nil
}

func (p *PracticeClient) DeleteOnePractice(tutorID int64, practiceID int64) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeleteOnePractice(ctx, &practiceGRPC.DeleteOnePracticeRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DeletePractices(tutorID int64, req practiceDto.DeletePractices) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeletePractices(ctx, &practiceGRPC.DeletePracticesRequest{
		PracticeIds: req.PracticeIDs,
		TutorId:     tutorID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DuplicatePractice(tutorID int64, practiceID int64) (*practiceDto.Practice, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.DuplicatePractice(ctx, &practiceGRPC.DuplicatePracticeRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeToDTO(res.GetPractice()), nil
}

func (p *PracticeClient) CreatePracticeItem(tutorID int64, practiceID int64, req practiceDto.CreatePracticeItem) (*practiceDto.PracticeItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var content *structpb.Struct
	if req.Content != nil {
		value, err := structpb.NewStruct(req.Content)
		if err != nil {
			return nil, err
		}
		content = value
	}

	res, err := p.client.CreatePracticeItem(ctx, &practiceGRPC.CreatePracticeItemRequest{
		TutorId:        tutorID,
		PracticeId:     practiceID,
		Type:           practiceGRPC.PracticeItemType(practiceGRPC.PracticeItemType_value[string(req.Type)]),
		GradingType:    practiceGRPC.GradingType(practiceGRPC.GradingType_value[string(req.GradingType)]),
		MaxScore:       req.MaxScore,
		Content:        content,
		MediaObjectIds: req.MediaObjectIDs,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeItemToDTO(res.GetPracticeItem()), nil
}

func (p *PracticeClient) UpdatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64, req practiceDto.UpdatePracticeItem) (*practiceDto.PracticeItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var content *structpb.Struct
	if req.Content != nil {
		value, err := structpb.NewStruct(req.Content)
		if err != nil {
			return nil, err
		}
		content = value
	}

	res, err := p.client.UpdatePracticeItem(ctx, &practiceGRPC.UpdatePracticeItemRequest{
		TutorId:        tutorID,
		PracticeId:     practiceID,
		PracticeItemId: practiceItemID,
		Type:           practiceGRPC.PracticeItemType(practiceGRPC.PracticeItemType_value[string(req.Type)]),
		GradingType:    practiceGRPC.GradingType(practiceGRPC.GradingType_value[string(req.GradingType)]),
		MaxScore:       req.MaxScore,
		Content:        content,
		MediaObjectIds: req.MediaObjectIDs,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeItemToDTO(res.GetPracticeItem()), nil
}

func (p *PracticeClient) DeletePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeletePracticeItem(ctx, &practiceGRPC.DeletePracticeItemRequest{
		TutorId:        tutorID,
		PracticeId:     practiceID,
		PracticeItemId: practiceItemID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) ReorderPracticeItems(tutorID int64, practiceID int64, req practiceDto.ReorderPracticeItems) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.ReorderPracticeItems(ctx, &practiceGRPC.ReorderPracticeItemsRequest{
		TutorId:         tutorID,
		PracticeId:      practiceID,
		PracticeItemIds: req.PracticeItemIDs,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DuplicatePracticeItem(tutorID int64, practiceID int64, practiceItemID int64) (*practiceDto.PracticeItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.DuplicatePracticeItem(ctx, &practiceGRPC.DuplicatePracticeItemRequest{
		TutorId:        tutorID,
		PracticeId:     practiceID,
		PracticeItemId: practiceItemID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeItemToDTO(res.GetPracticeItem()), nil
}

func (p *PracticeClient) CreatePracticeTemplate(tutorID int64, req practiceDto.CreatePracticeTemplate) (*practiceDto.PracticeTemplate, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.CreatePracticeTemplate(ctx, &practiceGRPC.CreatePracticeTemplateRequest{
		Title:       req.Title,
		Description: req.Description,
		SubjectId:   req.SubjectID,
		TutorId:     tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateToDTO(res.GetPracticeTemplate()), nil
}

func (p *PracticeClient) GetPracticeTemplateByID(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeTemplateById(ctx, &practiceGRPC.GetPracticeTemplateByIdRequest{
		PracticeTemplateId: practiceTemplateID,
		TutorId:            tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateToDTO(res.GetPracticeTemplate()), nil
}

func (p *PracticeClient) GetPracticeTemplates(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeTemplate, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeTemplates(ctx, &practiceGRPC.GetPracticeTemplatesRequest{
		Search:    params.Search,
		Page:      params.Page,
		Limit:     params.Limit,
		SubjectId: params.SubjectID,
		TutorId:   tutorID,
	})
	if err != nil {
		return nil, 0, err
	}

	practiceTemplates := make([]practiceDto.PracticeTemplate, 0, len(res.GetPracticeTemplates()))
	for _, one := range res.GetPracticeTemplates() {
		practiceTemplates = append(practiceTemplates, *grpcPracticeTemplateToDTO(one))
	}

	return practiceTemplates, res.GetCount(), nil
}

func (p *PracticeClient) UpdatePracticeTemplate(tutorID int64, practiceTemplateID int64, req practiceDto.UpdatePracticeTemplate) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.UpdatePracticeTemplate(ctx, &practiceGRPC.UpdatePracticeTemplateRequest{
		PracticeTemplateId: practiceTemplateID,
		TutorId:            tutorID,
		Title:              req.Title,
		Description:        req.Description,
		SubjectId:          req.SubjectID,
		ClearSubject:       req.ClearSubject,
		ClearDescription:   req.ClearDescription,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DeleteOnePracticeTemplate(tutorID int64, practiceTemplateID int64) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeleteOnePracticeTemplate(ctx, &practiceGRPC.DeleteOnePracticeTemplateRequest{
		PracticeTemplateId: practiceTemplateID,
		TutorId:            tutorID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DeletePracticeTemplates(tutorID int64, req practiceDto.DeletePracticeTemplates) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeletePracticeTemplates(ctx, &practiceGRPC.DeletePracticeTemplatesRequest{
		PracticeTemplateIds: req.PracticeTemplateIDs,
		TutorId:             tutorID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DuplicatePracticeTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.PracticeTemplate, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.DuplicatePracticeTemplate(ctx, &practiceGRPC.DuplicatePracticeTemplateRequest{
		PracticeTemplateId: practiceTemplateID,
		TutorId:            tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateToDTO(res.GetPracticeTemplate()), nil
}

func (p *PracticeClient) CreatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, req practiceDto.CreatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var content *structpb.Struct
	if req.Content != nil {
		value, err := structpb.NewStruct(req.Content)
		if err != nil {
			return nil, err
		}
		content = value
	}

	res, err := p.client.CreatePracticeTemplateItem(ctx, &practiceGRPC.CreatePracticeTemplateItemRequest{
		TutorId:            tutorID,
		PracticeTemplateId: practiceTemplateID,
		Type:               practiceGRPC.PracticeItemType(practiceGRPC.PracticeItemType_value[string(req.Type)]),
		GradingType:        practiceGRPC.GradingType(practiceGRPC.GradingType_value[string(req.GradingType)]),
		MaxScore:           req.MaxScore,
		Content:            content,
		MediaObjectIds:     req.MediaObjectIDs,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateItemToDTO(res.GetPracticeTemplateItem()), nil
}

func (p *PracticeClient) UpdatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64, req practiceDto.UpdatePracticeTemplateItem) (*practiceDto.PracticeTemplateItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var content *structpb.Struct
	if req.Content != nil {
		value, err := structpb.NewStruct(req.Content)
		if err != nil {
			return nil, err
		}
		content = value
	}

	res, err := p.client.UpdatePracticeTemplateItem(ctx, &practiceGRPC.UpdatePracticeTemplateItemRequest{
		TutorId:                tutorID,
		PracticeTemplateId:     practiceTemplateID,
		PracticeTemplateItemId: practiceTemplateItemID,
		Type:                   practiceGRPC.PracticeItemType(practiceGRPC.PracticeItemType_value[string(req.Type)]),
		GradingType:            practiceGRPC.GradingType(practiceGRPC.GradingType_value[string(req.GradingType)]),
		MaxScore:               req.MaxScore,
		Content:                content,
		MediaObjectIds:         req.MediaObjectIDs,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateItemToDTO(res.GetPracticeTemplateItem()), nil
}

func (p *PracticeClient) DeletePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.DeletePracticeTemplateItem(ctx, &practiceGRPC.DeletePracticeTemplateItemRequest{
		TutorId:                tutorID,
		PracticeTemplateId:     practiceTemplateID,
		PracticeTemplateItemId: practiceTemplateItemID,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) ReorderPracticeTemplateItems(tutorID int64, practiceTemplateID int64, req practiceDto.ReorderPracticeTemplateItems) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.ReorderPracticeTemplateItems(ctx, &practiceGRPC.ReorderPracticeTemplateItemsRequest{
		TutorId:                 tutorID,
		PracticeTemplateId:      practiceTemplateID,
		PracticeTemplateItemIds: req.PracticeTemplateItemIDs,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) DuplicatePracticeTemplateItem(tutorID int64, practiceTemplateID int64, practiceTemplateItemID int64) (*practiceDto.PracticeTemplateItem, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.DuplicatePracticeTemplateItem(ctx, &practiceGRPC.DuplicatePracticeTemplateItemRequest{
		TutorId:                tutorID,
		PracticeTemplateId:     practiceTemplateID,
		PracticeTemplateItemId: practiceTemplateItemID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateItemToDTO(res.GetPracticeTemplateItem()), nil
}

func (p *PracticeClient) CreatePracticeFromTemplate(tutorID int64, practiceTemplateID int64) (*practiceDto.Practice, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.CreatePracticeFromTemplate(ctx, &practiceGRPC.CreatePracticeFromTemplateRequest{
		PracticeTemplateId: practiceTemplateID,
		TutorId:            tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeToDTO(res.GetPractice()), nil
}

func (p *PracticeClient) SavePracticeAsTemplate(tutorID int64, practiceID int64) (*practiceDto.PracticeTemplate, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.SavePracticeAsTemplate(ctx, &practiceGRPC.SavePracticeAsTemplateRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeTemplateToDTO(res.GetPracticeTemplate()), nil
}

func (p *PracticeClient) GrantPracticeAccess(tutorID int64, practiceID int64, studentIDs []int64) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GrantPracticeAccess(ctx, &practiceGRPC.GrantPracticeAccessRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
		StudentIds: studentIDs,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GetPracticeStudents(tutorID int64, practiceID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeStudent, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeStudents(ctx, &practiceGRPC.GetPracticeStudentsRequest{
		Search:     params.Search,
		Page:       params.Page,
		Limit:      params.Limit,
		StudentIds: params.StudentIDs,
		PracticeId: practiceID,
		TutorId:    tutorID,
	})
	if err != nil {
		return nil, 0, err
	}

	students := make([]practiceDto.PracticeStudent, 0, len(res.GetStudents()))
	for _, one := range res.GetStudents() {
		students = append(students, *grpcPracticeStudentToDTO(one))
	}

	return students, res.GetCount(), nil
}

func (p *PracticeClient) RevokePracticeAccess(tutorID int64, practiceID int64, req practiceDto.RevokePracticeAccess) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.RevokePracticeAccess(ctx, &practiceGRPC.RevokePracticeAccessRequest{
		PracticeId: practiceID,
		TutorId:    tutorID,
		StudentIds: req.StudentIDs,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) UpdatePracticeUserDeadline(tutorID int64, practiceID int64, studentID int64, req practiceDto.UpdatePracticeUserDeadline) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var newAccessEndTime *timestamppb.Timestamp
	if req.NewAccessEndTime != nil {
		newAccessEndTime = timestamppb.New(*req.NewAccessEndTime)
	}

	_, err := p.client.UpdatePracticeUserDeadline(ctx, &practiceGRPC.UpdatePracticeUserDeadlineRequest{
		PracticeId:       practiceID,
		TutorId:          tutorID,
		StudentId:        studentID,
		NewAccessEndTime: newAccessEndTime,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GrantAdditionalAttempts(tutorID int64, practiceID int64, studentID int64, req practiceDto.GrantAdditionalAttempts) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GrantAdditionalAttempts(ctx, &practiceGRPC.GrantAdditionalAttemptsRequest{
		PracticeId:              practiceID,
		TutorId:                 tutorID,
		StudentId:               studentID,
		AddedAdditionalAttempts: req.AddedAdditionalAttempts,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) StartPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.StartPracticeAttempt(ctx, &practiceGRPC.StartPracticeAttemptRequest{
		PracticeId: practiceID,
		StudentId:  studentID,
	})
	if err != nil {
		return nil, err
	}

	return &practiceDto.PracticeWithAttempt{
		Practice: grpcPracticeToDTO(res.GetPractice()),
		Attempt:  grpcPracticeAttemptToDTO(res.GetAttempt()),
	}, nil
}

func (p *PracticeClient) GetCurrentPracticeAttempt(studentID int64, practiceID int64) (*practiceDto.PracticeWithAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetCurrentPracticeAttempt(ctx, &practiceGRPC.GetCurrentPracticeAttemptRequest{
		PracticeId: practiceID,
		StudentId:  studentID,
	})
	if err != nil {
		return nil, err
	}

	return &practiceDto.PracticeWithAttempt{
		Practice: grpcPracticeToDTO(res.GetPractice()),
		Attempt:  grpcPracticeAttemptToDTO(res.GetAttempt()),
	}, nil
}

func (p *PracticeClient) SavePracticeAnswers(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SavePracticeAnswers) (*practiceDto.PracticeRevision, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var answers []*practiceGRPC.PracticeAnswerData
	for _, one := range req.Answers {
		var answer *structpb.Struct
		if one.Answer != nil {
			value, err := structpb.NewStruct(one.Answer)
			if err != nil {
				return nil, err
			}
			answer = value
		}
		answers = append(answers, &practiceGRPC.PracticeAnswerData{
			PracticeItemId: one.PracticeItemID,
			Answer:         answer,
			MediaObjectIds: one.MediaObjectIDs,
		})
	}

	res, err := p.client.SavePracticeAnswers(ctx, &practiceGRPC.SavePracticeAnswersRequest{
		StudentId:         studentID,
		PracticeId:        practiceID,
		Answers:           answers,
		PracticeAttemptId: practiceAttemptID,
		Revision:          req.Revision,
	})
	if err != nil {
		return nil, err
	}

	return &practiceDto.PracticeRevision{Revision: res.GetRevision()}, nil
}

func (p *PracticeClient) SubmitPracticeAttempt(studentID int64, practiceID int64, practiceAttemptID int64, req practiceDto.SubmitPracticeAttempt) (*practiceDto.PracticeAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.SubmitPracticeAttempt(ctx, &practiceGRPC.SubmitPracticeAttemptRequest{
		StudentId:         studentID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
		Revision:          req.Revision,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeAttemptToDTO(res.GetAttempt()), nil
}

func (p *PracticeClient) GetMyPracticeAttempts(studentID int64, practiceID int64) ([]practiceDto.PracticeAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetMyPracticeAttempts(ctx, &practiceGRPC.GetMyPracticeAttemptsRequest{
		StudentId:  studentID,
		PracticeId: practiceID,
	})
	if err != nil {
		return nil, err
	}

	var attempts []practiceDto.PracticeAttempt
	for _, one := range res.GetAttempts() {
		attempts = append(attempts, *grpcPracticeAttemptToDTO(one))
	}

	return attempts, nil
}

func (p *PracticeClient) GetPracticeAttemptResultByID(
	studentID int64, practiceID int64, practiceAttemptID int64,
) (*practiceDto.PracticeWithAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeAttemptResultById(ctx, &practiceGRPC.GetPracticeAttemptResultByIdRequest{
		StudentId:         studentID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
	})
	if err != nil {
		return nil, err
	}

	return &practiceDto.PracticeWithAttempt{
		Practice: grpcPracticeToDTO(res.GetPractice()),
		Attempt:  grpcPracticeAttemptToDTO(res.GetAttempt()),
	}, nil
}

func (p *PracticeClient) GetPendingPracticeAttempts(tutorID int64, params practiceDto.GetWithPagination) ([]practiceDto.PendingPracticeAttempt, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPendingPracticeAttempts(ctx, &practiceGRPC.GetPendingPracticeAttemptsRequest{
		Search:          params.Search,
		Page:            params.Page,
		Limit:           params.Limit,
		StudentIds:      params.StudentIDs,
		GroupStudentIds: params.GroupStudentIDs,
		TutorId:         tutorID,
	})
	if err != nil {
		return nil, 0, err
	}

	attempts := make([]practiceDto.PendingPracticeAttempt, 0, len(res.GetAttempts()))
	for _, one := range res.GetAttempts() {
		attempts = append(attempts, *grpcPendingPracticeAttemptToDTO(one))
	}

	return attempts, res.GetCount(), nil
}

func (p *PracticeClient) GetPracticeAttempts(tutorID int64, practiceID int64, params practiceDto.GetWithPagination) ([]practiceDto.PracticeAttempt, int64, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeAttempts(ctx, &practiceGRPC.GetPracticeAttemptsRequest{
		Search:     params.Search,
		Page:       params.Page,
		Limit:      params.Limit,
		StudentIds: params.StudentIDs,
		Status:     practiceGRPC.PracticeAttemptStatus(practiceGRPC.PracticeAttemptStatus_value[params.Status]),
		TutorId:    tutorID,
		PracticeId: practiceID,
	})
	if err != nil {
		return nil, 0, err
	}

	attempts := make([]practiceDto.PracticeAttempt, 0, len(res.GetAttempts()))
	for _, one := range res.GetAttempts() {
		attempts = append(attempts, *grpcPracticeAttemptToDTO(one))
	}

	return attempts, res.GetCount(), nil
}

func (p *PracticeClient) GetPracticeAttemptByID(tutorID int64, practiceID int64, practiceAttemptID int64) (*practiceDto.PracticeAttempt, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	res, err := p.client.GetPracticeAttemptById(ctx, &practiceGRPC.GetPracticeAttemptByIdRequest{
		TutorId:           tutorID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
	})
	if err != nil {
		return nil, err
	}

	return grpcPracticeAttemptToDTO(res.GetAttempt()), nil
}

func (p *PracticeClient) ReviewPracticeAnswers(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReviewPracticeAnswers) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	answerReviews, err := practiceReviewsToGrpc(req.AnswerReviews)
	if err != nil {
		return err
	}

	_, err = p.client.ReviewPracticeAnswers(ctx, &practiceGRPC.ReviewPracticeAnswersRequest{
		TutorId:           tutorID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
		AnswerReviews:     answerReviews,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) CompletePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.CompletePracticeReview) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.CompletePracticeReview(ctx, &practiceGRPC.CompletePracticeReviewRequest{
		TutorId:           tutorID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
		Comment:           req.Comment,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) ReturnPracticeAttempt(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.ReturnPracticeAttempt) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.ReturnPracticeAttempt(ctx, &practiceGRPC.ReturnPracticeAttemptRequest{
		TutorId:           tutorID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
		Comment:           req.Comment,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) UpdatePracticeReview(tutorID int64, practiceID int64, practiceAttemptID int64, req practiceDto.UpdatePracticeReview) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	answerReviews, err := practiceReviewsToGrpc(req.AnswerReviews)
	if err != nil {
		return err
	}

	_, err = p.client.UpdatePracticeReview(ctx, &practiceGRPC.UpdatePracticeReviewRequest{
		TutorId:           tutorID,
		PracticeId:        practiceID,
		PracticeAttemptId: practiceAttemptID,
		AnswerReviews:     answerReviews,
		Comment:           req.Comment,
	})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GetPracticeStatistics() error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GetPracticeStatistics(ctx, &practiceGRPC.GetPracticeStatisticsRequest{})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GetPracticeItemStatistics() error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GetPracticeItemStatistics(ctx, &practiceGRPC.GetPracticeItemStatisticsRequest{})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GetStudentPracticeStatistics() error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GetStudentPracticeStatistics(ctx, &practiceGRPC.GetStudentPracticeStatisticsRequest{})
	if err != nil {
		return err
	}

	return nil
}

func (p *PracticeClient) GetMyPracticeStatistics() error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := p.client.GetMyPracticeStatistics(ctx, &practiceGRPC.GetMyPracticeStatisticsRequest{})
	if err != nil {
		return err
	}

	return nil
}

func grpcPracticeToDTO(item *practiceGRPC.OnePractice) *practiceDto.Practice {
	if item == nil {
		return nil
	}

	var practiceSettings practiceDto.PracticeSettings
	if item.GetPracticeSettings() != nil {
		practiceSettings = *grpcPracticeSettingsToDTO(item.GetPracticeSettings())
	}

	var practiceItems []practiceDto.PracticeItem
	for _, one := range item.GetPracticeItems() {
		practiceItems = append(practiceItems, *grpcPracticeItemToDTO(one))
	}

	var startTime *time.Time
	if item.GetStartTime() != nil {
		value := item.GetStartTime().AsTime()
		startTime = &value
	}

	var endTime *time.Time
	if item.GetEndTime() != nil {
		value := item.GetEndTime().AsTime()
		endTime = &value
	}

	return &practiceDto.Practice{
		ID:                 item.GetId(),
		Title:              item.GetTitle(),
		Description:        item.Description,
		SubjectID:          item.SubjectId,
		TutorID:            item.GetTutorId(),
		PracticeTemplateID: item.PracticeTemplateId,
		HasAttempts:        item.GetHasAttempts(),
		PracticeSettings:   practiceSettings,
		PracticeItems:      practiceItems,
		StartTime:          startTime,
		EndTime:            endTime,
	}
}

func grpcPracticeSettingsToDTO(item *practiceGRPC.PracticeSettings) *practiceDto.PracticeSettings {
	if item == nil {
		return nil
	}

	return &practiceDto.PracticeSettings{
		PracticeID:         item.GetPracticeId(),
		MaxAttempts:        item.MaxAttempts,
		AttemptDurationMin: item.AttemptDurationMin,
		ShuffleQuestions:   item.GetShuffleQuestions(),
		ShowResult:         item.GetShowResult(),
		ShowAnswers:        item.GetShowAnswers(),
	}
}

func grpcPracticeItemToDTO(item *practiceGRPC.OnePracticeItem) *practiceDto.PracticeItem {
	if item == nil {
		return nil
	}

	var practiceItemMedias []practiceDto.PracticeItemMedia
	for _, one := range item.GetPracticeItemMedias() {
		practiceItemMedias = append(practiceItemMedias, *grpcPracticeItemMediaToDTO(one))
	}

	return &practiceDto.PracticeItem{
		ID:                 item.GetId(),
		PracticeID:         item.GetPracticeId(),
		SerialNumber:       item.GetSerialNumber(),
		Type:               enum.PracticeItemType(item.GetType().String()),
		GradingType:        enum.GradingType(item.GetGradingType().String()),
		MaxScore:           item.MaxScore,
		Content:            item.GetContent().AsMap(),
		PracticeItemMedias: practiceItemMedias,
	}
}

func grpcPracticeItemMediaToDTO(item *practiceGRPC.OnePracticeItemMedia) *practiceDto.PracticeItemMedia {
	if item == nil {
		return nil
	}

	return &practiceDto.PracticeItemMedia{
		ID:             item.GetId(),
		PracticeItemID: item.GetPracticeItemId(),
		MediaObjectID:  item.GetMediaObjectId(),
	}
}

func grpcPracticeTemplateToDTO(item *practiceGRPC.OnePracticeTemplate) *practiceDto.PracticeTemplate {
	if item == nil {
		return nil
	}

	var practiceTemplateItems []practiceDto.PracticeTemplateItem
	for _, one := range item.GetPracticeTemplateItems() {
		practiceTemplateItems = append(practiceTemplateItems, *grpcPracticeTemplateItemToDTO(one))
	}

	return &practiceDto.PracticeTemplate{
		ID:                    item.GetId(),
		Title:                 item.GetTitle(),
		Description:           item.Description,
		SubjectID:             item.SubjectId,
		TutorID:               item.GetTutorId(),
		PracticeTemplateItems: practiceTemplateItems,
	}
}

func grpcPracticeTemplateItemToDTO(item *practiceGRPC.OnePracticeTemplateItem) *practiceDto.PracticeTemplateItem {
	if item == nil {
		return nil
	}

	var practiceTemplateItemMedias []practiceDto.PracticeTemplateItemMedia
	for _, one := range item.GetPracticeTemplateItemMedias() {
		practiceTemplateItemMedias = append(practiceTemplateItemMedias, *grpcPracticeTemplateItemMediaToDTO(one))
	}

	return &practiceDto.PracticeTemplateItem{
		ID:                         item.GetId(),
		PracticeTemplateID:         item.GetPracticeTemplateId(),
		SerialNumber:               item.GetSerialNumber(),
		Type:                       enum.PracticeItemType(item.GetType().String()),
		GradingType:                enum.GradingType(item.GetGradingType().String()),
		MaxScore:                   item.MaxScore,
		Content:                    item.GetContent().AsMap(),
		PracticeTemplateItemMedias: practiceTemplateItemMedias,
	}
}

func grpcPracticeTemplateItemMediaToDTO(item *practiceGRPC.OnePracticeTemplateItemMedia) *practiceDto.PracticeTemplateItemMedia {
	if item == nil {
		return nil
	}

	return &practiceDto.PracticeTemplateItemMedia{
		ID:                     item.GetId(),
		PracticeTemplateItemID: item.GetPracticeTemplateItemId(),
		MediaObjectID:          item.GetMediaObjectId(),
	}
}

func grpcPracticeStudentToDTO(item *practiceGRPC.OnePracticeStudent) *practiceDto.PracticeStudent {
	if item == nil {
		return nil
	}

	var accessEndTime *time.Time
	if item.GetAccessEndTime() != nil {
		value := item.GetAccessEndTime().AsTime()
		accessEndTime = &value
	}

	return &practiceDto.PracticeStudent{
		ID:                      item.GetId(),
		PracticeID:              item.GetPracticeId(),
		StudentID:               item.GetStudentId(),
		AdditionalAttemptsCount: item.GetAdditionalAttemptsCount(),
		AccessEndTime:           accessEndTime,
		UsedAttemptsCount:       item.GetUsedAttemptsCount(),
	}
}

func grpcPracticeAttemptToDTO(item *practiceGRPC.OnePracticeAttempt) *practiceDto.PracticeAttempt {
	if item == nil {
		return nil
	}

	var submittedAt *time.Time
	if item.GetSubmittedAt() != nil {
		value := item.GetSubmittedAt().AsTime()
		submittedAt = &value
	}

	var startedAt *time.Time
	if item.GetStartedAt() != nil {
		value := item.GetStartedAt().AsTime()
		startedAt = &value
	}

	var expiresAt *time.Time
	if item.GetExpiresAt() != nil {
		value := item.GetExpiresAt().AsTime()
		expiresAt = &value
	}

	var checkedAt *time.Time
	if item.GetCheckedAt() != nil {
		value := item.GetCheckedAt().AsTime()
		checkedAt = &value
	}

	var answers []practiceDto.PracticeAnswer
	for _, one := range item.GetAnswers() {
		answers = append(answers, *grpcPracticeAnswerToDTO(one))
	}

	return &practiceDto.PracticeAttempt{
		ID:             item.GetId(),
		PracticeUserID: item.PracticeUserId,
		Status:         enum.PracticeAttemptStatus(item.GetStatus().String()),
		Score:          item.Score,
		QuestionsOrder: item.GetQuestionsOrder(),
		SubmittedAt:    submittedAt,
		StartedAt:      startedAt,
		ExpiresAt:      expiresAt,
		CheckedAt:      checkedAt,
		Revision:       item.GetRevision(),
		Answers:        answers,
		Comment:        item.Comment,
		AttemptNumber:  item.GetAttemptNumber(),
		StudentID:      item.StudentId,
	}
}

func grpcPracticeAnswerToDTO(item *practiceGRPC.OnePracticeAnswer) *practiceDto.PracticeAnswer {
	if item == nil {
		return nil
	}

	var practiceAttemptAnswerMedias []practiceDto.PracticeAttemptAnswerMedia
	for _, one := range item.GetPracticeAttemptAnswerMedias() {
		practiceAttemptAnswerMedias = append(practiceAttemptAnswerMedias, *grpcPracticeAttemptAnswerMediaToDTO(one))
	}

	return &practiceDto.PracticeAnswer{
		ID:                          item.GetId(),
		PracticeItemID:              item.GetPracticeItemId(),
		PracticeAttemptID:           item.GetPracticeAttemptId(),
		Answer:                      item.GetAnswer().AsMap(),
		Score:                       item.Score,
		ReviewComment:               item.ReviewComment,
		PracticeAttemptAnswerMedias: practiceAttemptAnswerMedias,
	}
}

func grpcPracticeAttemptAnswerMediaToDTO(item *practiceGRPC.OnePracticeAttemptAnswerMedia) *practiceDto.PracticeAttemptAnswerMedia {
	if item == nil {
		return nil
	}

	var annotations map[string]any
	if item.GetAnnotations() != nil {
		annotations = item.GetAnnotations().AsMap()
	}

	return &practiceDto.PracticeAttemptAnswerMedia{
		ID:                      item.GetId(),
		PracticeAttemptAnswerID: item.GetPracticeAttemptAnswerId(),
		MediaObjectID:           item.GetMediaObjectId(),
		Annotations:             annotations,
	}
}

func grpcPendingPracticeAttemptToDTO(item *practiceGRPC.PendingPracticeAttempt) *practiceDto.PendingPracticeAttempt {
	if item == nil {
		return nil
	}

	var submittedAt *time.Time
	if item.GetSubmittedAt() != nil {
		value := item.GetSubmittedAt().AsTime()
		submittedAt = &value
	}

	return &practiceDto.PendingPracticeAttempt{
		PracticeAttemptID: item.GetPracticeAttemptId(),
		PracticeID:        item.GetPracticeId(),
		PracticeTitle:     item.GetPracticeTitle(),
		SubjectID:         item.SubjectId,
		StudentID:         item.GetStudentId(),
		AttemptNumber:     item.GetAttemptNumber(),
		SubmittedAt:       submittedAt,
	}
}

func grpcStudentPracticePreviewToDTO(item *practiceGRPC.StudentPracticePreview) *practiceDto.StudentPracticePreview {
	if item == nil {
		return nil
	}

	var startTime *time.Time
	if item.GetStartTime() != nil {
		value := item.GetStartTime().AsTime()
		startTime = &value
	}

	var accessEndTime *time.Time
	if item.GetAccessEndTime() != nil {
		value := item.GetAccessEndTime().AsTime()
		accessEndTime = &value
	}

	var lastAttemptStatus *enum.PracticeAttemptStatus
	if item.LastAttemptStatus != nil {
		value := enum.PracticeAttemptStatus(item.GetLastAttemptStatus().String())
		lastAttemptStatus = &value
	}

	return &practiceDto.StudentPracticePreview{
		PracticeID:         item.GetPracticeId(),
		Title:              item.GetTitle(),
		Description:        item.Description,
		SubjectID:          item.SubjectId,
		TutorID:            item.GetTutorId(),
		MaxAttempts:        item.MaxAttempts,
		AdditionalAttempts: item.GetAdditionalAttempts(),
		UsedAttempts:       item.GetUsedAttempts(),
		StartTime:          startTime,
		AccessEndTime:      accessEndTime,
		LastAttemptStatus:  lastAttemptStatus,
		LastAttemptID:      item.LastAttemptId,
		Score:              item.Score,
		AttemptDurationMin: item.AttemptDurationMin,
		ItemsCount:         item.GetItemsCount(),
	}
}

func practiceReviewsToGrpc(reviews []practiceDto.PracticeReview) ([]*practiceGRPC.OnePracticeReview, error) {
	var answerReviews []*practiceGRPC.OnePracticeReview
	for _, one := range reviews {
		var mediaReviews []*practiceGRPC.PracticeMediaReview
		for _, media := range one.MediaReviews {
			var annotations *structpb.Struct
			if media.Annotations != nil {
				value, err := structpb.NewStruct(media.Annotations)
				if err != nil {
					return nil, err
				}
				annotations = value
			}
			mediaReviews = append(mediaReviews, &practiceGRPC.PracticeMediaReview{
				PracticeAttemptAnswerMediaId: media.PracticeAttemptAnswerMediaID,
				Annotations:                  annotations,
			})
		}

		answerReviews = append(answerReviews, &practiceGRPC.OnePracticeReview{
			PracticeItemId: one.PracticeItemID,
			Score:          one.Score,
			ReviewComment:  one.ReviewComment,
			MediaReviews:   mediaReviews,
		})
	}

	return answerReviews, nil
}
