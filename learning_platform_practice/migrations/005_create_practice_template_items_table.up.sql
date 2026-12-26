CREATE TABLE IF NOT EXISTS practice_template_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_template_id BIGINT NOT NULL REFERENCES practice_templates(id) ON DELETE CASCADE,
    serial_number BIGINT NOT NULL,
    type practice_item_type_enum NOT NULL,
    grading_type grading_type_enum NOT NULL,
    max_score BIGINT,
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    UNIQUE (practice_template_id, serial_number) DEFERRABLE INITIALLY IMMEDIATE,
    CHECK (serial_number > 0),
    CHECK (jsonb_typeof(content) = 'object')
);