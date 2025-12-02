import express from 'express';
import db from '../database/db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize('teacher', 'admin'));

// Get teacher's subjects
router.get('/subjects', async (req, res) => {
  try {
    let teacherId = req.user.teacherId;
    let userId = req.user.id;

    // Admin can view any teacher's subjects
    if (req.user.role === 'admin' && req.query.teacherId) {
      teacherId = req.query.teacherId;
    }

    // If teacherId is still not available, try to fetch it using user_id
    if (!teacherId && userId) {
      const teacher = await db.get(
        'SELECT id FROM teachers WHERE user_id = ?',
        [userId]
      );
      if (teacher) {
        teacherId = teacher.id;
      }
    }

    if (!teacherId) {
      console.error('Subject fetch - No teacher ID found for user:', userId, req.user.username);
      return res.status(400).json({ error: 'Teacher ID required', debug: { userId, username: req.user.username } });
    }

    const subjects = await db.all(`
      SELECT s.* FROM subjects s
      INNER JOIN teacher_subjects ts ON s.id = ts.subject_id
      WHERE ts.teacher_id = ?
      ORDER BY s.name
    `, [teacherId]);

    res.json(subjects);
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Get all students
router.get('/students', async (req, res) => {
  try {
    // If subjectId provided, return students in that subject's class and section
    const { subjectId } = req.query;
    if (subjectId) {
      // Get all students (no class/section filtering needed with new schema)
      const students = await db.all(`
        SELECT s.*, u.email
        FROM students s
        INNER JOIN users u ON s.user_id = u.id
        ORDER BY s.roll_no
      `);

      return res.json(students);
    }

    const students = await db.all(`
      SELECT s.*, u.email, p.name as program_name
      FROM students s
      INNER JOIN users u ON s.user_id = u.id
      LEFT JOIN programs p ON s.program_id = p.id
      ORDER BY s.roll_no
    `);
    res.json(students);
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get marks for a subject and term
router.get('/marks', async (req, res) => {
  try {
    const { subjectId, termId } = req.query;

    if (!subjectId || !termId) {
      return res.status(400).json({ error: 'Subject ID and Term ID required' });
    }

    let teacherId = req.user.teacherId;
    if (req.user.role === 'admin' && req.query.teacherId) {
      teacherId = req.query.teacherId;
    }

    // Verify teacher teaches this subject
    if (req.user.role === 'teacher') {
      const teachesSubject = await db.get(
        'SELECT * FROM teacher_subjects WHERE teacher_id = ? AND subject_id = ?',
        [teacherId, subjectId]
      );

      if (!teachesSubject) {
        return res.status(403).json({ error: 'You do not teach this subject' });
      }
    }

    const marks = await db.all(`
      SELECT m.*, 
             s.name as student_name, s.roll_no, p.name as program_name,
             sub.name as subject_name, sub.code as subject_code,
             t.name as term_name
      FROM marks m
      INNER JOIN students s ON m.student_id = s.id
      LEFT JOIN programs p ON s.program_id = p.id
      INNER JOIN subjects sub ON m.subject_id = sub.id
      INNER JOIN terms t ON m.term_id = t.id
      WHERE m.subject_id = ? AND m.term_id = ? AND m.teacher_id = ?
      ORDER BY s.roll_no
    `, [subjectId, termId, teacherId]);

    res.json(marks);
  } catch (error) {
    console.error('Get marks error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Teachers can fetch terms
router.get('/terms', async (req, res) => {
  try {
    const terms = await db.all('SELECT * FROM terms ORDER BY start_date DESC');
    res.json(terms);
  } catch (error) {
    console.error('Get terms error (teacher):', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Teachers can fetch faculties
router.get('/faculties', async (req, res) => {
  try {
    const programs = await db.all('SELECT * FROM programs ORDER BY name');
    res.json(programs);
  } catch (error) {
    console.error('Get faculties error (teacher):', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Teachers can fetch faculty subjects
router.get('/faculties/:id/subjects', async (req, res) => {
  try {
    const facultyId = req.params.id;
    const facultySubjects = await db.all(`
      SELECT fs.*, s.code, s.name, s.max_marks
      FROM faculty_subjects fs
      INNER JOIN subjects s ON fs.subject_id = s.id
      WHERE fs.faculty_id = ?
      ORDER BY fs.semester, s.name
    `, [facultyId]);
    res.json(facultySubjects);
  } catch (error) {
    console.error('Get faculty subjects error (teacher):', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Debug: show assignments for logged-in teacher (or all for admin)
router.get('/assignments', async (req, res) => {
  try {
    let teacherId = req.user.teacherId;
    const isAdmin = req.user.role === 'admin';
    if (isAdmin && req.query.teacherId) teacherId = req.query.teacherId;

    const params = [];
    let where = '';
    if (teacherId) {
      where = 'WHERE ts.teacher_id = ?';
      params.push(teacherId);
    }

    const rows = await db.all(`
      SELECT ts.teacher_id, t.name as teacher_name, ts.subject_id, s.name as subject_name, s.code as subject_code
      FROM teacher_subjects ts
      LEFT JOIN teachers t ON ts.teacher_id = t.id
      LEFT JOIN subjects s ON ts.subject_id = s.id
      ${where}
      ORDER BY t.name, s.name
    `, params);

    res.json({ count: rows.length, assignments: rows });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Upload/Update marks
router.post('/marks', async (req, res) => {
  try {
    const { studentId, subjectId, termId, marksObtained, outOf, remark } = req.body;

    if (!studentId || !subjectId || !termId || marksObtained === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let teacherId = req.user.teacherId;
    if (req.user.role === 'admin' && req.body.teacherId) {
      teacherId = req.body.teacherId;
    }

    if (!teacherId) {
      return res.status(400).json({ error: 'Teacher ID required' });
    }

    // Verify teacher teaches this subject
    if (req.user.role === 'teacher') {
      const teachesSubject = await db.get(
        'SELECT * FROM teacher_subjects WHERE teacher_id = ? AND subject_id = ?',
        [teacherId, subjectId]
      );

      if (!teachesSubject) {
        return res.status(403).json({ error: 'You do not teach this subject' });
      }
    }

    // Get subject max marks if outOf not provided
    let marksOutOf = outOf;
    if (!marksOutOf) {
      const subject = await db.get('SELECT max_marks FROM subjects WHERE id = ?', [subjectId]);
      marksOutOf = subject?.max_marks || 100;
    }

    // Check if mark already exists
    const existing = await db.get(
      'SELECT id FROM marks WHERE student_id = ? AND subject_id = ? AND term_id = ?',
      [studentId, subjectId, termId]
    );

    if (existing) {
      // Update existing mark
      await db.run(
        `UPDATE marks SET obtained_marks = ?, full_marks = ?, remark = ?, 
         uploaded_at = CURRENT_TIMESTAMP, uploaded_by = ? 
         WHERE id = ?`,
        [marksObtained, marksOutOf, remark || null, req.user.id, existing.id]
      );

      await db.run(
        'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
        ['update_marks', req.user.id, `Updated marks for student ${studentId}, subject ${subjectId}, term ${termId}`]
      );

      res.json({ message: 'Marks updated successfully', id: existing.id });
    } else {
      // Insert new mark
      const result = await db.run(
        `INSERT INTO marks (student_id, subject_id, teacher_id, term_id, obtained_marks, full_marks, remark, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [studentId, subjectId, teacherId, termId, marksObtained, marksOutOf, remark || null, req.user.id]
      );

      await db.run(
        'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
        ['upload_marks', req.user.id, `Uploaded marks for student ${studentId}, subject ${subjectId}, term ${termId}`]
      );

      res.status(201).json({ message: 'Marks uploaded successfully', id: result.lastID });
    }
  } catch (error) {
    console.error('Upload marks error:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Marks already exist for this student, subject, and term' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// Bulk upload marks
router.post('/marks/bulk', async (req, res) => {
  try {
    const { marks: marksArray, subjectId, termId } = req.body;

    if (!marksArray || !Array.isArray(marksArray) || !subjectId || !termId) {
      return res.status(400).json({ error: 'Marks array, subject ID, and term ID required' });
    }

    let teacherId = req.user.teacherId;
    if (req.user.role === 'admin' && req.body.teacherId) {
      teacherId = req.body.teacherId;
    }

    if (!teacherId) {
      return res.status(400).json({ error: 'Teacher ID required' });
    }

    // Get subject max marks
    const subject = await db.get('SELECT max_marks FROM subjects WHERE id = ?', [subjectId]);
    const marksOutOf = subject?.max_marks || 100;

    const results = [];

    for (const markData of marksArray) {
      const { studentId, marksObtained, outOf, remark } = markData;

      if (studentId === undefined || marksObtained === undefined) {
        continue;
      }

      try {
        const existing = await db.get(
          'SELECT id FROM marks WHERE student_id = ? AND subject_id = ? AND term_id = ?',
          [studentId, subjectId, termId]
        );

        if (existing) {
          await db.run(
            `UPDATE marks SET obtained_marks = ?, full_marks = ?, remark = ?, 
             uploaded_at = CURRENT_TIMESTAMP, uploaded_by = ? 
             WHERE id = ?`,
            [marksObtained, outOf || marksOutOf, remark || null, req.user.id, existing.id]
          );
          results.push({ studentId, status: 'updated', id: existing.id });
        } else {
          const result = await db.run(
            `INSERT INTO marks (student_id, subject_id, teacher_id, term_id, obtained_marks, full_marks, remark, uploaded_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [studentId, subjectId, teacherId, termId, marksObtained, outOf || marksOutOf, remark || null, req.user.id]
          );
          results.push({ studentId, status: 'created', id: result.lastID });
        }
      } catch (error) {
        results.push({ studentId, status: 'error', error: error.message });
      }
    }

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['bulk_upload_marks', req.user.id, `Bulk uploaded ${marksArray.length} marks for subject ${subjectId}, term ${termId}`]
    );

    res.json({ message: 'Bulk upload completed', results });
  } catch (error) {
    console.error('Bulk upload marks error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Debug endpoint - check teacher's current info and assignments
router.get('/debug/info', async (req, res) => {
  try {
    const userId = req.user.id;
    const teacherId = req.user.teacherId;

    // Get teacher record
    const teacher = await db.get('SELECT * FROM teachers WHERE user_id = ?', [userId]);

    // Get assigned subjects
    const subjects = await db.all(`
      SELECT s.* FROM subjects s
      INNER JOIN teacher_subjects ts ON s.id = ts.subject_id
      WHERE ts.teacher_id = ?
      ORDER BY s.name
    `, [teacherId]);

    res.json({
      user: { id: userId, role: req.user.role },
      teacher: teacher || null,
      teacherId: teacherId,
      assignedSubjects: subjects
    });
  } catch (error) {
    console.error('Debug info error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

export default router;

