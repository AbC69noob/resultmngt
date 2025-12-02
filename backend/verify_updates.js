import db, { dbReady } from './database/db.js';

async function verify() {
    try {
        await dbReady;
        console.log('Connected to DB');

        console.log('\n--- Faculties (New) ---');
        const faculties = await db.all('SELECT * FROM faculties_new');
        console.table(faculties);

        console.log('\n--- Programs ---');
        const programs = await db.all('SELECT * FROM programs');
        console.table(programs);

        console.log('\n--- Teachers Columns ---');
        const teachersCols = await db.all('DESCRIBE teachers');
        const teacherColNames = teachersCols.map(c => c.Field);
        console.log('Columns:', teacherColNames.join(', '));
        console.log('Has email:', teacherColNames.includes('email'));
        console.log('Has contact_no:', teacherColNames.includes('contact_no'));

        console.log('\n--- Students Columns ---');
        const studentsCols = await db.all('DESCRIBE students');
        const studentColNames = studentsCols.map(c => c.Field);
        console.log('Columns:', studentColNames.join(', '));
        console.log('Has program_id:', studentColNames.includes('program_id'));
        console.log('Has batch:', studentColNames.includes('batch'));

        console.log('\n--- Marks Columns ---');
        const marksCols = await db.all('DESCRIBE marks');
        const marksColNames = marksCols.map(c => c.Field);
        console.log('Columns:', marksColNames.join(', '));
        console.log('Has obtained_marks:', marksColNames.includes('obtained_marks'));
        console.log('Has full_marks:', marksColNames.includes('full_marks'));

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

verify();
