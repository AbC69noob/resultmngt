import db, { dbReady } from './database/db.js';

async function checkSchema() {
    try {
        await dbReady;
        console.log('Connected to DB');
        const rows = await db.all('DESCRIBE students');
        console.log('Students Table Schema:');
        console.table(rows);
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkSchema();
