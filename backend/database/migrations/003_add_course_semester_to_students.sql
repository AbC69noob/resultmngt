-- Add course and semester columns to students table
-- Note: SQLite doesn't support IF NOT EXISTS for ALTER TABLE, so this will fail silently if columns exist
-- This is expected behavior after first run
BEGIN;
  ALTER TABLE students ADD COLUMN course TEXT DEFAULT NULL;
COMMIT;

BEGIN;
  ALTER TABLE students ADD COLUMN semester TEXT DEFAULT NULL;
COMMIT;
