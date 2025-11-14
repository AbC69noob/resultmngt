import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database/db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const user = await db.get(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [username, username]
    );
    
    if (!user) {
      console.log(`Login attempt failed: User not found - ${username}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      console.log(`Login attempt failed: Invalid password for user - ${username}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '7d' }
    );
    
    // Get user details based on role
    let userDetails = { id: user.id, username: user.username, email: user.email, role: user.role };
    
    if (user.role === 'teacher') {
      const teacher = await db.get('SELECT * FROM teachers WHERE user_id = ?', [user.id]);
      if (teacher) {
        userDetails = { ...userDetails, teacherId: teacher.id, name: teacher.name, employeeId: teacher.employee_id };
      }
    } else if (user.role === 'student') {
      const student = await db.get('SELECT * FROM students WHERE user_id = ?', [user.id]);
      if (student) {
        userDetails = { ...userDetails, studentId: student.id, name: student.name, rollNo: student.roll_no, class: student.class, section: student.section };
      }
    }
    
    // Log login
    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['login', user.id, `User ${user.username} logged in`]
    );
    
    res.json({ token, user: userDetails });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await db.get('SELECT id, username, email, role FROM users WHERE id = ?', [req.user.id]);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let userDetails = { 
      ...user, 
      requiresPasswordChange: user.requires_password_change === 1 
    };
    
    if (user.role === 'teacher') {
      const teacher = await db.get('SELECT * FROM teachers WHERE user_id = ?', [user.id]);
      if (teacher) {
        const subjects = await db.all(
          `SELECT s.* FROM subjects s 
           INNER JOIN teacher_subjects ts ON s.id = ts.subject_id 
           WHERE ts.teacher_id = ?`,
          [teacher.id]
        );
        userDetails = { ...userDetails, teacherId: teacher.id, name: teacher.name, employeeId: teacher.employee_id, subjects };
      }
    } else if (user.role === 'student') {
      const student = await db.get('SELECT * FROM students WHERE user_id = ?', [user.id]);
      if (student) {
        userDetails = { ...userDetails, studentId: student.id, name: student.name, rollNo: student.roll_no, class: student.class, section: student.section };
      }
    }
    
    res.json(userDetails);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Change password
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }
    
    const user = await db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    
    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    const newHash = await bcrypt.hash(newPassword, 10);
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    
    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['change_password', req.user.id, 'Password changed']
    );
    
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update username/email
router.post('/update-profile', authenticate, async (req, res) => {
  try {
    const { username, email } = req.body;

    if (!username && !email) {
      return res.status(400).json({ error: 'Username or email required' });
    }

    const updates = [];
    const params = [];
    const changedFields = [];

    if (username) {
      const existingUsername = await db.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, req.user.id]);
      if (existingUsername) {
        return res.status(400).json({ error: 'Username already taken' });
      }
      updates.push('username = ?');
      params.push(username);
      changedFields.push('username');
    }

    if (email) {
      const existingEmail = await db.get('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.user.id]);
      if (existingEmail) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      updates.push('email = ?');
      params.push(email);
      changedFields.push('email');
    }

    params.push(req.user.id);

    await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['update_profile', req.user.id, `Updated fields: ${changedFields.join(', ')}`]
    );

    const updatedUser = await db.get('SELECT id, username, email, role FROM users WHERE id = ?', [req.user.id]);
    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

