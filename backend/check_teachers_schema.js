
import db, { dbReady } from './database/db.js';

async function checkTeachersColumns() {
    try {
        await dbReady;
        console.log('Database ready.');

        const columns = await db.all("SHOW COLUMNS FROM teachers");
        console.table(columns);

        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkTeachersColumns();
