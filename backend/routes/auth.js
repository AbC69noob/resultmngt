import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database/db.js';
import { authenticate } from '../middleware/auth.js';
import { loginLimiter, refreshLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Login with rate limiting
router.post('/login', loginLimiter, async (req, res) => {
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

      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {

      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get user details based on role (we'll include role-specific ids in the token)
    let userDetails = { id: user.id, username: user.username, email: user.email, role: user.role };
    let rolePayload = {};

    if (user.role === 'teacher') {
      const teacher = await db.get('SELECT * FROM teachers WHERE user_id = ?', [user.id]);
      if (teacher) {
        userDetails = { ...userDetails, teacherId: teacher.id, name: teacher.name, employeeId: teacher.employee_id };
        rolePayload.teacherId = teacher.id;
      }
    } else if (user.role === 'student') {
      const student = await db.get(`
        SELECT s.*, p.name as program_name 
        FROM students s 
        LEFT JOIN programs p ON s.program_id = p.id 
        WHERE s.user_id = ?`,
        [user.id]
      );
      if (student) {
        userDetails = {
          ...userDetails,
          studentId: student.id,
          name: student.name,
          rollNo: student.roll_no,
          program: student.program_name, // Return program name
          batch: student.batch,
          semester: student.semester
        };
        rolePayload.studentId = student.id;
      }
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is not set');
    }

    // Create access token and include role-specific id (teacherId/studentId) in payload so middleware can use it
    const tokenPayload = { id: user.id, username: user.username, role: user.role, ...rolePayload };
    const token = jwt.sign(tokenPayload, jwtSecret, { expiresIn: '7d' });

    // Generate refresh token (30 days)
    const refreshToken = jwt.sign(
      { id: user.id, type: 'refresh' },
      jwtSecret,
      { expiresIn: '30d' }
    );

    // Log login
    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['login', user.id, `User ${user.username} logged in`]
    );

    // Check if user requires password change
    if (user.requires_password_change) {
      return res.status(202).json({
        message: 'Password change required',
        userId: user.id,
        token,
        refreshToken,
        user: userDetails,
        requiresPasswordChange: true
      });
    }

    res.json({
      token,
      refreshToken,
      user: userDetails,
      expiresIn: 604800 // 7 days in seconds
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Change password when required (forced on first login)
router.post('/change-password-required', authenticate, async (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({ error: 'New password required' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.run(
      'UPDATE users SET password_hash = ?, requires_password_change = 0 WHERE id = ?',
      [newHash, req.user.id]
    );

    await db.run(
      'INSERT INTO audit_logs (action, user_id, details) VALUES (?, ?, ?)',
      ['forced_password_change', req.user.id, 'User changed required password on first login']
    );

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Refresh token endpoint (for mobile and long-lived sessions)
router.post('/refresh-token', refreshLimiter, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token required',
        code: 'TOKEN_001'
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is not set');
    }

    try {
      const decoded = jwt.verify(refreshToken, jwtSecret);

      // Verify user still exists
      const user = await db.get('SELECT id, username, email, role FROM users WHERE id = ?', [decoded.id]);
      if (!user) {
        return res.status(401).json({
          error: 'User not found',
          code: 'AUTH_002'
        });
      }

      // Generate new access token (7 days)
      const newAccessToken = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        jwtSecret,
        { expiresIn: '7d' }
      );

      // Generate new refresh token (30 days)
      const newRefreshToken = jwt.sign(
        { id: user.id, type: 'refresh' },
        jwtSecret,
        { expiresIn: '30d' }
      );

      res.json({
        success: true,
        token: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: 604800 // 7 days in seconds
      });
    } catch (error) {
      return res.status(401).json({
        error: 'Invalid or expired refresh token',
        code: 'TOKEN_002'
      });
    }
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      error: 'Server error',
      code: 'SERVER_001'
    });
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
      const student = await db.get(`
        SELECT s.*, p.name as program_name 
        FROM students s 
        LEFT JOIN programs p ON s.program_id = p.id 
        WHERE s.user_id = ?`,
        [user.id]
      );
      if (student) {
        userDetails = {
          ...userDetails,
          studentId: student.id,
          name: student.name,
          rollNo: student.roll_no,
          program: student.program_name,
          batch: student.batch,
          semester: student.semester
        };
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

