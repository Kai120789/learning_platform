package service

import (
	"context"
	"encoding/json"
	"fmt"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
	"slices"
	"strings"
)

type PracticeAttemptService struct {
	practiceAttemptStorage PracticeAttemptStorage
	practiceBaseService    PracticeAttemptBaseService
}

type PracticeAttemptStorage interface {
	SubmitAllExpiredPracticeAttempts(ctx context.Context) (int64, error)
	AutoCheckNextPracticeAttempt(ctx context.Context, check func(dto.PracticeCheckItem) *int64) (bool, error)
	GetStudentsAttemptsCount(practiceID int64, studentIDs []int64) (map[int64]int64, error)
	StartPracticeAttempt(practiceID, studentID int64) (int64, error)
	SubmitExpiredPracticeAttempts(practiceID, studentID int64) error
	GetPracticeAttempt(practiceID, studentID int64, practiceAttemptID *int64) (*dto.PracticeAttempt, int64, error)
	SavePracticeAnswers(practiceID, studentID, practiceAttemptID, revision int64, answers []dto.PracticeAnswerData) (int64, error)
	SubmitPracticeAttempt(practiceID, studentID, practiceAttemptID, revision int64) (bool, error)
	GetMyPracticeAttempts(practiceID, studentID int64) ([]dto.PracticeAttempt, error)
	GetPendingPracticeAttempts(tutorID int64, params dto.GetWithPagination) ([]dto.PendingPracticeAttempt, int64, error)
	GetPracticeAttempts(practiceID, tutorID int64, params dto.GetWithPagination) ([]dto.PracticeAttempt, int64, error)
	GetPracticeAttemptByID(practiceID, tutorID, practiceAttemptID int64) (*dto.PracticeAttempt, error)
}

type PracticeAttemptBaseService interface {
	GetPracticeByID(practiceID, tutorID int64) (*dto.Practice, error)
}

func NewPracticeAttemptService(
	practiceAttemptStorage PracticeAttemptStorage,
	practiceBaseService PracticeAttemptBaseService,
) *PracticeAttemptService {
	return &PracticeAttemptService{
		practiceAttemptStorage: practiceAttemptStorage,
		practiceBaseService:    practiceBaseService,
	}
}

func (pat *PracticeAttemptService) GetStudentsAttemptsCount(
	practiceID int64,
	studentIDs []int64,
) (map[int64]int64, error) {
	studentAttempts, err := pat.practiceAttemptStorage.GetStudentsAttemptsCount(practiceID, studentIDs)
	if err != nil {
		return nil, err
	}

	return studentAttempts, nil
}

func (pat *PracticeAttemptService) StartPracticeAttempt(
	practiceID, studentID int64,
) (*dto.Practice, *dto.PracticeAttempt, error) {
	err := pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
	if err != nil {
		return nil, nil, err
	}

	attemptID, err := pat.practiceAttemptStorage.StartPracticeAttempt(practiceID, studentID)
	if err != nil {
		return nil, nil, err
	}
	if attemptID == 0 {
		return nil, nil, fmt.Errorf("cannot start practice attempt")
	}

	return pat.getPracticeWithAttempt(practiceID, studentID, &attemptID)
}

func (pat *PracticeAttemptService) GetCurrentPracticeAttempt(
	practiceID, studentID int64,
) (*dto.Practice, *dto.PracticeAttempt, error) {
	err := pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
	if err != nil {
		return nil, nil, err
	}

	return pat.getPracticeWithAttempt(practiceID, studentID, nil)
}

