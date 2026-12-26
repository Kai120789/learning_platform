CREATE TABLE IF NOT EXISTS practice_attempts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_user_id BIGINT REFERENCES practice_users(id) ON DELETE SET NULL,
    status practice_attempt_status_enum DEFAULT 'IN_PROGRESS' NOT NULL,
    attempt_number BIGINT DEFAULT 1 NOT NULL,
    score BIGINT,
    questions_order BIGINT[],
    submitted_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    expires_at TIMESTAMPTZ,
    checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    comment TEXT,
    revision BIGINT DEFAULT 1 NOT NULL,

    UNIQUE (practice_user_id, attempt_number),
    CHECK (revision > 0),
    CHECK (attempt_number > 0)
);