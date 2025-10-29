#!/usr/bin/env node

/**
 * Script to ensure a default admin account exists in Activepieces
 * This script creates an admin user if none exists
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const DEFAULT_ADMIN_EMAIL = process.env.ACTIVEPIECES_ADMIN_EMAIL || 'admin@activepieces.com';
const DEFAULT_ADMIN_PASSWORD = process.env.ACTIVEPIECES_ADMIN_PASSWORD || 'admin123456';
const DEFAULT_ADMIN_FIRST_NAME = process.env.ACTIVEPIECES_ADMIN_FIRST_NAME || 'Admin';
const DEFAULT_ADMIN_LAST_NAME = process.env.ACTIVEPIECES_ADMIN_LAST_NAME || 'User';

console.log('🔧 Ensuring default admin account exists...');

// Check if we're in the right directory
if (!fs.existsSync('package.json') || !fs.existsSync('packages/server/api')) {
    console.error('❌ Please run this script from the Activepieces root directory');
    process.exit(1);
}

// Check if the server is running
function isServerRunning() {
    try {
        execSync('curl -s http://localhost:3000/health > /dev/null 2>&1', { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
}

// Wait for server to be ready
function waitForServer(maxAttempts = 30) {
    console.log('⏳ Waiting for server to be ready...');
    
    for (let i = 0; i < maxAttempts; i++) {
        if (isServerRunning()) {
            console.log('✅ Server is ready');
            return true;
        }
        console.log(`⏳ Attempt ${i + 1}/${maxAttempts} - Server not ready yet...`);
        execSync('sleep 2', { stdio: 'inherit' });
    }
    
    console.error('❌ Server did not start within expected time');
    return false;
}

// Create admin user via API
async function createAdminUser() {
    const adminData = {
        email: DEFAULT_ADMIN_EMAIL,
        password: DEFAULT_ADMIN_PASSWORD,
        firstName: DEFAULT_ADMIN_FIRST_NAME,
        lastName: DEFAULT_ADMIN_LAST_NAME,
        trackEvents: false,
        platformId: null,
        newsLetter: false,
        provider: 'EMAIL'
    };

    try {
        console.log('📝 Creating admin user...');
        
        const response = await fetch('http://localhost:3000/v1/authentication/sign-up', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(adminData)
        });

        if (response.ok) {
            const result = await response.json();
            console.log('✅ Admin user created successfully!');
            console.log(`📧 Email: ${DEFAULT_ADMIN_EMAIL}`);
            console.log(`🔑 Password: ${DEFAULT_ADMIN_PASSWORD}`);
            console.log(`👤 Name: ${DEFAULT_ADMIN_FIRST_NAME} ${DEFAULT_ADMIN_LAST_NAME}`);
            return true;
        } else {
            const error = await response.text();
            if (error.includes('already exists') || error.includes('duplicate')) {
                console.log('ℹ️  Admin user already exists');
                return true;
            } else {
                console.error('❌ Failed to create admin user:', error);
                return false;
            }
        }
    } catch (error) {
        console.error('❌ Error creating admin user:', error.message);
        return false;
    }
}

// Check if admin user exists
async function checkAdminExists() {
    try {
        console.log('🔍 Checking if admin user exists...');
        
        const response = await fetch('http://localhost:3000/v1/authentication/sign-in', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: DEFAULT_ADMIN_EMAIL,
                password: DEFAULT_ADMIN_PASSWORD
            })
        });

        if (response.ok) {
            console.log('✅ Admin user already exists and credentials are valid');
            return true;
        } else {
            console.log('ℹ️  Admin user does not exist or credentials are invalid');
            return false;
        }
    } catch (error) {
        console.log('ℹ️  Could not verify admin user existence:', error.message);
        return false;
    }
}

// Main execution
async function main() {
    try {
        // Check if server is running
        if (!isServerRunning()) {
            console.log('🚀 Starting Activepieces server...');
            console.log('   Run "npm start" in another terminal and wait for the server to be ready');
            console.log('   Then run this script again');
            process.exit(0);
        }

        // Wait for server to be ready
        if (!waitForServer()) {
            process.exit(1);
        }

        // Check if admin already exists
        const adminExists = await checkAdminExists();
        
        if (adminExists) {
            console.log('✅ Default admin account is ready!');
            console.log(`📧 Email: ${DEFAULT_ADMIN_EMAIL}`);
            console.log(`🔑 Password: ${DEFAULT_ADMIN_PASSWORD}`);
            return;
        }

        // Create admin user
        const success = await createAdminUser();
        
        if (success) {
            console.log('');
            console.log('🎉 Default admin account setup complete!');
            console.log('');
            console.log('You can now:');
            console.log('1. Go to http://localhost:4200');
            console.log(`2. Sign in with email: ${DEFAULT_ADMIN_EMAIL}`);
            console.log(`3. Use password: ${DEFAULT_ADMIN_PASSWORD}`);
            console.log('4. Access the platform admin console');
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

