import db, { dbReady } from './database/db.js';

const inspectDetails = async () => {
    try {
        await dbReady;
        console.log('Database connected. Inspecting detailed columns...\n');

        const tables = ['students', 'marks'];

        for (const table of tables) {
            try {
                const columns = await db.all(`SHOW COLUMNS FROM ${table}`);
                console.log(`\nTable: ${table}`);
                // Print detailed info: Field, Type, Null, Key, Default, Extra
                console.table(columns);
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

inspectDetails();
