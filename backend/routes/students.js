import express from 'express';
import db from '../database/db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize('student', 'admin'));

// Get student's marks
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
    
    const { termId } = req.query;
    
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
    
    query += ' ORDER BY t.start_date DESC, sub.name';
    
    const marks = await db.all(query, params);
    
    // Calculate totals and percentage
    if (termId && marks.length > 0) {
      const totalObtained = marks.reduce((sum, m) => sum + (m.marks_obtained || 0), 0);
      const totalOutOf = marks.reduce((sum, m) => sum + (m.out_of || 0), 0);
      const percentage = totalOutOf > 0 ? (totalObtained / totalOutOf) * 100 : 0;
      
      res.json({
        marks,
        summary: {
          totalObtained,
          totalOutOf,
          percentage: percentage.toFixed(2)
        }
      });
    } else {
      res.json({ marks });
    }
  } catch (error) {
    console.error('Get student marks error:', error);
    res.status(500).json({ error: 'Server error' });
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
      SELECT s.*, u.email, u.username
      FROM students s
      INNER JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `, [studentId]);
    
    res.json(student);
  } catch (error) {
    console.error('Get student profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

