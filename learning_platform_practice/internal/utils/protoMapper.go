package utils

import (
	"bytes"
	"encoding/json"
	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/types/known/structpb"
	"google.golang.org/protobuf/types/known/timestamppb"
	"time"
)

func StructToRawMessage(s *structpb.Struct) (json.RawMessage, error) {
	if s == nil {
		return json.RawMessage("null"), nil
	}

	b, err := protojson.Marshal(s)
	if err != nil {
		return nil, err
	}

	return b, nil
}

func RawMessageToStruct(raw json.RawMessage) (*structpb.Struct, error) {
	if len(raw) == 0 || bytes.Equal(bytes.TrimSpace(raw), []byte("null")) {
		return nil, nil
	}

	var s structpb.Struct
	if err := protojson.Unmarshal(raw, &s); err != nil {
		return nil, err
	}

	return &s, nil
}

func TimeToProto(val *time.Time) *timestamppb.Timestamp {
	if val == nil {
		return nil
	}

	return timestamppb.New(*val)
}
