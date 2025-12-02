import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../database/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { generateRandomPassword } from '../utils/passwordUtils.js';

const router = express.Router();

// All routes require admin authentication
router.use(authenticate);
router.use(authorize('admin'));

// Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await db.all(`
      SELECT u.id, u.username, u.email, u.role, u.created_at,
             t.id as teacher_id, t.name as teacher_name, t.employee_id, t.temporary_address, t.permanent_address, t.qualifications, t.dob, t.contact_no, t.status as teacher_status,
             s.id as student_id, s.name as student_name, s.roll_no, s.program_id, p.name as program_name, s.batch, s.semester
      FROM users u
      LEFT JOIN teachers t ON u.id = t.user_id
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN programs p ON s.program_id = p.id
      ORDER BY u.created_at DESC
    `);
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create user (teacher or student)
router.post('/users', async (req, res) => {
  try {
    console.log('Received user creation request:', req.body);
    const { username, email, password, role, name, employeeId, rollNo, programId, batch, semester, temporaryAddress, permanentAddress, qualifications, dob, contactNo, status } = req.body;

    if (!username || !email || !role || !name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (role === 'teacher' && !employeeId) {
      return res.status(400).json({ error: 'Employee ID required for teachers' });
    }

    if (role === 'student' && (!rollNo || !programId || !semester || !batch)) {
      return res.status(400).json({ error: 'Roll number, program, batch, and semester required for students' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const result = await db.run(
      'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, role]
    );

    const userId = result.lastID;

    // Create role-specific record
    if (role === 'teacher') {
      console.log('Creating teacher with data:', { userId, name, employeeId, temporaryAddress, permanentAddress, qualifications, dob, contactNo, status });
      await db.run(
        'INSERT INTO teachers (user_id, name, employee_id, temporary_address, permanent_address, qualifications, dob, contact_no, status, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, name, employeeId, temporaryAddress, permanentAddress, qualifications, dob, contactNo, status || 'active', email]
      );
    } else if (role === 'student') {
      await db.run(
        'INSERT INTO students (user_id, name, roll_no, program_id, batch, semester) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, name, rollNo, programId, batch, parseInt(semester)]
      );
    }

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['create_user', req.user.id, `Created ${role} user: ${username}`]
    );

    res.status(201).json({ message: 'User created successfully', userId: result.lastID });
  } catch (error) {
    console.error('Create user error:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Username, email, employee ID, or roll number already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, name, employeeId, rollNo, programId, batch, semester, resetPassword, temporaryAddress, permanentAddress, qualifications, dob, contactNo, status } = req.body;

    // Update basic user info
    await db.run('UPDATE users SET username = ?, email = ? WHERE id = ?', [username, email, id]);

    // Handle password reset if requested
    let generatedPassword = null;
    if (resetPassword) {
      generatedPassword = generateRandomPassword();
      const passwordHash = await bcrypt.hash(generatedPassword, 10);
      await db.run(
        'UPDATE users SET password_hash = ?, requires_password_change = 1 WHERE id = ?',
        [passwordHash, id]
      );
    }

    const user = await db.get('SELECT role FROM users WHERE id = ?', [id]);

    // Update role-specific info
    if (user.role === 'teacher') {
      await db.run('UPDATE teachers SET name = ?, employee_id = ?, temporary_address = ?, permanent_address = ?, qualifications = ?, dob = ?, contact_no = ?, status = ?, email = ? WHERE user_id = ?',
        [name, employeeId, temporaryAddress, permanentAddress, qualifications, dob, contactNo, status, email, id]);
    } else if (user.role === 'student') {
      await db.run('UPDATE students SET name = ?, roll_no = ?, program_id = ?, batch = ?, semester = ? WHERE user_id = ?',
        [name, rollNo, programId, batch, parseInt(semester), id]);
    }

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['update_user', req.user.id, `Updated user: ${id}${resetPassword ? ' (password reset)' : ''}`]
    );

    const response = { message: 'User updated successfully' };
    if (generatedPassword) {
      response.generatedPassword = generatedPassword;
      response.message += ' The user must change their password on next login.';
    }

    res.json(response);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await db.run('DELETE FROM users WHERE id = ?', [id]);

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['delete_user', req.user.id, `Deleted user: ${id}`]
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Subjects management
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await db.all('SELECT * FROM subjects ORDER BY name');
    res.json(subjects);
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/subjects', async (req, res) => {
  try {
    const { code, name, maxMarks } = req.body;

    if (!code || !name) {
      return res.status(400).json({ error: 'Code and name required' });
    }

    const result = await db.run(
      'INSERT INTO subjects (code, name, max_marks) VALUES (?, ?, ?)',
      [code, name, maxMarks || 100]
    );

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['create_subject', req.user.id, `Created subject: ${name}`]
    );

    res.status(201).json({ message: 'Subject created successfully', id: result.lastID });
  } catch (error) {
    console.error('Create subject error:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Subject code already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/subjects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, maxMarks } = req.body;

    await db.run('UPDATE subjects SET code = ?, name = ?, max_marks = ? WHERE id = ?',
      [code, name, maxMarks || 100, id]);

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['update_subject', req.user.id, `Updated subject: ${id}`]
    );

    res.json({ message: 'Subject updated successfully' });
  } catch (error) {
    console.error('Update subject error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/subjects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.run('DELETE FROM subjects WHERE id = ?', [id]);

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['delete_subject', req.user.id, `Deleted subject: ${id}`]
    );

    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    console.error('Delete subject error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign multiple teachers to a subject (subject-centric)
router.post('/subjects/:id/teachers', async (req, res) => {
  try {
    const { id: subjectId } = req.params;
    const { teacherIds } = req.body;


    if (!Array.isArray(teacherIds)) {
      return res.status(400).json({ error: 'teacherIds must be an array' });
    }

    // Validate subject exists
    const subjectRow = await db.get('SELECT id FROM subjects WHERE id = ?', [subjectId]);
    if (!subjectRow) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    // Validate teacher IDs
    const invalidTeachers = [];
    const numericTeacherIds = teacherIds.filter(Boolean).map(id => parseInt(id));
    for (const tId of numericTeacherIds) {
      const teacherRow = await db.get('SELECT id FROM teachers WHERE id = ?', [tId]);
      if (!teacherRow) invalidTeachers.push(tId);
    }
    if (invalidTeachers.length > 0) {
      return res.status(400).json({ error: 'Invalid teacher IDs', invalid: invalidTeachers });
    }

    // Remove existing assignments for this subject
    const deleteResult = await db.run('DELETE FROM teacher_subjects WHERE subject_id = ?', [subjectId]);


    // Add new assignments
    let insertedCount = 0;
    for (const teacherId of numericTeacherIds) {

      await db.run('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (?, ?)',
        [teacherId, subjectId]);
      insertedCount++;
    }



    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['assign_teachers_to_subject', req.user.id, `Assigned ${insertedCount} teachers to subject: ${subjectId}`]
    );

    res.json({ message: 'Teachers assigned successfully', count: insertedCount });
  } catch (error) {
    console.error('Assign teachers to subject error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Assign subjects to teachers
router.post('/teachers/:teacherId/subjects', async (req, res) => {
  try {
    const { teacherId } = req.params;
    const { subjectIds } = req.body;

    if (!Array.isArray(subjectIds)) {
      return res.status(400).json({ error: 'subjectIds must be an array' });
    }

    // Validate teacher exists
    const teacherRow = await db.get('SELECT id FROM teachers WHERE id = ?', [teacherId]);
    if (!teacherRow) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    // Remove duplicates and falsy values
    const uniqueSubjectIds = [...new Set(subjectIds.filter(Boolean).map(id => parseInt(id)))];

    // Validate subject IDs
    const invalidSubjects = [];
    for (const sId of uniqueSubjectIds) {
      const subj = await db.get('SELECT id FROM subjects WHERE id = ?', [sId]);
      if (!subj) invalidSubjects.push(sId);
    }
    if (invalidSubjects.length > 0) {
      return res.status(400).json({ error: 'Invalid subject IDs', invalid: invalidSubjects });
    }

    // Remove existing assignments
    await db.run('DELETE FROM teacher_subjects WHERE teacher_id = ?', [teacherId]);

    // Add new assignments
    for (const subjectId of uniqueSubjectIds) {
      await db.run('INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES (?, ?)',
        [teacherId, subjectId]);
    }

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['assign_subjects', req.user.id, `Assigned subjects to teacher: ${teacherId} (${uniqueSubjectIds.length} subjects)`]
    );

    res.json({ message: 'Subjects assigned successfully', count: uniqueSubjectIds.length });
  } catch (error) {
    console.error('Assign subjects error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Terms management
router.get('/terms', async (req, res) => {
  try {
    const terms = await db.all('SELECT * FROM terms ORDER BY start_date DESC');
    res.json(terms);
  } catch (error) {
    console.error('Get terms error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/terms', async (req, res) => {
  try {
    const { name, startDate, endDate } = req.body;

    if (!name || !startDate || !endDate) {
      return res.status(400).json({ error: 'Name, start date, and end date required' });
    }

    const result = await db.run(
      'INSERT INTO terms (name, start_date, end_date) VALUES (?, ?, ?)',
      [name, startDate, endDate]
    );

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['create_term', req.user.id, `Created term: ${name}`]
    );

    res.status(201).json({ message: 'Term created successfully', id: result.lastID });
  } catch (error) {
    console.error('Create term error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/terms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, startDate, endDate } = req.body;

    await db.run('UPDATE terms SET name = ?, start_date = ?, end_date = ? WHERE id = ?',
      [name, startDate, endDate, id]);

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['update_term', req.user.id, `Updated term: ${id}`]
    );

    res.json({ message: 'Term updated successfully' });
  } catch (error) {
    console.error('Update term error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/terms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.run('DELETE FROM terms WHERE id = ?', [id]);

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['delete_term', req.user.id, `Deleted term: ${id}`]
    );

    res.json({ message: 'Term deleted successfully' });
  } catch (error) {
    console.error('Delete term error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==== FACULTY MANAGEMENT ====

// Get all programs (formerly faculties in UI context)
router.get('/faculties', async (req, res) => {
  try {
    const programs = await db.all('SELECT * FROM programs ORDER BY name');
    res.json(programs);
  } catch (error) {
    console.error('Get programs error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all broad faculties (Science, Management)
router.get('/broad-faculties', async (req, res) => {
  try {
    const faculties = await db.all('SELECT * FROM faculties ORDER BY name');
    res.json(faculties);
  } catch (error) {
    console.error('Get broad faculties error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get faculty with its subjects per semester
router.get('/faculties/:id/subjects', async (req, res) => {
  try {
    const { id } = req.params;
    const data = await db.all(`
      SELECT fs.id, fs.semester, s.id as subject_id, s.code, s.name, s.max_marks
      FROM faculty_subjects fs
      JOIN subjects s ON fs.subject_id = s.id
      WHERE fs.program_id = ?
      ORDER BY fs.semester, s.name
    `, [id]);
    res.json(data);
  } catch (error) {
    console.error('Get faculty subjects error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create or update faculty-subject mapping for all semesters
router.post('/faculties/:id/subjects', async (req, res) => {
  try {
    const { id } = req.params;
    const { semesterSubjects } = req.body; // { semester: [subjectIds] }

    if (!semesterSubjects || Object.keys(semesterSubjects).length === 0) {
      return res.status(400).json({ error: 'No semester subjects provided' });
    }
    // Validate program exists (formerly faculty in UI)
    const programRow = await db.get('SELECT id FROM programs WHERE id = ?', [id]);
    if (!programRow) {
      return res.status(404).json({ error: 'Program not found' });
    }

    // Validate structure and subject IDs
    const invalidEntries = [];
    for (const [semesterKey, subjectIds] of Object.entries(semesterSubjects)) {
      const sem = parseInt(semesterKey);
      if (Number.isNaN(sem) || sem < 1 || sem > 8) {
        invalidEntries.push({ semester: semesterKey, reason: 'Invalid semester (expected 1..8)' });
        continue;
      }
      if (!Array.isArray(subjectIds)) {
        invalidEntries.push({ semester: sem, reason: 'Expected array of subject IDs' });
        continue;
      }
      for (const sIdRaw of subjectIds.filter(Boolean)) {
        const sId = parseInt(sIdRaw);
        const subj = await db.get('SELECT id FROM subjects WHERE id = ?', [sId]);
        if (!subj) {
          invalidEntries.push({ semester: sem, subject: sId });
        }
      }
    }
    if (invalidEntries.length > 0) {
      return res.status(400).json({ error: 'Invalid semesterSubjects data', details: invalidEntries });
    }

    // Delete existing mappings for this program
    await db.run('DELETE FROM faculty_subjects WHERE program_id = ?', [id]);

    // Insert new mappings
    for (const [semester, subjectIds] of Object.entries(semesterSubjects)) {
      if (Array.isArray(subjectIds)) {
        for (const subjectId of subjectIds) {
          if (subjectId) {
            await db.run(
              'INSERT INTO faculty_subjects (program_id, subject_id, semester) VALUES (?, ?, ?)',
              [id, subjectId, parseInt(semester)]
            );
          }
        }
      }
    }

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['update_faculty_subjects', req.user.id, `Updated subjects for faculty: ${id}`]
    );

    res.json({ message: 'Faculty subjects updated successfully' });
  } catch (error) {
    console.error('Update faculty subjects error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get audit logs
router.get('/audit-logs', async (req, res) => {
  try {
    const logs = await db.all(`
      SELECT al.*, u.username 
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.timestamp DESC
      LIMIT 1000
    `);
    res.json(logs);
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

