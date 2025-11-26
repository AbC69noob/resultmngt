import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'result_management.db');
const db = new sqlite3.Database(dbPath);

console.log('=== DATABASE INSPECTION ===\n');

// Get students table schema
db.all("PRAGMA table_info(students)", (err, rows) => {
    if (err) {
        console.error('Error getting students schema:', err);
    } else {
        console.log('STUDENTS TABLE SCHEMA:');
        console.table(rows);
    }

    // Get applied migrations
    db.all("SELECT name, applied_at FROM migrations ORDER BY applied_at", (err, rows) => {
        if (err) {
            console.error('Error getting migrations:', err);
        } else {
            console.log('\nAPPLIED MIGRATIONS:');
            console.table(rows);
        }

        // Get faculties
        db.all("SELECT * FROM faculties", (err, rows) => {
            if (err) {
                console.error('Error getting faculties:', err);
            } else {
                console.log('\nFACULTIES:');
                console.table(rows);
            }

            // Get sample student data
            db.all("SELECT id, name, roll_no, faculty, semester FROM students LIMIT 5", (err, rows) => {
                if (err) {
                    console.error('Error getting students (using faculty/semester):', err);

                    // Try with old schema
                    db.all("SELECT id, name, roll_no, class, section FROM students LIMIT 5", (err2, rows2) => {
                        if (err2) {
                            console.error('Error getting students (using class/section):', err2);
                        } else {
                            console.log('\nSAMPLE STUDENTS (OLD SCHEMA - class/section):');
                            console.table(rows2);
                        }
                        db.close();
                    });
                } else {
                    console.log('\nSAMPLE STUDENTS (NEW SCHEMA - faculty/semester):');
                    console.table(rows);
                    db.close();
                }
            });
        });
    });
});
