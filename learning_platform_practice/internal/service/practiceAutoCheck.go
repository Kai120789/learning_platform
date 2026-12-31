package service

import (
	"context"
	"encoding/json"
	"learning-platform/practice/internal/dto"
	"learning-platform/practice/internal/models/enum"
	"math/big"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

func (pat *PracticeAttemptService) SubmitAllExpiredPracticeAttempts(ctx context.Context) (int64, error) {
	count, err := pat.practiceAttemptStorage.SubmitAllExpiredPracticeAttempts(ctx)
	if err != nil {
		return 0, err
	}
	return count, nil
}

func (pat *PracticeAttemptService) AutoCheckNextPracticeAttempt(ctx context.Context) (bool, error) {
	processed, err := pat.practiceAttemptStorage.AutoCheckNextPracticeAttempt(ctx, checkPracticeAnswer)
	if err != nil {
		return false, err
	}
	return processed, nil
}

// Не допускаем преобразования null в индекс первого варианта.
type optionIndex int

func (i *optionIndex) UnmarshalJSON(data []byte) error {
	value, err := strconv.Atoi(string(data))
	if err != nil {
		return err
	}
	*i = optionIndex(value)
	return nil
}

type practiceKey struct {
	Text    string
	Answer  json.RawMessage
	Correct []optionIndex
	Options []string
	Pairs   [][]string
	Grading struct {
		OrderSensitive bool `json:"order_sensitive"`
	}
}

type practiceResponse struct {
	Value    json.RawMessage
	Selected []optionIndex
	Order    []string
	Pairs    [][]string
	Gaps     []string
}

// nil оставляет ответ преподавателю. Ошибка в ключе не должна обнулять оценку ученика.
func checkPracticeAnswer(item dto.PracticeCheckItem) *int64 {
	var zero int64
	var answer practiceResponse
	if len(item.Answer) == 0 {
		return &zero
	}
	if json.Unmarshal(item.Answer, &answer) != nil {
		return nil
	}
	if item.GradingType != enum.Auto || item.Type == enum.OpenAnswer || item.Type == enum.AudioAnswer {
		if item.HasMedia || len(answer.Selected) > 0 || len(answer.Order) > 0 ||
			strings.TrimSpace(answerString(answer.Value)) != "" {
			return nil
		}
		for _, value := range answer.Gaps {
			if strings.TrimSpace(value) != "" {
				return nil
			}
		}
		for _, pair := range answer.Pairs {
			if len(pair) > 1 && strings.TrimSpace(pair[1]) != "" {
				return nil
			}
		}
		return &zero
	}

	var key practiceKey
	if json.Unmarshal(item.Content, &key) != nil || item.MaxScore == nil || *item.MaxScore < 0 {
		return nil
	}
	var correct bool
	switch item.Type {
	case enum.SelectOne, enum.SelectMany:
		if len(key.Correct) == 0 || (item.Type == enum.SelectOne && len(key.Correct) != 1) {
			return nil
		}
		seen := make(map[optionIndex]bool)
		for _, i := range key.Correct {
			if i < 0 || int(i) >= len(key.Options) || seen[i] || strings.TrimSpace(key.Options[i]) == "" {
				return nil
			}
			seen[i] = true
		}
		if !key.Grading.OrderSensitive {
			slices.Sort(key.Correct)
			slices.Sort(answer.Selected)
		}
		correct = slices.Equal(key.Correct, answer.Selected)
	case enum.TextInput:
		expected := strings.TrimSpace(answerString(key.Answer))
		if expected == "" {
			return nil
		}
		correct = expected == strings.TrimSpace(answerString(answer.Value))
	case enum.NumberInput:
		expected := decimalValue(key.Answer)
		if expected == nil {
			return nil
		}
		actual := decimalValue(answer.Value)
		correct = actual != nil && expected.Cmp(actual) == 0
	case enum.Ordering:
		if len(key.Options) < 2 {
			return nil
		}
		correct = slices.Equal(key.Options, answer.Order)
	case enum.Matching:
		if len(key.Pairs) == 0 {
			return nil
		}
		correct = len(key.Pairs) == len(answer.Pairs)
		for i, pair := range key.Pairs {
			if len(pair) != 2 || pair[0] == "" || pair[1] == "" {
				return nil
			}
			correct = correct && slices.Equal(pair, answer.Pairs[i])
		}
	case enum.FillGapsInput, enum.FillGapsSelect:
		if len(key.Pairs) == 0 || strings.Count(key.Text, "___") != len(key.Pairs) {
			return nil
		}
		correct = len(key.Pairs) == len(answer.Gaps)
		for i, pair := range key.Pairs {
			if len(pair) == 0 || strings.TrimSpace(pair[0]) == "" {
				return nil
			}
			correct = correct && strings.TrimSpace(pair[0]) == strings.TrimSpace(answer.Gaps[i])
		}
	default:
		return nil
	}
	if correct {
		return item.MaxScore
	}
	return &zero
}

func answerString(value json.RawMessage) string {
	if len(value) == 0 || string(value) == "null" {
		return ""
	}
	if value[0] != '"' {
		return string(value)
	}
	var text string
	if json.Unmarshal(value, &text) != nil {
		return ""
	}
	return text
}

var decimalPattern = regexp.MustCompile("^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$")

func decimalValue(raw json.RawMessage) *big.Rat {
	value := strings.ReplaceAll(strings.TrimSpace(answerString(raw)), ",", ".")
	if len(value) > 512 || !decimalPattern.MatchString(value) {
		return nil
	}
	result, ok := new(big.Rat).SetString(value)
	if !ok {
		return nil
	}
	return result
}
