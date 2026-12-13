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
}

func New(client *Client, redis *redis.RedisStorage) *Service {
	userTutorService := NewUserService(client.UserClient, nil)
	subjectService := NewSubjectService(client.SubjectClient)
	tutorService := NewTutorService(client.TutorClient, subjectService, userTutorService)
	mediaService := NewMediaService(client.MediaClient)
	userService := NewUserService(client.UserClient, tutorService)
	return &Service{
		AuthService:     NewAuthService(client.AuthClient, userService, redis),
		UserService:     userService,
		GroupService:    NewGroupService(client.GroupClient, userService, subjectService),
		LessonService:   NewLessonService(client.LessonClient),
		ScheduleService: NewScheduleService(client.ScheduleClient),
		SubjectService:  subjectService,
		MediaService:    mediaService,
		MaterialService: NewMaterialService(client.MaterialClient, mediaService),
		TutorService:    tutorService,
		BoardService:    NewBoardService(client.BoardClient, tutorService, mediaService),
	}
}
