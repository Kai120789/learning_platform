package practiceDto

import "encoding/json"

type UpdatePractice struct {
	Title            *string `json:"title"`
	Description      *string `json:"description"`
	SubjectID        *int64  `json:"subject_id"`
	ClearSubject     bool    `json:"-"`
	ClearDescription bool    `json:"-"`
}

// PATCH distinguishes a missing field from an explicit null.
func (req *UpdatePractice) UnmarshalJSON(data []byte) error {
	type fields UpdatePractice
	var values fields
	if err := json.Unmarshal(data, &values); err != nil {
		return err
	}
	var present map[string]json.RawMessage
	if err := json.Unmarshal(data, &present); err != nil {
		return err
	}
	*req = UpdatePractice(values)
	req.ClearSubject = present["subject_id"] != nil && req.SubjectID == nil
	req.ClearDescription = present["description"] != nil && req.Description == nil
	return nil
}
