import express from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import db from '../database/db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

// Import marks from CSV (teachers and admin)
router.post('/import/marks', authenticate, authorize('teacher', 'admin'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'CSV file required' });
    }
    
    const csvContent = req.file.buffer.toString('utf8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });
    
    const { subjectId, termId } = req.body;
    
    if (!subjectId || !termId) {
      return res.status(400).json({ error: 'Subject ID and Term ID required' });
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
    const errors = [];
    
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const rollNo = record.roll_no || record.rollNo || record['Roll No'] || record['Roll Number'];
      const marksObtained = parseFloat(record.marks || record.marks_obtained || record['Marks Obtained'] || 0);
      const outOf = parseFloat(record.out_of || record.outOf || record['Out Of'] || marksOutOf);
      const remark = record.remark || record.remarks || '';
      
      if (!rollNo) {
        errors.push({ row: i + 2, error: 'Roll number missing' });
        continue;
      }
      
      try {
        // Find student by roll number
        const student = await db.get('SELECT id FROM students WHERE roll_no = ?', [rollNo]);
        
        if (!student) {
          errors.push({ row: i + 2, rollNo, error: 'Student not found' });
          continue;
        }
        
        // Check if mark exists
        const existing = await db.get(
          'SELECT id FROM marks WHERE student_id = ? AND subject_id = ? AND term_id = ?',
          [student.id, subjectId, termId]
        );
        
        if (existing) {
          await db.run(
            `UPDATE marks SET marks_obtained = ?, out_of = ?, remark = ?, 
             uploaded_at = CURRENT_TIMESTAMP, uploaded_by = ? 
             WHERE id = ?`,
            [marksObtained, outOf, remark, req.user.id, existing.id]
          );
          results.push({ rollNo, status: 'updated', id: existing.id });
        } else {
          const result = await db.run(
            `INSERT INTO marks (student_id, subject_id, teacher_id, term_id, marks_obtained, out_of, remark, uploaded_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [student.id, subjectId, teacherId, termId, marksObtained, outOf, remark, req.user.id]
          );
          results.push({ rollNo, status: 'created', id: result.lastID });
        }
      } catch (error) {
        errors.push({ row: i + 2, rollNo, error: error.message });
      }
    }
    
    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['csv_import_marks', req.user.id, `Imported ${results.length} marks from CSV for subject ${subjectId}, term ${termId}`]
    );
    
    res.json({
      message: 'CSV import completed',
      imported: results.length,
      errors: errors.length,
      results,
      errors: errors.slice(0, 50) // Limit errors to first 50
    });
  } catch (error) {
    console.error('CSV import error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Export marks to CSV (teachers and admin)
router.get('/export/marks', authenticate, authorize('teacher', 'admin'), async (req, res) => {
  try {
    const { subjectId, termId } = req.query;
    
    if (!subjectId || !termId) {
      return res.status(400).json({ error: 'Subject ID and Term ID required' });
    }
    
    let teacherId = req.user.teacherId;
    if (req.user.role === 'admin' && req.query.teacherId) {
      teacherId = req.query.teacherId;
    }
    
    if (!teacherId) {
      return res.status(400).json({ error: 'Teacher ID required' });
    }
    
    const marks = await db.all(`
      SELECT s.roll_no, s.name as student_name,
             m.marks_obtained, m.out_of, m.remark,
             sub.name as subject_name, sub.code as subject_code,
             t.name as term_name
      FROM marks m
      INNER JOIN students s ON m.student_id = s.id
      INNER JOIN subjects sub ON m.subject_id = sub.id
      INNER JOIN terms t ON m.term_id = t.id
      WHERE m.subject_id = ? AND m.term_id = ? AND m.teacher_id = ?
      ORDER BY s.roll_no
    `, [subjectId, termId, teacherId]);
    
    const csvData = marks.map(m => ({
      'Roll No': m.roll_no,
      'Student Name': m.student_name,
      'Subject Code': m.subject_code,
      'Subject Name': m.subject_name,
      'Term': m.term_name,
      'Marks Obtained': m.marks_obtained,
      'Out Of': m.out_of,
      'Percentage': m.out_of > 0 ? ((m.marks_obtained / m.out_of) * 100).toFixed(2) : '0.00',
      'Remark': m.remark || ''
    }));
    
    const csv = stringify(csvData, { header: true });
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="marks_${subjectId}_${termId}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Export student results to CSV (students and admin)
router.get('/export/student-results', authenticate, authorize('student', 'admin'), async (req, res) => {
  try {
    let studentId = req.user.studentId;
    
    if (req.user.role === 'admin' && req.query.studentId) {
      studentId = req.query.studentId;
    }
    
    if (!studentId) {
      return res.status(400).json({ error: 'Student ID required' });
    }
    
    const { termId } = req.query;
    
    let query = `
      SELECT s.roll_no, s.name as student_name, s.class, s.section,
             m.marks_obtained, m.out_of, m.remark,
             sub.name as subject_name, sub.code as subject_code,
             t.name as term_name, t.start_date, t.end_date
      FROM marks m
      INNER JOIN students s ON m.student_id = s.id
      INNER JOIN subjects sub ON m.subject_id = sub.id
      INNER JOIN terms t ON m.term_id = t.id
      WHERE m.student_id = ?
    `;
    
    const params = [studentId];
    
    if (termId) {
      query += ' AND m.term_id = ?';
      params.push(termId);
    }
    
    query += ' ORDER BY t.start_date DESC, sub.name';
    
    const marks = await db.all(query, params);
    
    if (marks.length === 0) {
      return res.status(404).json({ error: 'No marks found' });
    }
    
    const csvData = marks.map(m => ({
      'Roll No': m.roll_no,
      'Student Name': m.student_name,
      'Class': m.class,
      'Section': m.section,
      'Term': m.term_name,
      'Subject Code': m.subject_code,
      'Subject Name': m.subject_name,
      'Marks Obtained': m.marks_obtained,
      'Out Of': m.out_of,
      'Percentage': m.out_of > 0 ? ((m.marks_obtained / m.out_of) * 100).toFixed(2) : '0.00',
      'Remark': m.remark || ''
    }));
    
    // Add summary row if single term
    if (termId && marks.length > 0) {
      const totalObtained = marks.reduce((sum, m) => sum + (m.marks_obtained || 0), 0);
      const totalOutOf = marks.reduce((sum, m) => sum + (m.out_of || 0), 0);
      const percentage = totalOutOf > 0 ? (totalObtained / totalOutOf) * 100 : 0;
      
      csvData.push({
        'Roll No': '',
        'Student Name': 'TOTAL',
        'Class': '',
        'Section': '',
        'Term': marks[0].term_name,
        'Subject Code': '',
        'Subject Name': '',
        'Marks Obtained': totalObtained,
        'Out Of': totalOutOf,
        'Percentage': percentage.toFixed(2),
        'Remark': ''
      });
    }
    
    const csv = stringify(csvData, { header: true });
    
    res.setHeader('Content-Type', 'text/csv');
    const filename = termId 
      ? `results_${marks[0].roll_no}_${marks[0].term_name.replace(/\s+/g, '_')}.csv`
      : `results_${marks[0].roll_no}_all_terms.csv`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

