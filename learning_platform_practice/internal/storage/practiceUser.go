package storage

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
	"learning-platform/practice/internal/models"
	"time"
)

type PracticeUserStorage struct {
	conn *pgxpool.Pool
}

func NewPracticeUserStorage(conn *pgxpool.Pool) *PracticeUserStorage {
	return &PracticeUserStorage{
		conn: conn,
	}
}

func (pu *PracticeUserStorage) CreatePracticeUsers(
	practiceID, tutorID int64,
	studentIDs []int64,
) error {
	query := `
		INSERT INTO practice_users (practice_id, user_id)
		SELECT p.id, s.student_id
		FROM practices AS p
		CROSS JOIN UNNEST($3::bigint[]) AS s(student_id)
		WHERE p.id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
		ON CONFLICT (practice_id, user_id) DO NOTHING
	`

	_, err := pu.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
		studentIDs,
	)
	if err != nil {
		return fmt.Errorf("create practice users: %w", err)
	}

	return nil
}

func (pu *PracticeUserStorage) GetPracticeStudents(
	practiceID, tutorID int64,
) ([]models.PracticeUser, error) {
	var resPracticeUsers []models.PracticeUser
	query := `
		SELECT pu.id, pu.practice_id, pu.user_id, pu.additional_attempts, pu.access_end_time
		FROM practice_users AS pu
		JOIN practices AS p ON p.id = pu.practice_id
		WHERE pu.practice_id = $1 AND p.tutor_id = $2 AND p.deleted_at IS NULL
	`

	rows, err := pu.conn.Query(
		context.Background(),
		query,
		practiceID,
		tutorID,
	)
	if err != nil {
		return nil, fmt.Errorf("get practice students: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var onePracticeUser models.PracticeUser

		err = rows.Scan(
			&onePracticeUser.ID,
			&onePracticeUser.PracticeID,
			&onePracticeUser.UserID,
			&onePracticeUser.AdditionalAttempts,
			&onePracticeUser.AccessEndTime,
		)
		if err != nil {
			return nil, fmt.Errorf("scan one practice user: %w", err)
		}

		resPracticeUsers = append(resPracticeUsers, onePracticeUser)
	}

	return resPracticeUsers, nil
}

func (pu *PracticeUserStorage) RevokePracticeAccess(
	practiceID, tutorID int64,
	studentIDs []int64,
) error {
	query := `
		DELETE FROM practice_users AS pu
		USING practices AS p
		WHERE p.id = pu.practice_id
		  AND pu.practice_id = $1
		  AND p.tutor_id = $2
		  AND pu.user_id = ANY($3::bigint[])
		  AND p.deleted_at IS NULL
	`

	_, err := pu.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
		studentIDs,
	)
	if err != nil {
		return fmt.Errorf("revoke practice access: %w", err)
	}

	return nil
}

func (pu *PracticeUserStorage) UpdatePracticeUserDeadline(
	practiceID, tutorID, studentID int64,
	newDeadline *time.Time,
) error {
	query := `
		UPDATE practice_users AS pu
		SET
		    access_end_time = $4,
		    updated_at = NOW()
		FROM practices AS p
		WHERE p.id = pu.practice_id
		  AND pu.practice_id = $1
		  AND p.tutor_id = $2
		  AND pu.user_id = $3
		  AND p.deleted_at IS NULL
	`

	_, err := pu.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
		studentID,
		newDeadline,
	)
	if err != nil {
		return fmt.Errorf("update practice user deadline: %w", err)
	}

	return nil
}

func (pu *PracticeUserStorage) GrantAdditionalAttempts(
	practiceID, tutorID, studentID, additionalAttempts int64,
) error {
	if additionalAttempts <= 0 {
		return fmt.Errorf("additional attempts must be positive")
	}

	query := `
		UPDATE practice_users AS pu
		SET
		    additional_attempts = pu.additional_attempts + $4,
		    updated_at = NOW()
		FROM practices AS p
		WHERE p.id = pu.practice_id
		  AND pu.practice_id = $1
		  AND p.tutor_id = $2
		  AND pu.user_id = $3
		  AND p.deleted_at IS NULL
	`

	_, err := pu.conn.Exec(
		context.Background(),
		query,
		practiceID,
		tutorID,
		studentID,
		additionalAttempts,
	)
	if err != nil {
		return fmt.Errorf("grant additional attempts: %w", err)
	}

	return nil
}
