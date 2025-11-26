import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'database', 'result_management.db');

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        process.exit(1);
    }
});

db.all = promisify(db.all.bind(db));

async function checkFaculties() {
    try {
        const faculties = await db.all('SELECT name FROM faculties');
        console.log('Current Faculties:', faculties.map(f => f.name));
    } catch (error) {
        console.error('Error querying faculties:', error);
    } finally {
        db.close();
    }
}

checkFaculties();