func (pat *PracticeAttemptService) SavePracticeAnswers(
	practiceID, studentID, practiceAttemptID, revision int64,
	answers []dto.PracticeAnswerData,
) (int64, error) {
	if len(answers) == 0 || revision < 1 {
		return 0, fmt.Errorf("invalid practice answers or revision")
	}

	itemIDs := make(map[int64]bool, len(answers))
	for _, answer := range answers {
		if answer.PracticeItemID <= 0 || itemIDs[answer.PracticeItemID] {
			return 0, fmt.Errorf("invalid or duplicate practice item id")
		}
		itemIDs[answer.PracticeItemID] = true
		for _, mediaID := range answer.MediaObjectIDs {
			if strings.TrimSpace(mediaID) == "" {
				return 0, fmt.Errorf("empty media object id")
			}
		}
	}

	newRevision, err := pat.practiceAttemptStorage.SavePracticeAnswers(
		practiceID, studentID, practiceAttemptID, revision, answers,
	)
	if err != nil {
		return 0, err
	}
	if newRevision == 0 {
		err = pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
		if err != nil {
			return 0, err
		}
		return 0, fmt.Errorf("practice answers were not saved")
	}

	return newRevision, nil
}

func (pat *PracticeAttemptService) SubmitPracticeAttempt(
	practiceID, studentID, practiceAttemptID, revision int64,
) (*dto.PracticeAttempt, error) {
	submitted, err := pat.practiceAttemptStorage.SubmitPracticeAttempt(
		practiceID, studentID, practiceAttemptID, revision,
	)
	if err != nil {
		return nil, err
	}
	if !submitted {
		err = pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
		if err != nil {
			return nil, err
		}
	}

	attempt, _, err := pat.practiceAttemptStorage.GetPracticeAttempt(practiceID, studentID, &practiceAttemptID)
	if err != nil {
		return nil, err
	}
	if attempt == nil || attempt.Status == enum.InProgress {
		return nil, fmt.Errorf("practice attempt was not submitted")
	}

	return attempt, nil
}

func (pat *PracticeAttemptService) GetMyPracticeAttempts(
	practiceID, studentID int64,
) ([]dto.PracticeAttempt, error) {
	err := pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
	if err != nil {
		return nil, err
	}

	return pat.practiceAttemptStorage.GetMyPracticeAttempts(practiceID, studentID)
}

func (pat *PracticeAttemptService) GetPracticeAttemptResultByID(
	practiceID, studentID, practiceAttemptID int64,
) (*dto.Practice, *dto.PracticeAttempt, error) {
	err := pat.practiceAttemptStorage.SubmitExpiredPracticeAttempts(practiceID, studentID)
	if err != nil {
		return nil, nil, err
	}

	attempt, tutorID, err := pat.practiceAttemptStorage.GetPracticeAttempt(practiceID, studentID, &practiceAttemptID)
	if err != nil {
		return nil, nil, err
	}
	if attempt == nil || attempt.Status == enum.InProgress {
		return nil, nil, fmt.Errorf("practice attempt result unavailable")
	}

	practice, err := pat.getPracticeForAttempt(practiceID, tutorID, attempt)
	if err != nil {
		return nil, nil, err
	}

	return practice, attempt, nil
}

func (pat *PracticeAttemptService) GetPendingPracticeAttempts(tutorID int64, params dto.GetWithPagination) ([]dto.PendingPracticeAttempt, int64, error) {
	practiceAttempts, count, err := pat.practiceAttemptStorage.GetPendingPracticeAttempts(tutorID, params)
	if err != nil {
		return nil, 0, err
	}

	return practiceAttempts, count, nil
}

func (pat *PracticeAttemptService) GetPracticeAttempts(
	practiceID, tutorID int64,
	params dto.GetWithPagination,
) ([]dto.PracticeAttempt, int64, error) {
	practiceAttempts, count, err := pat.practiceAttemptStorage.GetPracticeAttempts(practiceID, tutorID, params)
	if err != nil {
		return nil, 0, err
	}

	return practiceAttempts, count, nil
}

func (pat *PracticeAttemptService) GetPracticeAttemptByID(
	practiceID, tutorID, practiceAttemptID int64,
) (*dto.PracticeAttempt, error) {
	practiceAttempt, err := pat.practiceAttemptStorage.GetPracticeAttemptByID(practiceID, tutorID, practiceAttemptID)
	if err != nil {
		return nil, err
	}

	return practiceAttempt, nil
}

