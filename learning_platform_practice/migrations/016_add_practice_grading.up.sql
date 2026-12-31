ALTER TYPE practice_attempt_status_enum ADD VALUE IF NOT EXISTS 'GRADING';

CREATE INDEX IF NOT EXISTS practice_attempts_queue_idx
    ON practice_attempts (status, submitted_at, id);

CREATE INDEX IF NOT EXISTS practice_attempts_expiration_idx
    ON practice_attempts (expires_at, id)
    WHERE status = 'IN_PROGRESS';
