import db from './database/db.js';

console.log('\n=== CLEANING UP OLD DATA ===\n');

async function cleanup() {
    try {
        // Delete all existing students (they have old schema)
        const result = await db.run('DELETE FROM students');
        console.log(`✓ Deleted ${result.changes} students with old schema`);

        // Also delete their user accounts (user_id 7, 8, 11 from the inspection)
        await db.run('DELETE FROM users WHERE id IN (7, 8, 11)');
        console.log('✓ Deleted corresponding user accounts');

        console.log('\n✅ Database cleaned! You can now create new students with the new schema.');
        console.log('   (faculty + semester instead of class + section)\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

cleanup();
