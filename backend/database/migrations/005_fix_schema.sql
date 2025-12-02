ALTER TABLE students ADD COLUMN program_id INT;
ALTER TABLE students ADD CONSTRAINT fk_students_program_fix FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL;

ALTER TABLE marks CHANGE COLUMN marks_obtained obtained_marks DECIMAL(5,2) NOT NULL;
