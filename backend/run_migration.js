import db, { dbReady } from './database/db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationFile = path.join(__dirname, 'database', 'migrations', '005_fix_schema.sql');
const migrationSql = fs.readFileSync(migrationFile, 'utf8');

async function runMigration() {
    try {
        console.log('Waiting for database connection...');
        await dbReady;
        console.log('Running migration...');
        const statements = migrationSql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--')); // Basic comment filtering

        for (const statement of statements) {
            if (statement) {
                console.log(`Executing: ${statement.substring(0, 50)}...`);
                await db.exec(statement);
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
