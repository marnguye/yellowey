CREATE TABLE sync_outbox_v2 (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    event_id TEXT NOT NULL,
    operation TEXT NOT NULL CHECK (operation IN ('create', 'update', 'delete')),
    base_etag TEXT,
    mutation TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'retry', 'processing', 'conflict', 'failed')),
    attempt_count INTEGER NOT NULL DEFAULT 0,
    retry_after TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
) STRICT;
INSERT INTO sync_outbox_v2 SELECT * FROM sync_outbox;
DROP TABLE sync_outbox;
ALTER TABLE sync_outbox_v2 RENAME TO sync_outbox;
CREATE INDEX sync_outbox_order ON sync_outbox(account_id, calendar_id, event_id, created_at);
