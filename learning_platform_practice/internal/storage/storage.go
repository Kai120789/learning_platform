package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Storage struct {
	PracticeTemplateStorage          *PracticeTemplateStorage
	PracticeTemplateItemStorage      *PracticeTemplateItemStorage
	PracticeTemplateItemMediaStorage *PracticeTemplateItemMediaStorage
	TemplateToPracticeStorage        *TemplateToPracticeStorage
	PracticeBaseStorage              *PracticeBaseStorage
	PracticeItemStorage              *PracticeItemStorage
	PracticeSettingsStorage          *PracticeSettingsStorage
	PracticeMediaStorage             *PracticeMediaStorage
	PracticeUserStorage              *PracticeUserStorage
	PracticeAttemptStorage           *PracticeAttemptStorage
	PracticeReviewStorage            *PracticeReviewStorage
}

func New(
	conn *pgxpool.Pool,
) *Storage {
	return &Storage{
		PracticeTemplateStorage:          NewPracticeTemplateStorage(conn),
		PracticeTemplateItemStorage:      NewPracticeTemplateItemStorage(conn),
		PracticeTemplateItemMediaStorage: NewPracticeTemplateItemMediaStorage(conn),
		TemplateToPracticeStorage:        NewTemplateToPracticeStorage(conn),
		PracticeBaseStorage:              NewPracticeBaseStorage(conn),
		PracticeItemStorage:              NewPracticeItemStorage(conn),
		PracticeSettingsStorage:          NewPracticeSettingsStorage(conn),
		PracticeMediaStorage:             NewPracticeMediaStorage(conn),
		PracticeUserStorage:              NewPracticeUserStorage(conn),
		PracticeAttemptStorage:           NewPracticeAttemptStorage(conn),
		PracticeReviewStorage:            NewPracticeReviewStorage(conn),
	}
}

func Connection(connectStr string) (*pgxpool.Pool, error) {
	dbConn, err := pgxpool.New(context.Background(), connectStr)
	if err != nil {
		return nil, fmt.Errorf("unable connect to postgres: %w", err)
	}
	return dbConn, nil
}
