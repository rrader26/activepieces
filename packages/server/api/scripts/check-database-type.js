/**
 * Script to check what database type is being detected
 * Run: node packages/server/api/scripts/check-database-type.js
 */

// This simulates what the system.get() call would return
const env = process.env;
const dbType = env.AP_DB_TYPE || 'POSTGRES'; // Default is POSTGRES

console.log('\n========================================');
console.log('DATABASE TYPE CHECK');
console.log('========================================\n');
console.log('AP_DB_TYPE environment variable:', env.AP_DB_TYPE || '(not set - using default: POSTGRES)');
console.log('Detected database type:', dbType);
console.log('\nExpected values:');
console.log('  - POSTGRES (for PostgreSQL)');
console.log('  - SQLITE3 (for SQLite)');
console.log('\nIf you see SQLITE3 but are using PostgreSQL:');
console.log('  Set AP_DB_TYPE=POSTGRES in your environment');
console.log('\n========================================\n');

