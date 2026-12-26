CREATE TABLE IF NOT EXISTS practice_item_medias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_item_id BIGINT NOT NULL REFERENCES practice_items(id) ON DELETE CASCADE,
    media_object_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE (practice_item_id, media_object_id)
);