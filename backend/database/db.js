import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { generateRandomPassword } from '../utils/passwordUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'result_management.db');

// Initialize database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Promisify database read methods
db.get = promisify(db.get.bind(db));
db.all = promisify(db.all.bind(db));
db.exec = promisify(db.exec.bind(db));

// Custom promise-based run that preserves lastID/changes
const originalRun = db.run.bind(db);
db.run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const callback = function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    };

    if (Array.isArray(params)) {
      originalRun.call(db, sql, params, callback);
    } else {
      // Params omitted; shift arguments
      originalRun.call(db, sql, callback);
    }
  });
};

// Run database migrations
const runMigrations = async () => {
  try {
    // Create migrations table if it doesn't exist
    await db.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Get list of applied migrations
    const appliedMigrations = await db.all('SELECT name FROM migrations');
    const appliedMigrationNames = new Set(appliedMigrations.map(m => m.name));

    // Get all migration files
    const migrationsDir = path.join(__dirname, 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    // Apply pending migrations
    for (const file of migrationFiles) {
      if (!appliedMigrationNames.has(file)) {
        console.log(`Applying migration: ${file}`);
        const migration = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await db.exec(migration);
        await db.run('INSERT INTO migrations (name) VALUES (?)', [file]);
        console.log(`✓ Applied migration: ${file}`);
      }
    }
  } catch (error) {
    console.error('Migration error:', error);
    throw error;
  }
};

// Initialize schema
const initDatabase = async () => {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute schema
    await db.exec(schema);
    
    // Run migrations
    await runMigrations();
    
    // Create default admin user if not exists
    const adminExists = await db.get("SELECT id FROM users WHERE role = 'admin'");
    const bcryptModule = await import('bcryptjs');
    const bcrypt = bcryptModule.default || bcryptModule;

    if (!adminExists) {
      const defaultPassword = 'admin123';
      const passwordHash = await bcrypt.hash(defaultPassword, 10);
      await db.run(
        `INSERT INTO users (username, email, password_hash, role, requires_password_change) 
         VALUES (?, ?, ?, ?, ?)`,
        ['admin', 'admin@school.com', passwordHash, 'admin', 1]
      );
      console.log('✓ Default admin user created: username=admin, password=admin123');
      console.log('⚠️ WARNING: Please change the default admin password immediately!');
    } else {
      // Ensure existing admin has requires_password_change set
      await db.run("UPDATE users SET requires_password_change = 1 WHERE role = 'admin' AND requires_password_change IS NULL");
      console.log('✓ Admin user already exists');
    }
    
    console.log('✓ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('✗ Error initializing database:', error);
    throw error;
  }
};

// Export initialization promise
export const dbReady = initDatabase();

export default db;

