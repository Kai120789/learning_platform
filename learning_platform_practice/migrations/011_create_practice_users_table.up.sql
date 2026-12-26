CREATE TABLE IF NOT EXISTS practice_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_id BIGINT NOT NULL REFERENCES practices(id) ON DELETE RESTRICT,
    user_id BIGINT NOT NULL,
    additional_attempts BIGINT DEFAULT 0 NOT NULL,
    access_end_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    UNIQUE (practice_id, user_id),
    CHECK (additional_attempts >= 0)
);