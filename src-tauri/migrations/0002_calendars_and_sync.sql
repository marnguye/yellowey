CREATE TABLE accounts (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    provider TEXT NOT NULL CHECK (provider IN ('google')),
    provider_subject TEXT NOT NULL,
    email TEXT NOT NULL,
    display_name TEXT,
    status TEXT NOT NULL CHECK (status IN ('connected', 'offline', 'attention', 'revoked')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (provider, provider_subject)
) STRICT;

CREATE TABLE calendars (
    id TEXT NOT NULL PRIMARY KEY,
    account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE,
    provider_calendar_id TEXT,
    source TEXT NOT NULL CHECK (source IN ('local', 'google')),
    name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
    color TEXT NOT NULL CHECK (length(color) BETWEEN 1 AND 32),
    access_level TEXT NOT NULL CHECK (access_level IN ('owner', 'writer', 'reader', 'freeBusyReader')),
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
    sync_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sync_enabled IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK ((source = 'local' AND account_id IS NULL AND provider_calendar_id IS NULL) OR
           (source = 'google' AND account_id IS NOT NULL AND provider_calendar_id IS NOT NULL)),
    UNIQUE (account_id, provider_calendar_id)
) STRICT;

INSERT INTO calendars (
    id, source, name, color, access_level, is_default, created_at, updated_at
) VALUES (
    'local-personal', 'local', 'Personal', '#64748b', 'owner', 1,
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
);
CREATE UNIQUE INDEX one_default_calendar ON calendars(is_default) WHERE is_default = 1;

CREATE TABLE events_v2 (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(title) > 0),
    all_day INTEGER NOT NULL CHECK (all_day IN (0, 1)),
    start_date TEXT,
    end_date TEXT,
    starts_at TEXT,
    ends_at TEXT,
    location TEXT,
    description TEXT,
    recurrence TEXT,
    provider_data TEXT,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (
        (all_day = 1 AND start_date IS NOT NULL AND end_date IS NOT NULL
         AND end_date > start_date AND starts_at IS NULL AND ends_at IS NULL)
        OR
        (all_day = 0 AND starts_at IS NOT NULL AND ends_at IS NOT NULL
         AND ends_at > starts_at AND start_date IS NULL AND end_date IS NULL)
    )
) STRICT;

INSERT INTO events_v2 (
    id, calendar_id, title, all_day, start_date, end_date, starts_at, ends_at,
    location, description, created_at, updated_at
)
SELECT id, 'local-personal', title, all_day, start_date, end_date, starts_at, ends_at,
       location, description, created_at, updated_at FROM events;

DROP TABLE events;
ALTER TABLE events_v2 RENAME TO events;
CREATE INDEX events_calendar_start_date ON events(calendar_id, start_date, end_date);
CREATE INDEX events_calendar_starts_at ON events(calendar_id, starts_at, ends_at);

CREATE TABLE external_event_links (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    provider_event_id TEXT NOT NULL,
    etag TEXT,
    provider_payload TEXT NOT NULL,
    UNIQUE (account_id, calendar_id, provider_event_id),
    UNIQUE (event_id)
) STRICT;

CREATE TABLE calendar_sync_state (
    calendar_id TEXT NOT NULL PRIMARY KEY REFERENCES calendars(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    sync_token TEXT,
    last_success_at TEXT,
    last_error_code TEXT,
    retry_after TEXT,
    generation INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE sync_outbox (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    event_id TEXT NOT NULL,
    operation TEXT NOT NULL CHECK (operation IN ('create', 'update', 'delete')),
    base_etag TEXT,
    mutation TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'retry', 'conflict', 'failed')),
    attempt_count INTEGER NOT NULL DEFAULT 0,
    retry_after TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX sync_outbox_order ON sync_outbox(account_id, calendar_id, event_id, created_at);

CREATE TABLE sync_conflicts (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    event_id TEXT NOT NULL,
    base_value TEXT,
    local_value TEXT NOT NULL,
    remote_value TEXT,
    remote_etag TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (account_id, calendar_id, event_id)
) STRICT;
