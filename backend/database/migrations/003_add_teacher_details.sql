-- Add details to teachers table
ALTER TABLE teachers ADD COLUMN temporary_address TEXT;
ALTER TABLE teachers ADD COLUMN permanent_address TEXT;
ALTER TABLE teachers ADD COLUMN qualifications TEXT;
ALTER TABLE teachers ADD COLUMN dob DATE;
