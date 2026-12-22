CREATE TABLE IF NOT EXISTS practice_settings (
    practice_id BIGINT PRIMARY KEY REFERENCES practices(id) ON DELETE CASCADE,
    max_attempts BIGINT,
    attempt_duration_min BIGINT,
    shuffle_questions BOOLEAN DEFAULT false NOT NULL,
    show_result BOOLEAN DEFAULT false NOT NULL,
    show_answers BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);