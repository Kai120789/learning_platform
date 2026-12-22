package enum

type MediaType string

const (
	Image MediaType = "IMAGE"
	Video MediaType = "VIDEO"
	Audio MediaType = "AUDIO"
	File  MediaType = "FILE"
)
