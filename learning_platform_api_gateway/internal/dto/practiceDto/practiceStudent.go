package practiceDto

import (
	"learning-platform/api-gateway/internal/dto/userDto"
	"time"
)

type PracticeStudent struct {
	ID                      int64                  `json:"id"`
	PracticeID              int64                  `json:"practice_id"`
	StudentID               int64                  `json:"student_id"`
	Student                 *userDto.UserShortInfo `json:"student,omitempty"`
	AdditionalAttemptsCount int64                  `json:"additional_attempts_count"`
	AccessEndTime           *time.Time             `json:"access_end_time"`
	UsedAttemptsCount       int64                  `json:"used_attempts_count"`
}
