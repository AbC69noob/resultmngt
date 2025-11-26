-- Rename class to faculty, add semester, drop section
-- SQLite doesn't support ALTER COLUMN, so we need to recreate the table

-- Create new table with updated schema
CREATE TABLE IF NOT EXISTS students_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    roll_no TEXT UNIQUE NOT NULL,
    faculty TEXT NOT NULL,
    semester INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Copy data from old table (map class -> faculty, drop section)
INSERT INTO students_new (id, user_id, name, roll_no, faculty, semester, created_at)
SELECT id, user_id, name, roll_no, 
       COALESCE(course, class, 'BE Computer') as faculty,
       COALESCE(CAST(semester AS INTEGER), 1) as semester,
       created_at
FROM students;

-- Drop old table
DROP TABLE students;

-- Rename new table
ALTER TABLE students_new RENAME TO students;
