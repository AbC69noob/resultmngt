import db, { dbReady } from './database/db.js';

const getSchemaDetails = async () => {
    try {
        await dbReady;

        // Get all tables
        const tables = await db.all(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
    `);

        const schema = {};

        for (const { TABLE_NAME: tableName } of tables) {
            // Get columns
            const columns = await db.all(`
        SELECT 
          COLUMN_NAME, 
          DATA_TYPE, 
          IS_NULLABLE, 
          COLUMN_KEY, 
          EXTRA 
        FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = ?
        ORDER BY ORDINAL_POSITION
      `, [tableName]);

            // Get foreign keys
            const fks = await db.all(`
        SELECT 
          COLUMN_NAME, 
          REFERENCED_TABLE_NAME, 
          REFERENCED_COLUMN_NAME 
        FROM information_schema.key_column_usage 
        WHERE 
          table_schema = DATABASE() AND 
          table_name = ? AND 
          REFERENCED_TABLE_NAME IS NOT NULL
      `, [tableName]);

            schema[tableName] = {
                columns: columns.map(c => ({
                    name: c.COLUMN_NAME,
                    type: c.DATA_TYPE,
                    nullable: c.IS_NULLABLE === 'YES',
                    pk: c.COLUMN_KEY === 'PRI',
                    fk: fks.find(f => f.COLUMN_NAME === c.COLUMN_NAME)
                }))
            };
        }

        console.log(JSON.stringify(schema, null, 2));
        process.exit(0);
    } catch (error) {
        console.error('Error fetching schema:', error);
        process.exit(1);
    }
};

getSchemaDetails();
