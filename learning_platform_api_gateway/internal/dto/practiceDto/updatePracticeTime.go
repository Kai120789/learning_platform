package practiceDto

import (
	"time"
)

type UpdatePracticeTime struct {
	StartTime *time.Time `json:"start_time"`
	EndTime   *time.Time `json:"end_time"`
}
