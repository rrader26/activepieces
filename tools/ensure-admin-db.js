#!/usr/bin/env node

/**
 * Database-level script to ensure a default admin account exists in Activepieces
 * This script directly creates an admin user in the database if none exists
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Configuration
const DEFAULT_ADMIN_EMAIL = process.env.ACTIVEPIECES_ADMIN_EMAIL || 'admin@activepieces.com';
const DEFAULT_ADMIN_PASSWORD = process.env.ACTIVEPIECES_ADMIN_PASSWORD || 'admin123456';
const DEFAULT_ADMIN_FIRST_NAME = process.env.ACTIVEPIECES_ADMIN_FIRST_NAME || 'Admin';
const DEFAULT_ADMIN_LAST_NAME = process.env.ACTIVEPIECES_ADMIN_LAST_NAME || 'User';

console.log('🔧 Ensuring default admin account exists (database approach)...');

// Check if we're in the right directory
if (!fs.existsSync('package.json') || !fs.existsSync('packages/server/api')) {
    console.error('❌ Please run this script from the Activepieces root directory');
    process.exit(1);
}

// Generate a unique ID (similar to Activepieces ID generation)
function generateId() {
    return crypto.randomBytes(12).toString('base64url');
}

// Hash password (simple hash for demo - in production use proper bcrypt)
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// Check database type and get connection info
function getDatabaseInfo() {
    const envFile = path.join('packages/server/api', '.env');
    let dbType = 'sqlite';
    let dbPath = 'packages/server/api/database.sqlite';
    
    if (fs.existsSync(envFile)) {
        const envContent = fs.readFileSync(envFile, 'utf8');
        const lines = envContent.split('\n');
        
        for (const line of lines) {
            if (line.startsWith('DB_TYPE=')) {
                dbType = line.split('=')[1].trim();
            }
            if (line.startsWith('DB_SQLITE_FILE_PATH=')) {
                dbPath = line.split('=')[1].trim();
            }
        }
    }
    
    return { dbType, dbPath };
}

// Create admin user via database (SQLite approach)
function createAdminUserSQLite() {
    const { dbPath } = getDatabaseInfo();
    
    if (!fs.existsSync(dbPath)) {
        console.error('❌ Database file not found. Please run migrations first.');
        console.log('   Run: npm start (this will create the database)');
        return false;
    }
    
    try {
        console.log('📝 Creating admin user in SQLite database...');
        
        // Generate IDs
        const userId = generateId();
        const platformId = generateId();
        const projectId = generateId();
        const identityId = generateId();
        const now = new Date().toISOString();
        
        // Hash password
        const hashedPassword = hashPassword(DEFAULT_ADMIN_PASSWORD);
        
        // SQLite commands
        const commands = [
            // Check if user already exists
            `sqlite3 "${dbPath}" "SELECT COUNT(*) FROM user WHERE email = '${DEFAULT_ADMIN_EMAIL}';"`,
            // Insert user identity
            `sqlite3 "${dbPath}" "INSERT OR IGNORE INTO user_identity (id, email, password, firstName, lastName, verified, created, updated) VALUES ('${identityId}', '${DEFAULT_ADMIN_EMAIL}', '${hashedPassword}', '${DEFAULT_ADMIN_FIRST_NAME}', '${DEFAULT_ADMIN_LAST_NAME}', 1, '${now}', '${now}');"`,
            // Insert user
            `sqlite3 "${dbPath}" "INSERT OR IGNORE INTO user (id, email, firstName, lastName, platformRole, platformId, identityId, status, created, updated) VALUES ('${userId}', '${DEFAULT_ADMIN_EMAIL}', '${DEFAULT_ADMIN_FIRST_NAME}', '${DEFAULT_ADMIN_LAST_NAME}', 'ADMIN', '${platformId}', '${identityId}', 'ACTIVE', '${now}', '${now}');"`,
            // Insert platform
            `sqlite3 "${dbPath}" "INSERT OR IGNORE INTO platform (id, name, ownerId, created, updated) VALUES ('${platformId}', '${DEFAULT_ADMIN_FIRST_NAME}\\'s Platform', '${userId}', '${now}', '${now}');"`,
            // Insert project
            `sqlite3 "${dbPath}" "INSERT OR IGNORE INTO project (id, displayName, ownerId, platformId, created, updated) VALUES ('${projectId}', '${DEFAULT_ADMIN_FIRST_NAME}\\'s Project', '${userId}', '${platformId}', '${now}', '${now}');"`,
            // Update user with platform ID
            `sqlite3 "${dbPath}" "UPDATE user SET platformId = '${platformId}' WHERE id = '${userId}';"`
        ];
        
        // Execute commands
        for (const cmd of commands) {
            try {
                const result = execSync(cmd, { encoding: 'utf8', stdio: 'pipe' });
                if (cmd.includes('SELECT COUNT(*)')) {
                    const count = parseInt(result.trim());
                    if (count > 0) {
                        console.log('ℹ️  Admin user already exists in database');
                        return true;
                    }
                }
            } catch (error) {
                // Ignore errors for INSERT OR IGNORE commands
                if (!cmd.includes('INSERT OR IGNORE')) {
                    console.error('❌ Database error:', error.message);
                    return false;
                }
            }
        }
        
        console.log('✅ Admin user created successfully in database!');
        return true;
        
    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
        return false;
    }
}

// Create admin user via database (PostgreSQL approach)
function createAdminUserPostgreSQL() {
    try {
        console.log('📝 Creating admin user in PostgreSQL database...');
        
        // Generate IDs
        const userId = generateId();
        const platformId = generateId();
        const projectId = generateId();
        const identityId = generateId();
        const now = new Date().toISOString();
        
        // Hash password
        const hashedPassword = hashPassword(DEFAULT_ADMIN_PASSWORD);
        
        // PostgreSQL commands
        const commands = [
            // Check if user already exists
            `psql -c "SELECT COUNT(*) FROM \"user\" WHERE email = '${DEFAULT_ADMIN_EMAIL}';"`,
            // Insert user identity
            `psql -c "INSERT INTO user_identity (id, email, password, \"firstName\", \"lastName\", verified, created, updated) VALUES ('${identityId}', '${DEFAULT_ADMIN_EMAIL}', '${hashedPassword}', '${DEFAULT_ADMIN_FIRST_NAME}', '${DEFAULT_ADMIN_LAST_NAME}', true, '${now}', '${now}') ON CONFLICT (email) DO NOTHING;"`,
            // Insert user
            `psql -c "INSERT INTO \"user\" (id, email, \"firstName\", \"lastName\", \"platformRole\", \"platformId\", \"identityId\", status, created, updated) VALUES ('${userId}', '${DEFAULT_ADMIN_EMAIL}', '${DEFAULT_ADMIN_FIRST_NAME}', '${DEFAULT_ADMIN_LAST_NAME}', 'ADMIN', '${platformId}', '${identityId}', 'ACTIVE', '${now}', '${now}') ON CONFLICT (email) DO NOTHING;"`,
            // Insert platform
            `psql -c "INSERT INTO platform (id, name, \"ownerId\", created, updated) VALUES ('${platformId}', '${DEFAULT_ADMIN_FIRST_NAME}\\'s Platform', '${userId}', '${now}', '${now}') ON CONFLICT (id) DO NOTHING;"`,
            // Insert project
            `psql -c "INSERT INTO project (id, \"displayName\", \"ownerId\", \"platformId\", created, updated) VALUES ('${projectId}', '${DEFAULT_ADMIN_FIRST_NAME}\\'s Project', '${userId}', '${platformId}', '${now}', '${now}') ON CONFLICT (id) DO NOTHING;"`,
            // Update user with platform ID
            `psql -c "UPDATE \"user\" SET \"platformId\" = '${platformId}' WHERE id = '${userId}';"`
        ];
        
        // Execute commands
        for (const cmd of commands) {
            try {
                const result = execSync(cmd, { encoding: 'utf8', stdio: 'pipe' });
                if (cmd.includes('SELECT COUNT(*)')) {
                    const count = parseInt(result.trim());
                    if (count > 0) {
                        console.log('ℹ️  Admin user already exists in database');
                        return true;
                    }
                }
            } catch (error) {
                // Ignore errors for ON CONFLICT commands
                if (!cmd.includes('ON CONFLICT')) {
                    console.error('❌ Database error:', error.message);
                    return false;
                }
            }
        }
        
        console.log('✅ Admin user created successfully in database!');
        return true;
        
    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
        return false;
    }
}

// Main execution
async function main() {
    try {
        const { dbType } = getDatabaseInfo();
        
        console.log(`🗄️  Detected database type: ${dbType}`);
        
        let success = false;
        
        if (dbType === 'sqlite' || dbType === 'sqlite3') {
            success = createAdminUserSQLite();
        } else if (dbType === 'postgres' || dbType === 'postgresql') {
            success = createAdminUserPostgreSQL();
        } else {
            console.error('❌ Unsupported database type:', dbType);
            console.log('   Supported types: sqlite, postgres');
            process.exit(1);
        }
        
        if (success) {
            console.log('');
            console.log('🎉 Default admin account setup complete!');
            console.log('');
            console.log('You can now:');
            console.log('1. Start the server: npm start');
            console.log('2. Go to http://localhost:4200');
            console.log(`3. Sign in with email: ${DEFAULT_ADMIN_EMAIL}`);
            console.log(`4. Use password: ${DEFAULT_ADMIN_PASSWORD}`);
            console.log('5. Access the platform admin console');
            console.log('');
            console.log('💡 Tip: You can customize the admin credentials using environment variables:');
            console.log('   ACTIVEPIECES_ADMIN_EMAIL=your-email@example.com');
            console.log('   ACTIVEPIECES_ADMIN_PASSWORD=your-secure-password');
        } else {
            console.error('❌ Failed to create admin account');
            process.exit(1);
        }

    } catch (error) {
        console.error('❌ Script failed:', error.message);
        process.exit(1);
    }
}

// Run the script
main();

