-- Migration: Cleanup Faculty Tables
-- Description: Consolidates faculty tables by removing the redundant 'faculties' table and renaming 'faculties_new' to 'faculties'.
-- Also updates 'faculty_subjects' to reference 'programs' instead of the old 'faculties' table.

-- 1. Drop faculty_subjects first because it references the old faculties table
DROP TABLE IF EXISTS faculty_subjects;

-- 2. Drop the old faculties table (it's redundant with programs)
DROP TABLE IF EXISTS faculties;

-- 3. Rename faculties_new to faculties
-- Check if faculties_new exists before renaming to avoid errors if run multiple times
-- (MySQL doesn't support IF EXISTS in RENAME TABLE directly, but we assume the state based on previous migrations)
RENAME TABLE faculties_new TO faculties;

-- 4. Recreate faculty_subjects table
-- We need to change the column name from faculty_id to program_id to be clear it links to programs
-- And update the foreign key

CREATE TABLE faculty_subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    program_id INT NOT NULL,
    subject_id INT NOT NULL,
    semester INT NOT NULL,
    FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE KEY unique_program_subject_semester (program_id, subject_id, semester)
);
