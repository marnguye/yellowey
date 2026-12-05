CREATE TABLE events (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36),
    title TEXT NOT NULL CHECK (length(title) > 0),
    all_day INTEGER NOT NULL CHECK (all_day IN (0, 1)),
    start_date TEXT,
    end_date TEXT,
    starts_at TEXT,
    ends_at TEXT,
    location TEXT,
    description TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (
        (
            all_day = 1
            AND start_date IS NOT NULL
            AND end_date IS NOT NULL
            AND end_date > start_date
            AND starts_at IS NULL
            AND ends_at IS NULL
        )
        OR (
            all_day = 0
            AND starts_at IS NOT NULL
            AND ends_at IS NOT NULL
            AND ends_at > starts_at
            AND start_date IS NULL
            AND end_date IS NULL
        )
    )
) STRICT;
