package service

import (
	"encoding/json"
	"fmt"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
)

type PracticeReviewService struct {
	practiceReviewStorage PracticeReviewStorage
}

type PracticeReviewStorage interface {
	SavePracticeReviews(tutorID, practiceID, practiceAttemptID int64, reviews []dto.NewPracticeReview, comment *string, status enum.PracticeAttemptStatus) error
	CompletePracticeReview(tutorID, practiceID, practiceAttemptID int64, comment *string) error
	ReturnPracticeAttempt(tutorID, practiceID, practiceAttemptID int64, comment *string) error
}

func NewPracticeReviewService(practiceReviewStorage PracticeReviewStorage) *PracticeReviewService {
	return &PracticeReviewService{
		practiceReviewStorage: practiceReviewStorage,
	}
}

func (pr *PracticeReviewService) ReviewPracticeAnswers(
	tutorID, practiceID, practiceAttemptID int64,
	newPracticeReviews []dto.NewPracticeReview,
) error {
	if len(newPracticeReviews) == 0 {
		return fmt.Errorf("empty practice reviews")
	}
	err := validatePracticeReviews(newPracticeReviews)
	if err != nil {
		return err
	}

	err = pr.practiceReviewStorage.SavePracticeReviews(
		tutorID, practiceID, practiceAttemptID, newPracticeReviews, nil, enum.Submitted,
	)
	if err != nil {
		return err
	}

	return nil
}

func (pr *PracticeReviewService) CompletePracticeReview(
	tutorID, practiceID, practiceAttemptID int64,
	comment *string,
) error {
	err := pr.practiceReviewStorage.CompletePracticeReview(tutorID, practiceID, practiceAttemptID, comment)
	if err != nil {
		return err
	}

	return nil
}

func (pr *PracticeReviewService) ReturnPracticeAttempt(
	tutorID, practiceID, practiceAttemptID int64,
	comment *string,
) error {
	err := pr.practiceReviewStorage.ReturnPracticeAttempt(tutorID, practiceID, practiceAttemptID, comment)
	if err != nil {
		return err
	}

	return nil
}

func (pr *PracticeReviewService) UpdatePracticeReview(
	tutorID, practiceID, practiceAttemptID int64,
	newPracticeReviews []dto.NewPracticeReview,
	comment *string,
) error {
	if len(newPracticeReviews) == 0 && comment == nil {
		return fmt.Errorf("empty practice review update")
	}
	err := validatePracticeReviews(newPracticeReviews)
	if err != nil {
		return err
	}

	err = pr.practiceReviewStorage.SavePracticeReviews(
		tutorID, practiceID, practiceAttemptID, newPracticeReviews, comment, enum.Checked,
	)
	if err != nil {
		return err
	}

	return nil
}

func validatePracticeReviews(reviews []dto.NewPracticeReview) error {
	itemIDs := make(map[int64]bool, len(reviews))
	mediaIDs := make(map[int64]bool)
	for _, review := range reviews {
		if review.PracticeItemId <= 0 || itemIDs[review.PracticeItemId] || review.Score < 0 {
			return fmt.Errorf("invalid practice item or score")
		}
		itemIDs[review.PracticeItemId] = true
		for _, media := range review.MediaReviews {
			if media.PracticeAttemptAnswerMediaID <= 0 || mediaIDs[media.PracticeAttemptAnswerMediaID] {
				return fmt.Errorf("invalid or duplicate practice answer media id")
			}
			mediaIDs[media.PracticeAttemptAnswerMediaID] = true
			if media.Annotations == nil {
				continue
			}
			var annotations struct {
				Objects []struct {
					X, Y, Width, Height float64
					Points              [][]float64
				}
			}
			if err := json.Unmarshal(media.Annotations, &annotations); err != nil || annotations.Objects == nil {
				return fmt.Errorf("invalid practice media annotations")
			}
			for _, object := range annotations.Objects {
				if object.X < 0 || object.Y < 0 || object.Width < 0 || object.Height < 0 ||
					object.X+object.Width > 1 || object.Y+object.Height > 1 {
					return fmt.Errorf("invalid annotation bounds")
				}
				for _, point := range object.Points {
					if len(point) != 2 || point[0] < 0 || point[0] > 1 || point[1] < 0 || point[1] > 1 {
						return fmt.Errorf("invalid annotation point")
					}
				}
			}
		}
	}

	return nil
}
