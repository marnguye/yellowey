ALTER TABLE calendar_sync_state
ADD COLUMN last_attempt_at TEXT;

ALTER TABLE calendar_sync_state
ADD COLUMN failure_count INTEGER NOT NULL DEFAULT 0;
