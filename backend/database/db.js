import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { generateRandomPassword } from '../utils/passwordUtils.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create connection pool
let pool;

const initializePool = async () => {
  try {
    // First, connect without database to ensure it exists
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD,
    });

    const dbName = process.env.DB_NAME || 'result_management';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.end();

    // Now create the pool with the database
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: true
    });

    return pool;
  } catch (error) {
    console.error('Error creating database or pool:', error);
    throw error;
  }
};

// Wrapper object to maintain compatibility with SQLite interface
const db = {
  // Pool will be assigned after initialization
  get pool() {
    if (!pool) {
      throw new Error('Database pool not initialized. Wait for dbReady.');
    }
    return pool;
  },

  // Get single row
  async get(sql, params = []) {
    try {
      const [rows] = await pool.execute(sql, params);
      return rows[0];
    } catch (error) {
      console.error('Database Error (get):', error);
      throw error;
    }
  },

  // Get all rows
  async all(sql, params = []) {
    try {
      const [rows] = await pool.execute(sql, params);
      return rows;
    } catch (error) {
      console.error('Database Error (all):', error);
      throw error;
    }
  },

  // Execute query (insert/update/delete)
  async run(sql, params = []) {
    try {
      const [result] = await pool.execute(sql, params);
      return {
        lastID: result.insertId,
        changes: result.affectedRows
      };
    } catch (error) {
      console.error('Database Error (run):', error);
      throw error;
    }
  },

  // Execute raw SQL (for migrations/schema)
  async exec(sql) {
    try {
      await pool.query(sql);
      return true;
    } catch (error) {
      console.error('Database Error (exec):', error);
      throw error;
    }
  }
};

// Initialize schema
const initDatabase = async () => {
  try {
    await initializePool();

    // Check connection
    await pool.query('SELECT 1');
    console.log('✓ Connected to MySQL database');

    const schemaPath = path.join(__dirname, 'schema_mysql.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Execute schema
    // Split schema by semicolon to execute statements individually
    const statements = schema
      .split(';')
      .map(statement => statement.trim())
      .filter(statement => statement.length > 0);

    for (const statement of statements) {
      try {
        await pool.query(statement);
      } catch (error) {
        // Ignore "Duplicate key name" error (Error 1061)
        // This happens when we try to create an index that already exists
        if (error.errno === 1061) {
          console.log('ℹ️ Index already exists, skipping...');
        } else {
          throw error;
        }
      }
    }
    console.log('✓ Schema applied successfully');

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
      console.log('✓ Admin user already exists');
    }

    // Seed new faculties (Science and Technology, Management)
    const newFaculties = ['Science and Technology', 'Management'];
    for (const facultyName of newFaculties) {
      const facultyExists = await db.get('SELECT id FROM faculties WHERE name = ?', [facultyName]);
      if (!facultyExists) {
        await db.run('INSERT INTO faculties (name) VALUES (?)', [facultyName]);
        console.log(`✓ Created default faculty: ${facultyName}`);
      }
    }

    // Seed programs
    const programs = [
      { name: 'BE Computer', faculty: 'Science and Technology' },
      { name: 'BE Civil', faculty: 'Science and Technology' },
      { name: 'BCA', faculty: 'Science and Technology' },
      { name: 'BBA', faculty: 'Management' }
    ];

    for (const prog of programs) {
      const programExists = await db.get('SELECT id FROM programs WHERE name = ?', [prog.name]);
      if (!programExists) {
        // Get faculty id
        const faculty = await db.get('SELECT id FROM faculties WHERE name = ?', [prog.faculty]);
        if (faculty) {
          await db.run('INSERT INTO programs (name, faculty_id) VALUES (?, ?)', [prog.name, faculty.id]);
          console.log(`✓ Created default program: ${prog.name}`);
        }
      }
    }

    console.log('✓ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('✗ Error initializing database:', error);
    // Don't throw here to prevent app crash on transient db issues, but log heavily
    // In production you might want to throw.
    throw error;
  }
};

// Export initialization promise
export const dbReady = initDatabase();

export default db;
