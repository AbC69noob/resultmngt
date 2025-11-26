-- Add Faculty tables for semester-subject mapping

-- Create faculties table
CREATE TABLE IF NOT EXISTS faculties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create faculty_subjects junction table
CREATE TABLE IF NOT EXISTS faculty_subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    faculty_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    semester INTEGER NOT NULL,
    FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE(faculty_id, subject_id, semester)
);

-- Insert default faculties
INSERT OR IGNORE INTO faculties (name, description) VALUES
('BE Computer', 'Bachelor of Engineering in Computer Science'),
('BE Civil', 'Bachelor of Engineering in Civil Engineering'),
('BCA', 'Bachelor of Computer Applications'),
('BBA', 'Bachelor of Business Administration');

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_faculty_subjects_faculty ON faculty_subjects(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_subjects_subject ON faculty_subjects(subject_id);
CREATE INDEX IF NOT EXISTS idx_faculty_subjects_semester ON faculty_subjects(semester);
