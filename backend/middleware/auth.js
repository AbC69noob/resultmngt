import jwt from 'jsonwebtoken';
import db from '../database/db.js';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is not set');
    }
    const decoded = jwt.verify(token, jwtSecret);

    // Get the latest user data including requires_password_change flag
    const user = await db.get('SELECT id, username, email, role, requires_password_change FROM users WHERE id = ?', [decoded.id]);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Merge the token data with the latest user data
    req.user = {
      ...decoded,
      requiresPasswordChange: user.requires_password_change === 1
    };

    // Attach role-specific ids so routes don't rely solely on token payload
    // Try token payload first, then database lookup by user_id, then by username
    try {
      if (user.role === 'teacher') {
        // First check if teacherId is already in token
        if (decoded.teacherId) {
          req.user.teacherId = decoded.teacherId;
        } else {
          // Otherwise look up by user_id
          const teacher = await db.get('SELECT id FROM teachers WHERE user_id = ?', [user.id]);
          if (teacher) {
            req.user.teacherId = teacher.id;
          }
        }
      } else if (user.role === 'student') {
        // First check if studentId is already in token
        if (decoded.studentId) {
          req.user.studentId = decoded.studentId;
        } else {
          // Otherwise look up by user_id
          const student = await db.get('SELECT id FROM students WHERE user_id = ?', [user.id]);
          if (student) {
            req.user.studentId = student.id;
          }
        }
      }
    } catch (e) {
      // ignore - best effort, continue without role-specific ID
      console.error('Error attaching role-specific ID:', e.message);
    }

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    next();
  };
};

