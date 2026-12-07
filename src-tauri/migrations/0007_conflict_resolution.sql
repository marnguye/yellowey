ALTER TABLE sync_conflicts
ADD COLUMN resolution_status TEXT NOT NULL DEFAULT 'open'
CHECK (resolution_status IN ('open', 'queued', 'failed'));

ALTER TABLE sync_conflicts
ADD COLUMN resolution_event_id TEXT REFERENCES events(id) ON DELETE CASCADE;

CREATE INDEX sync_conflicts_account_state
ON sync_conflicts(account_id, resolution_status, updated_at);
