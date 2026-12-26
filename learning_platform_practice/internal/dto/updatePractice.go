package dto

import "time"

type UpdatePractice struct {
	TutorID     int64   `json:"tutor_id"`
	PracticeID  int64   `json:"practice_id"`
	Title       string  `json:"title"`
	Description *string `json:"description"`
}

type UpdatePracticeTime struct {
	TutorID    int64      `json:"tutor_id"`
	PracticeID int64      `json:"practice_id"`
	StartTime  time.Time  `json:"start_time"`
	EndTime    *time.Time `json:"end_time"`
}

type UpdatePracticeSettings struct {
	TutorID             int64            `json:"tutor_id"`
	NewPracticeSettings PracticeSettings `json:"new_practice_settings"`
}
