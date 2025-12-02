import db, { dbReady } from './database/db.js';

const analyzeDatabase = async () => {
    try {
        console.log('Waiting for database connection...');
        await dbReady;
        console.log('Database connected. Starting analysis based on actual schema...\n');

        const issues = [];

        // 1. Check for Orphaned Users (Role = student but no student record)
        const orphanedStudents = await db.all(`
      SELECT u.id, u.username, u.email 
      FROM users u 
      LEFT JOIN students s ON u.id = s.user_id 
      WHERE u.role = 'student' AND s.id IS NULL
    `);
        if (orphanedStudents.length > 0) {
            issues.push({
                type: 'Orphaned Users (Student)',
                description: 'Users with role "student" but no record in "students" table',
                count: orphanedStudents.length,
                details: orphanedStudents
            });
        }

        // 2. Check for Orphaned Users (Role = teacher but no teacher record)
        const orphanedTeachers = await db.all(`
      SELECT u.id, u.username, u.email 
      FROM users u 
      LEFT JOIN teachers t ON u.id = t.user_id 
      WHERE u.role = 'teacher' AND t.id IS NULL
    `);
        if (orphanedTeachers.length > 0) {
            issues.push({
                type: 'Orphaned Users (Teacher)',
                description: 'Users with role "teacher" but no record in "teachers" table',
                count: orphanedTeachers.length,
                details: orphanedTeachers
            });
        }

        // 3. Check for Orphaned Students (user_id not in users)
        const invalidStudentUsers = await db.all(`
      SELECT s.id, s.name, s.user_id 
      FROM students s 
      LEFT JOIN users u ON s.user_id = u.id 
      WHERE u.id IS NULL
    `);
        if (invalidStudentUsers.length > 0) {
            issues.push({
                type: 'Invalid Student Records',
                description: 'Students pointing to non-existent user_id',
                count: invalidStudentUsers.length,
                details: invalidStudentUsers
            });
        }

        // 4. Check for Students with Invalid Faculty (faculty name not in faculties table)
        const invalidStudentFaculties = await db.all(`
      SELECT s.id, s.name, s.faculty 
      FROM students s 
      LEFT JOIN faculties f ON s.faculty = f.name 
      WHERE f.id IS NULL
    `);
        if (invalidStudentFaculties.length > 0) {
            issues.push({
                type: 'Invalid Student Faculty',
                description: 'Students with faculty name that does not exist in "faculties" table',
                count: invalidStudentFaculties.length,
                details: invalidStudentFaculties
            });
        }

        // 5. Check for Students with Invalid Program ID
        // Note: students table has program_id
        const invalidStudentPrograms = await db.all(`
      SELECT s.id, s.name, s.program_id 
      FROM students s 
      LEFT JOIN programs p ON s.program_id = p.id 
      WHERE s.program_id IS NOT NULL AND p.id IS NULL
    `);
        if (invalidStudentPrograms.length > 0) {
            issues.push({
                type: 'Invalid Student Program',
                description: 'Students referencing non-existent program_id',
                count: invalidStudentPrograms.length,
                details: invalidStudentPrograms
            });
        }

        // 6. Check for Marks with Invalid References
        // marks table: student_id, subject_id, user_id, term_id, entry_by
        const invalidMarksStudent = await db.all(`
      SELECT m.id, m.student_id 
      FROM marks m 
      LEFT JOIN students s ON m.student_id = s.id 
      WHERE s.id IS NULL
    `);
        if (invalidMarksStudent.length > 0) {
            issues.push({
                type: 'Invalid Marks (Student)',
                description: 'Marks referencing non-existent student_id',
                count: invalidMarksStudent.length,
                details: invalidMarksStudent
            });
        }

        const invalidMarksSubject = await db.all(`
      SELECT m.id, m.subject_id 
      FROM marks m 
      LEFT JOIN subjects s ON m.subject_id = s.id 
      WHERE s.id IS NULL
    `);
        if (invalidMarksSubject.length > 0) {
            issues.push({
                type: 'Invalid Marks (Subject)',
                description: 'Marks referencing non-existent subject_id',
                count: invalidMarksSubject.length,
                details: invalidMarksSubject
            });
        }

        // Check user_id in marks (assuming it refers to users table, possibly the teacher who taught it or the student? usually marks don't link to user_id directly if student_id is there, unless it's the teacher user_id)
        // Let's assume user_id in marks refers to users table
        const invalidMarksUser = await db.all(`
      SELECT m.id, m.user_id 
      FROM marks m 
      LEFT JOIN users u ON m.user_id = u.id 
      WHERE m.user_id IS NOT NULL AND u.id IS NULL
    `);
        if (invalidMarksUser.length > 0) {
            issues.push({
                type: 'Invalid Marks (User)',
                description: 'Marks referencing non-existent user_id',
                count: invalidMarksUser.length,
                details: invalidMarksUser
            });
        }

        // Check entry_by in marks
        const invalidMarksEntryBy = await db.all(`
      SELECT m.id, m.entry_by 
      FROM marks m 
      LEFT JOIN users u ON m.entry_by = u.id 
      WHERE m.entry_by IS NOT NULL AND u.id IS NULL
    `);
        if (invalidMarksEntryBy.length > 0) {
            issues.push({
                type: 'Invalid Marks (Entry By)',
                description: 'Marks referencing non-existent entry_by user_id',
                count: invalidMarksEntryBy.length,
                details: invalidMarksEntryBy
            });
        }

        // 7. Check for Programs with Invalid Faculty ID
        const invalidProgramFaculty = await db.all(`
      SELECT p.id, p.name, p.faculty_id 
      FROM programs p 
      LEFT JOIN faculties f ON p.faculty_id = f.id 
      WHERE f.id IS NULL
    `);
        if (invalidProgramFaculty.length > 0) {
            issues.push({
                type: 'Invalid Program Faculty',
                description: 'Programs referencing non-existent faculty_id',
                count: invalidProgramFaculty.length,
                details: invalidProgramFaculty
            });
        }

        // 8. Cross-check Student Faculty vs Program Faculty
        // If student has program_id, the program's faculty should match student's faculty name
        const mismatchedStudentFaculty = await db.all(`
      SELECT s.id, s.name, s.faculty as student_faculty, p.name as program_name, f.name as program_faculty
      FROM students s
      JOIN programs p ON s.program_id = p.id
      JOIN faculties f ON p.faculty_id = f.id
      WHERE s.faculty != f.name
    `);
        if (mismatchedStudentFaculty.length > 0) {
            issues.push({
                type: 'Mismatched Student Faculty',
                description: 'Student faculty name does not match the faculty of their assigned program',
                count: mismatchedStudentFaculty.length,
                details: mismatchedStudentFaculty
            });
        }

        // Output Results
        if (issues.length === 0) {
            console.log('✅ No inconsistencies found in the database.');
        } else {
            console.log(`⚠️ Found ${issues.length} types of inconsistencies:\n`);
            console.log(JSON.stringify(issues, null, 2));
        }

        process.exit(0);
    } catch (error) {
        console.error('Error analyzing database:', error);
        process.exit(1);
    }
};

analyzeDatabase();
