ALTER TABLE sync_conflicts
ADD COLUMN revision TEXT NOT NULL DEFAULT '';

UPDATE sync_conflicts SET revision = id WHERE revision = '';
