package practiceDto

import (
	"time"
)

type UpdatePracticeUserDeadline struct {
	NewAccessEndTime *time.Time `json:"new_access_end_time"`
}
