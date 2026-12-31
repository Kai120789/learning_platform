package handler

import (
	"bufio"
	"errors"
	"io"
	"learning-platform/api-gateway/internal/dto/mediaDto"
	"mime/multipart"
	"net/http"
)

const (
	answerFileLimit       = 15 << 20
	practiceItemFileLimit = 512 << 20
	materialFileLimit     = 1 << 30
)

var errInvalidUpload = errors.New("invalid multipart upload")

func uploadFiles(w http.ResponseWriter, r *http.Request, fileLimit int64) (mediaDto.NextFile, error) {
	// Allow multipart headers and keep the existing request cap for batches of answers.
	requestLimit := max(32<<20, fileLimit+(1<<20))
	if r.ContentLength > requestLimit {
		return nil, &http.MaxBytesError{Limit: requestLimit}
	}
	r.Body = http.MaxBytesReader(w, r.Body, requestLimit)
	reader, err := r.MultipartReader()
	if err != nil {
		return nil, errInvalidUpload
	}

	count := 0
	return func() (*mediaDto.UploadFile, error) {
		for {
			part, err := reader.NextPart()
			if err == io.EOF && count > 0 {
				return nil, io.EOF
			}
			if err != nil {
				return nil, errors.Join(errInvalidUpload, err)
			}
			if part.FormName() != "files" || part.FileName() == "" {
				continue
			}
			count++
			if count > 1000 {
				return nil, multipart.ErrMessageTooLarge
			}

			data := bufio.NewReader(http.MaxBytesReader(nil, part, fileLimit))
			contentType := part.Header.Get("Content-Type")
			if contentType == "" {
				sample, err := data.Peek(512)
				if err != nil && err != io.EOF {
					return nil, errors.Join(errInvalidUpload, err)
				}
				contentType = http.DetectContentType(sample)
			}

			return &mediaDto.UploadFile{
				FileName:    part.FileName(),
				ContentType: contentType,
				Data:        data,
			}, nil
		}
	}, nil
}

func uploadError(w http.ResponseWriter, err error) {
	var limit *http.MaxBytesError
	switch {
	case errors.As(err, &limit), errors.Is(err, multipart.ErrMessageTooLarge):
		http.Error(w, "upload too large", http.StatusRequestEntityTooLarge)
	case errors.Is(err, errInvalidUpload), errors.Is(err, io.ErrUnexpectedEOF):
		http.Error(w, "invalid multipart form", http.StatusBadRequest)
	default:
		http.Error(w, "failed to upload files", http.StatusInternalServerError)
	}
}
