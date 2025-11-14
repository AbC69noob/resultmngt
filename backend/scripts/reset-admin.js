import db, { dbReady } from '../database/db.js';
import bcrypt from 'bcryptjs';

const resetAdmin = async () => {
  try {
    await dbReady;
    
    console.log('Checking admin user...');
    
    // Check if admin exists
    const admin = await db.get("SELECT * FROM users WHERE username = 'admin' OR role = 'admin'");
    const bcryptModule = await import('bcryptjs');
    const bcrypt = bcryptModule.default || bcryptModule;
    
    if (admin) {
      console.log('Admin user found. Resetting password...');
      const newPassword = await bcrypt.hash('admin123', 10);
      await db.run(
        'UPDATE users SET password_hash = ? WHERE id = ?',
        [newPassword, admin.id]
      );
      console.log('✓ Admin password reset successfully!');
      console.log('  Username: admin');
      console.log('  Password: admin123');
    } else {
      console.log('Admin user not found. Creating...');
      const newPassword = await bcrypt.hash('admin123', 10);
      await db.run(
        `INSERT INTO users (username, email, password_hash, role) 
         VALUES (?, ?, ?, ?)`,
        ['admin', 'admin@school.com', newPassword, 'admin']
      );
      console.log('✓ Admin user created successfully!');
      console.log('  Username: admin');
      console.log('  Password: admin123');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error);
    process.exit(1);
  }
};

resetAdmin();

