package service

import (
	"learning-platform/api-gateway/internal/redis"
)

type Service struct {
	AuthService     *AuthService
	UserService     *UserService
	GroupService    *GroupService
	LessonService   *LessonService
	ScheduleService *ScheduleService
	SubjectService  *SubjectService
	MediaService    *MediaService
	MaterialService *MaterialService
	TutorService    *TutorService
	BoardService    *BoardService
	PracticeService *PracticeService
}

type Client struct {
	AuthClient     AuthClient
	UserClient     UserClient
	GroupClient    GroupClient
	LessonClient   LessonClient
	ScheduleClient ScheduleClient
	SubjectClient  SubjectClient
	MediaClient    MediaClient
	MaterialClient MaterialClient
	TutorClient    TutorClient
	BoardClient    BoardClient
	PracticeClient PracticeClient
}

func New(client *Client, redis *redis.RedisStorage) *Service {
	userTutorService := NewUserService(client.UserClient, nil)
	subjectService := NewSubjectService(client.SubjectClient)
	tutorService := NewTutorService(client.TutorClient, subjectService, userTutorService, client.PracticeClient)
	mediaService := NewMediaService(client.MediaClient)
	userService := NewUserService(client.UserClient, tutorService)
	groupService := NewGroupService(client.GroupClient, userService, subjectService)
	return &Service{
		AuthService:     NewAuthService(client.AuthClient, userService, redis),
		UserService:     userService,
		GroupService:    groupService,
		LessonService:   NewLessonService(client.LessonClient),
		ScheduleService: NewScheduleService(client.ScheduleClient),
		SubjectService:  subjectService,
		MediaService:    mediaService,
		MaterialService: NewMaterialService(client.MaterialClient, mediaService),
		TutorService:    tutorService,
		BoardService:    NewBoardService(client.BoardClient, tutorService, mediaService),
		PracticeService: NewPracticeService(client.PracticeClient, groupService, mediaService, userService),
	}
}
