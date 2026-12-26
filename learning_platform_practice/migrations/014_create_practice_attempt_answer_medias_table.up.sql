CREATE TABLE IF NOT EXISTS practice_attempt_answer_medias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_attempt_answer_id BIGINT NOT NULL REFERENCES practice_attempt_answers(id) ON DELETE CASCADE,
    media_object_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE (practice_attempt_answer_id, media_object_id)
);