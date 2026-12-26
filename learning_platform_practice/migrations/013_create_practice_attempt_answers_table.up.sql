CREATE TABLE IF NOT EXISTS practice_attempt_answers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_item_id BIGINT NOT NULL REFERENCES practice_items(id) ON DELETE RESTRICT,
    practice_attempt_id BIGINT NOT NULL REFERENCES practice_attempts(id) ON DELETE CASCADE,
    answer JSONB NOT NULL,
    score BIGINT,
    review_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    UNIQUE (practice_attempt_id, practice_item_id),
    CHECK (jsonb_typeof(answer) = 'object')
);