import db, { dbReady } from './database/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationFile = path.join(__dirname, 'database', 'migrations', '003_add_teacher_details.sql');
const migrationSql = fs.readFileSync(migrationFile, 'utf8');

async function runMigration() {
    try {
        console.log('Waiting for database connection...');
        await dbReady;
        console.log('Running migration...');
        const statements = migrationSql.split(';').filter(s => s.trim());
        for (const statement of statements) {
            if (statement.trim()) {
                await db.run(statement);
            }
        }
        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        process.exit();
    }
}

runMigration();
