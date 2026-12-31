ALTER TABLE practices
    ADD COLUMN subject_id BIGINT CHECK (subject_id > 0);

ALTER TABLE practice_templates
    ADD COLUMN subject_id BIGINT CHECK (subject_id > 0);
