import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'database', 'result_management.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        process.exit(1);
    }
});

db.get = promisify(db.get.bind(db));
db.run = promisify(db.run.bind(db));

async function seedFaculties() {
    try {
        const defaultFaculties = ['BE Computer', 'BE Civil', 'BCA', 'BBA'];

        // First, ensure strict cleanup (just in case)
        const placeholders = defaultFaculties.map(() => '?').join(',');
        await db.run(`DELETE FROM faculties WHERE name NOT IN (${placeholders})`, defaultFaculties);
        console.log('✓ Removed extraneous faculties');

        // Then seed
        for (const facultyName of defaultFaculties) {
            const facultyExists = await db.get('SELECT id FROM faculties WHERE name = ?', [facultyName]);
            if (!facultyExists) {
                await db.run('INSERT INTO faculties (name) VALUES (?)', [facultyName]);
                console.log(`✓ Created default faculty: ${facultyName}`);
            } else {
                console.log(`- Faculty already exists: ${facultyName}`);
            }
        }
        console.log('✓ Seeding complete');
    } catch (error) {
        console.error('Error seeding faculties:', error);
    } finally {
        db.close();
    }
}

seedFaculties();
