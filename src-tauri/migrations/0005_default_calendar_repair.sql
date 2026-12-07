INSERT OR IGNORE INTO calendars (
    id, source, name, color, access_level, is_default, created_at, updated_at
)
VALUES (
    'local-personal', 'local', 'Personal', '#64748b', 'owner', 0,
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
);

UPDATE calendars
SET access_level = 'owner'
WHERE id = 'local-personal' AND source = 'local' AND access_level NOT IN ('owner', 'writer');

CREATE TEMP TABLE migration_0005_default_choice (id TEXT PRIMARY KEY);
INSERT INTO migration_0005_default_choice
SELECT id
FROM calendars
WHERE is_default = 1 AND access_level IN ('owner', 'writer')
ORDER BY CASE WHEN source = 'google' THEN 0 ELSE 1 END, id
LIMIT 1;

UPDATE calendars SET is_default = 0;
UPDATE calendars
SET is_default = 1
WHERE id = (SELECT id FROM migration_0005_default_choice);

UPDATE calendars
SET is_default = 1
WHERE id = 'local-personal'
  AND NOT EXISTS (
      SELECT 1 FROM calendars WHERE is_default = 1 AND access_level IN ('owner', 'writer')
  );

DROP TABLE migration_0005_default_choice;
CREATE UNIQUE INDEX IF NOT EXISTS one_default_calendar
ON calendars(is_default) WHERE is_default = 1;
