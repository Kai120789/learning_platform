package grpc

import (
	"io"

	mediaGRPC "github.com/Kai120789/learning_platform_proto/protos/gen/go/media"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

const maxUploadSize = 1 << 30

type uploadReader struct {
	stream   mediaGRPC.Media_CreateOneStreamServer
	chunk    []byte
	size     uint64
	received uint64
}

func (r *uploadReader) Read(p []byte) (int, error) {
	if len(r.chunk) == 0 {
		msg, err := r.stream.Recv()
		if err == io.EOF && r.size != 0 && r.received != r.size {
			return 0, status.Error(codes.InvalidArgument, "file size mismatch")
		}
		if err != nil {
			return 0, err
		}
		r.chunk = msg.GetChunk()
		if len(r.chunk) == 0 {
			return 0, status.Error(codes.InvalidArgument, "expected file chunk")
		}
		r.received += uint64(len(r.chunk))
		if r.received > maxUploadSize {
			return 0, status.Error(codes.ResourceExhausted, "file too large")
		}
	}

	n := copy(p, r.chunk)
	r.chunk = r.chunk[n:]
	return n, nil
}
