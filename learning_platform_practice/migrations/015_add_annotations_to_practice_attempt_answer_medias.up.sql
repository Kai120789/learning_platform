ALTER TABLE practice_attempt_answer_medias
    ADD COLUMN annotations JSONB,
    ADD CONSTRAINT practice_attempt_answer_medias_annotations_object
        CHECK (jsonb_typeof(annotations) = 'object');