func (pat *PracticeAttemptService) getPracticeWithAttempt(
	practiceID, studentID int64,
	practiceAttemptID *int64,
) (*dto.Practice, *dto.PracticeAttempt, error) {
	attempt, tutorID, err := pat.practiceAttemptStorage.GetPracticeAttempt(practiceID, studentID, practiceAttemptID)
	if err != nil {
		return nil, nil, err
	}
	if attempt == nil || attempt.Status != enum.InProgress {
		return nil, nil, fmt.Errorf("no active practice attempt")
	}

	practice, err := pat.getPracticeForAttempt(practiceID, tutorID, attempt)
	if err != nil {
		return nil, nil, err
	}

	return practice, attempt, nil
}

func (pat *PracticeAttemptService) getPracticeForAttempt(
	practiceID, tutorID int64,
	attempt *dto.PracticeAttempt,
) (*dto.Practice, error) {
	practice, err := pat.practiceBaseService.GetPracticeByID(practiceID, tutorID)
	if err != nil {
		return nil, err
	}

	items := make(map[int64]dto.PracticeItem, len(practice.PracticeItems))
	for _, item := range practice.PracticeItems {
		items[item.ID] = item
	}

	showAnswers := attempt.Status == enum.Checked && practice.PracticeSettings.ShowAnswers
	studentPractice := *practice
	studentPractice.PracticeItems = make([]dto.PracticeItem, 0, len(attempt.QuestionsOrder))
	for index, itemID := range attempt.QuestionsOrder {
		item, ok := items[itemID]
		if !ok {
			return nil, fmt.Errorf("practice item not found")
		}

		item.SerialNumber = int64(index + 1)
		item.Content, err = studentItemContent(item, showAnswers)
		if err != nil {
			return nil, err
		}
		studentPractice.PracticeItems = append(studentPractice.PracticeItems, item)
	}

	return &studentPractice, nil
}

// В content преподавателя есть ключи ответов, включая порядок элементов и пары.
func studentItemContent(item dto.PracticeItem, showAnswers bool) (json.RawMessage, error) {
	var content struct {
		Text            string
		Options         []string
		Correct         json.RawMessage
		Answer          json.RawMessage
		Pairs           [][]string
		GapAlternatives [][]string
	}
	if err := json.Unmarshal(item.Content, &content); err != nil {
		return nil, err
	}

	res := map[string]any{"text": content.Text}
	switch item.Type {
	case enum.SelectOne, enum.SelectMany:
		res["options"] = content.Options
		if showAnswers && content.Correct != nil {
			res["correct"] = content.Correct
		}
	case enum.TextInput, enum.NumberInput:
		if showAnswers && content.Answer != nil {
			res["answer"] = content.Answer
		}
	case enum.Ordering:
		if !showAnswers {
			slices.Sort(content.Options)
		}
		res["options"] = content.Options
	case enum.Matching:
		var left, right []string
		for _, pair := range content.Pairs {
			if len(pair) != 2 {
				return nil, fmt.Errorf("invalid matching pair")
			}
			left = append(left, pair[0])
			right = append(right, pair[1])
		}
		slices.Sort(right)
		res["left"], res["right"] = left, right
	case enum.FillGapsSelect:
		var gapOptions [][]string
		for index, pair := range content.Pairs {
			if len(pair) == 0 {
				return nil, fmt.Errorf("invalid gap options")
			}
			options := []string{pair[0]}
			if index < len(content.GapAlternatives) {
				options = append(options, content.GapAlternatives[index]...)
			} else if len(pair) > 1 {
				for _, option := range strings.Split(pair[1], ",") {
					options = append(options, strings.TrimSpace(option))
				}
			}
			slices.Sort(options)
			gapOptions = append(gapOptions, options)
		}
		res["gapOptions"] = gapOptions
	}

	if showAnswers && (item.Type == enum.Matching || item.Type == enum.FillGapsInput || item.Type == enum.FillGapsSelect) {
		res["pairs"] = content.Pairs
	}

	return json.Marshal(res)
}
