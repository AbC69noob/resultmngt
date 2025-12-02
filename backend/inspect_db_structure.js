import db, { dbReady } from './database/db.js';

const inspectDatabase = async () => {
    try {
        await dbReady;
        console.log('Database connected. Inspecting tables...\n');

        const tables = ['users', 'students', 'teachers', 'marks', 'subjects', 'faculties', 'programs'];

        for (const table of tables) {
            try {
                const columns = await db.all(`SHOW COLUMNS FROM ${table}`);
                console.log(`\nTable: ${table}`);
                console.log(columns.map(c => `${c.Field} (${c.Type})`).join(', '));
            } catch (e) {
                console.log(`\nTable: ${table} - Error: ${e.message}`);
            }
        }

        process.exit(0);
    } catch (error) {
        console.error('Error inspecting database:', error);
        process.exit(1);
    }
};

inspectDatabase();
