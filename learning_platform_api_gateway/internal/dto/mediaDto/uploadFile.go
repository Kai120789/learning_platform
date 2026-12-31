package mediaDto

import "io"

type UploadFile struct {
	FileName    string
	ContentType string
	Data        io.Reader
}

// Each multipart file must be consumed before requesting the next one.
type NextFile func() (*UploadFile, error)

type UploadedFile struct {
	FileMetadata
	ObjectID string
}
