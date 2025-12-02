-- Migration: Comprehensive Schema Update
-- Description: Updates schema to match detailed user requirements including Faculties/Programs split, Teacher details, and Marks table updates.

-- 1. Create Faculties Table (Science and Technology, Management)
CREATE TABLE IF NOT EXISTS faculties_new (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create Programs Table (BE Computer, BE Civil, BBA, BCA)
CREATE TABLE IF NOT EXISTS programs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id INT NOT NULL,
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (faculty_id) REFERENCES faculties_new(id) ON DELETE CASCADE
);

-- 3. Update Teachers Table
-- Add new columns if they don't exist. We use a stored procedure to handle idempotency for column additions in MySQL < 8.0.19 or just simple ALTERs if we assume they don't exist or ignore errors.
-- Since this is a migration, we'll try to be safe.

-- Teachers table already updated in previous steps/migrations
-- ALTER TABLE teachers ADD COLUMN email VARCHAR(255);
-- ALTER TABLE teachers ADD COLUMN contact_no VARCHAR(50);
-- ALTER TABLE teachers ADD COLUMN status VARCHAR(50) DEFAULT 'active';
-- temporary_address, permanent_address, qualifications already added in previous migration (003)

-- 4. Update Students Table
-- We need to link to programs instead of the old 'faculty' string column.
ALTER TABLE students ADD COLUMN program_id INT;
ALTER TABLE students ADD COLUMN batch VARCHAR(50);
-- We will drop the old 'faculty' column later or keep it for now to avoid data loss until migration is verified.
-- Add FK constraint
ALTER TABLE students ADD CONSTRAINT fk_students_program FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL;

-- 5. Create Student Semesters Table (Tracking student status per semester)
CREATE TABLE IF NOT EXISTS student_semesters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    semester INT NOT NULL,
    status VARCHAR(50) DEFAULT 'active', -- e.g., 'active', 'completed', 'dropped'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY unique_student_semester (student_id, semester)
);

-- 6. Update Teacher Subjects Table
-- User requested denormalized fields: teacher_name, subject_name, student_batch, student_program, student_semester
ALTER TABLE teacher_subjects ADD COLUMN teacher_name VARCHAR(255);
ALTER TABLE teacher_subjects ADD COLUMN subject_name VARCHAR(255);
ALTER TABLE teacher_subjects ADD COLUMN student_batch VARCHAR(50);
ALTER TABLE teacher_subjects ADD COLUMN student_program_id INT;
ALTER TABLE teacher_subjects ADD COLUMN student_semester INT;

ALTER TABLE teacher_subjects ADD CONSTRAINT fk_ts_program FOREIGN KEY (student_program_id) REFERENCES programs(id) ON DELETE SET NULL;

-- 7. Update Marks Table
-- Rename columns (MySQL 8.0+ supports RENAME COLUMN, older versions need CHANGE)
-- We'll assume MySQL 8.0+ or MariaDB 10.5+ for RENAME, otherwise use CHANGE
-- To be safe and compatible, we'll check if columns exist before renaming (logic handled by application or just run blindly if we know state).
-- Given the environment, we'll try standard ALTER.

-- Check if 'marks_obtained' exists, if so rename to 'obtained_marks'
-- Note: SQL doesn't support "IF EXISTS" for column renaming directly in standard syntax easily without procedures.
-- We will assume the previous schema state.
ALTER TABLE marks CHANGE COLUMN marks_obtained obtained_marks DECIMAL(5,2) NOT NULL;
ALTER TABLE marks CHANGE COLUMN out_of full_marks DECIMAL(5,2) NOT NULL;
ALTER TABLE marks ADD COLUMN pass_marks DECIMAL(5,2) NOT NULL DEFAULT 40.00;

-- 8. Seed Data for Faculties and Programs
-- Insert Faculties
INSERT IGNORE INTO faculties_new (name) VALUES ('Science and Technology'), ('Management');

-- Insert Programs
-- Get IDs for faculties (assuming standard IDs 1 and 2 if fresh, but better to subquery)
INSERT IGNORE INTO programs (faculty_id, name) 
SELECT id, 'BE Computer' FROM faculties_new WHERE name = 'Science and Technology';

INSERT IGNORE INTO programs (faculty_id, name) 
SELECT id, 'BE Civil' FROM faculties_new WHERE name = 'Science and Technology';

INSERT IGNORE INTO programs (faculty_id, name) 
SELECT id, 'BCA' FROM faculties_new WHERE name = 'Science and Technology';

INSERT IGNORE INTO programs (faculty_id, name) 
SELECT id, 'BBA' FROM faculties_new WHERE name = 'Management';

-- 9. Migrate existing students (Best effort)
-- If students have 'faculty' column with values like 'BE Computer', map them to program_id
UPDATE students s
JOIN programs p ON s.faculty = p.name
SET s.program_id = p.id
WHERE s.program_id IS NULL;

-- 10. Cleanup
-- Rename old faculties table to avoid confusion if needed, or just leave it.
-- RENAME TABLE faculties TO faculties_old;
-- RENAME TABLE faculties_new TO faculties; 
-- For now, we keep faculties_new as the new source of truth for "Faculties" (Sci&Tech, Mgmt) and programs for the courses.
-- The user asked for "Faculty table (id, Science and technology or management)" and "Program table".
-- So we should probably swap the names if we want to be strict, but 'faculties_new' is safer for migration.
-- Let's do the swap to match user terminology strictly.

DROP TABLE IF EXISTS faculties_backup;
-- RENAME TABLE faculties TO faculties_backup; -- The old faculties table contained 'BE Computer' etc.
-- RENAME TABLE faculties_new TO faculties; -- Now contains 'Science and Technology', 'Management'

-- However, renaming tables can break existing FKs if not careful. 
-- The old 'faculties' table is referenced by 'faculty_subjects'.
-- We need to handle 'faculty_subjects' too? User didn't explicitly mention 'faculty_subjects' changes but implied structure change.
-- Let's leave the old 'faculties' table as is for a moment to prevent breaking the app completely before code update, 
-- BUT we will start using 'faculties_new' (aliased as 'faculties' in our minds) and 'programs'.
-- actually, to be clean, let's just use the new tables and update code to point to them.
