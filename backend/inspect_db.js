import db from './database/db.js';

console.log('\n=== CHECKING DATABASE ===\n');

async function inspectDatabase() {
    try {
        // Check all users
        console.log('--- ALL USERS ---');
        const users = await db.all('SELECT id, username, email, role FROM users');
        console.table(users);

        // Check all students
        console.log('\n--- ALL STUDENTS ---');
        const students = await db.all('SELECT * FROM students');
        console.table(students);

        // Check all teachers
        console.log('\n--- ALL TEACHERS ---');
        const teachers = await db.all('SELECT * FROM teachers');
        console.table(teachers);

        // Check for specific conflicts
        console.log('\n--- CHECKING FOR CONFLICTS ---');
        const rollNo02 = await db.get('SELECT * FROM students WHERE roll_no = ?', ['02']);
        if (rollNo02) {
            console.log('Found student with roll_no "02":', rollNo02);
        } else {
            console.log('No student with roll_no "02" found');
        }

        const emailConflict = await db.get('SELECT * FROM users WHERE email = ?', ['anil@gmail.com']);
        if (emailConflict) {
            console.log('Found user with email "anil@gmail.com":', emailConflict);
        } else {
            console.log('No user with email "anil@gmail.com" found');
        }

        const usernameConflict = await db.get('SELECT * FROM users WHERE username = ?', ['anil']);
        if (usernameConflict) {
            console.log('Found user with username "anil":', usernameConflict);
        } else {
            console.log('No user with username "anil" found');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

inspectDatabase();
