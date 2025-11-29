/**
 * Test password verification directly
 * This will help verify if the password hash is correct
 * 
 * Usage: node packages/server/api/scripts/test-password-directly.js
 */

const bcrypt = require('bcrypt');

const EMAIL = 'admin@activepieces.com';
const PASSWORD = 'admin123';
const EXPECTED_HASH = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu';

async function testPassword() {
    console.log('\n========================================');
    console.log('DIRECT PASSWORD VERIFICATION TEST');
    console.log('========================================\n');
    
    console.log('Email:', EMAIL);
    console.log('Password to test:', PASSWORD);
    console.log('Expected hash:', EXPECTED_HASH.substring(0, 30) + '...\n');
    
    try {
        // Test 1: Compare password with expected hash
        console.log('Test 1: Comparing password with expected hash...');
        const matches = await bcrypt.compare(PASSWORD, EXPECTED_HASH);
        console.log('Result:', matches ? '✅ MATCH' : '❌ NO MATCH');
        
        if (!matches) {
            console.log('\n❌ ERROR: Password does not match the expected hash!');
            console.log('This means the hash in the database is incorrect.');
            console.log('\nSolution: Run the UPDATE command in fix-admin-login.sql');
            return;
        }
        
        // Test 2: Generate a fresh hash and verify it works
        console.log('\nTest 2: Generating fresh hash...');
        const freshHash = await bcrypt.hash(PASSWORD, 10);
        console.log('Fresh hash:', freshHash);
        
        const freshMatches = await bcrypt.compare(PASSWORD, freshHash);
        console.log('Fresh hash test:', freshMatches ? '✅ MATCH' : '❌ NO MATCH');
        
        console.log('\n========================================');
        console.log('CONCLUSION');
        console.log('========================================\n');
        
        if (matches) {
            console.log('✅ The password hash is CORRECT.');
            console.log('✅ Password "admin123" should work with hash:', EXPECTED_HASH.substring(0, 30) + '...');
            console.log('\nIf login still fails, check:');
            console.log('1. Email case/whitespace in database (should be lowercase)');
            console.log('2. Account verification status (should be true)');
            console.log('3. User status (should be ACTIVE)');
            console.log('4. Platform exists');
            console.log('5. Server logs for specific error code');
            console.log('\nRun: packages/server/api/scripts/debug-login-issue.sql');
        }
        
    } catch (error) {
        console.error('\n❌ Error during test:', error.message);
        console.error(error.stack);
    }
    
    console.log('\n========================================\n');
}

testPassword();

