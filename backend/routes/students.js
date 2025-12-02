import express from 'express';
import db from '../database/db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize('student', 'admin'));

// Get student's marks with pagination
router.get('/marks', async (req, res) => {
  try {
    let studentId = req.user.studentId;

    // Admin can view any student's marks
    if (req.user.role === 'admin' && req.query.studentId) {
      studentId = req.query.studentId;
    }

    if (!studentId) {
      return res.status(400).json({ error: 'Student ID required' });
    }

    const { termId, page = 1, limit = 20, search } = req.query;
    const pageNum = parseInt(page) || 1;
    const limitNum = Math.min(parseInt(limit) || 20, 100); // Max 100 per page
    const offset = (pageNum - 1) * limitNum;

    let query = `
      SELECT m.*, 
             sub.name as subject_name, sub.code as subject_code, sub.max_marks,
             t.name as term_name, t.start_date, t.end_date,
             te.name as teacher_name
      FROM marks m
      INNER JOIN subjects sub ON m.subject_id = sub.id
      INNER JOIN terms t ON m.term_id = t.id
      INNER JOIN teachers te ON m.teacher_id = te.id
      WHERE m.student_id = ?
    `;

    const params = [studentId];

    if (termId) {
      query += ' AND m.term_id = ?';
      params.push(termId);
    }

    // Add search filter for subject name or code
    if (search) {
      query += ' AND (sub.name LIKE ? OR sub.code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Get total count for pagination
    const countQuery = query.replace(
      'SELECT m.*, sub.name as subject_name, sub.code as subject_code, sub.max_marks, t.name as term_name, t.start_date, t.end_date, te.name as teacher_name',
      'SELECT COUNT(*) as total'
    );
    const countResult = await db.get(countQuery, params);
    const total = countResult?.total || 0;

    query += ' ORDER BY t.start_date DESC, sub.name LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const marks = await db.all(query, params);

    // Calculate totals and percentage if viewing single term
    let summary = null;
    if (termId && marks.length > 0) {
      const totalObtained = marks.reduce((sum, m) => sum + (m.obtained_marks || 0), 0);
      const totalOutOf = marks.reduce((sum, m) => sum + (m.full_marks || 0), 0);
      const percentage = totalOutOf > 0 ? (totalObtained / totalOutOf) * 100 : 0;

      summary = {
        totalObtained,
        totalOutOf,
        percentage: percentage.toFixed(2)
      };
    }

    res.json({
      success: true,
      marks,
      summary,
      pagination: {
        currentPage: pageNum,
        itemsPerPage: limitNum,
        totalItems: total,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Get student marks error:', error);
    res.status(500).json({
      error: 'Failed to fetch marks',
      code: 'MARKS_001'
    });
  }
});

// Get all terms
router.get('/terms', async (req, res) => {
  try {
    const terms = await db.all('SELECT * FROM terms ORDER BY start_date DESC');
    res.json(terms);
  } catch (error) {
    console.error('Get terms error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get student profile
router.get('/profile', async (req, res) => {
  try {
    let studentId = req.user.studentId;

    if (req.user.role === 'admin' && req.query.studentId) {
      studentId = req.query.studentId;
    }

    if (!studentId) {
      return res.status(400).json({ error: 'Student ID required' });
    }

    const student = await db.get(`
      SELECT s.*, u.email, u.username, p.name as program_name
      FROM students s
      INNER JOIN users u ON s.user_id = u.id
      LEFT JOIN programs p ON s.program_id = p.id
      WHERE s.id = ?
    `, [studentId]);

    res.json(student);
  } catch (error) {
    console.error('Get student profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

