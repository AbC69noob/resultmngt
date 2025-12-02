import db, { dbReady } from './database/db.js';

const checkMarksFK = async () => {
    try {
        await dbReady;
        const fks = await db.all(`
      SELECT 
        COLUMN_NAME, 
        REFERENCED_TABLE_NAME, 
        REFERENCED_COLUMN_NAME 
      FROM information_schema.key_column_usage 
      WHERE 
        table_schema = DATABASE() AND 
        table_name = 'marks' AND 
        REFERENCED_TABLE_NAME IS NOT NULL
    `);
        console.log(JSON.stringify(fks, null, 2));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkMarksFK();
