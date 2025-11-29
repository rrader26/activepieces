/**
 * Verify and fix admin@activepieces.com account
 * This script will:
 * 1. Generate the correct password hash for 'admin123'
 * 2. Provide SQL commands to fix the account
 * 3. Test password verification
 * 
 * Usage: node packages/server/api/scripts/verify-and-fix-admin.js
 */

const bcrypt = require('bcrypt');

const EMAIL = 'admin@activepieces.com';
const PASSWORD = 'admin123';
const EXPECTED_HASH = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu';

async function main() {
    console.log('\n========================================');
    console.log('ADMIN ACCOUNT VERIFICATION & FIX');
    console.log('========================================\n');
    
    console.log('Email:', EMAIL);
    console.log('Password:', PASSWORD);
    console.log('Expected Hash:', EXPECTED_HASH.substring(0, 30) + '...\n');
    
    // Generate a fresh hash to verify it matches
    console.log('Step 1: Generating fresh hash for verification...');
    const freshHash = await bcrypt.hash(PASSWORD, 10);
    console.log('Fresh Hash:', freshHash);
    
    // Test if the expected hash works
    console.log('\nStep 2: Testing password against expected hash...');
    const matchesExpected = await bcrypt.compare(PASSWORD, EXPECTED_HASH);
    console.log('Password matches expected hash:', matchesExpected ? '✅ YES' : '❌ NO');
    
    // Test if fresh hash works
    console.log('\nStep 3: Testing password against fresh hash...');
    const matchesFresh = await bcrypt.compare(PASSWORD, freshHash);
    console.log('Password matches fresh hash:', matchesFresh ? '✅ YES' : '❌ NO');
    
    console.log('\n========================================');
    console.log('SQL COMMANDS TO FIX ACCOUNT');
    console.log('========================================\n');
    
    console.log('1. First, check current state:');
    console.log('   Run: packages/server/api/scripts/fix-admin-login.sql');
    console.log('   (See Step 1 query in that file)\n');
    
    console.log('2. Fix password and verification:');
    console.log('   UPDATE "user_identity"');
    console.log('   SET');
    console.log(`       "password" = '${EXPECTED_HASH}',`);
    console.log('       "verified" = true');
    console.log(`   WHERE LOWER(TRIM("email")) = '${EMAIL.toLowerCase()}';`);
    console.log('');
    
    console.log('3. Verify the fix:');
    console.log('   SELECT');
    console.log('       "email",');
    console.log('       "verified",');
    console.log('       CASE');
    console.log(`           WHEN "password" = '${EXPECTED_HASH}'`);
    console.log("           THEN '✅ Password matches admin123'");
    console.log("           ELSE '❌ Password does NOT match admin123'");
    console.log('       END as password_check');
    console.log('   FROM "user_identity"');
    console.log(`   WHERE LOWER(TRIM("email")) = '${EMAIL.toLowerCase()}';`);
    console.log('');
    
    console.log('========================================');
    console.log('TROUBLESHOOTING');
    console.log('========================================\n');
    
    console.log('If login still fails after fixing password, check:');
    console.log('1. User exists: SELECT * FROM "user" u INNER JOIN "user_identity" ui ON u."identityId" = ui."id" WHERE LOWER(TRIM(ui."email")) = \'admin@activepieces.com\';');
    console.log('2. Platform exists: SELECT * FROM "platform" p INNER JOIN "user" u ON p."ownerId" = u."id" INNER JOIN "user_identity" ui ON u."identityId" = ui."id" WHERE LOWER(TRIM(ui."email")) = \'admin@activepieces.com\';');
    console.log('3. Project exists: SELECT * FROM "project" pr INNER JOIN "user" u ON pr."ownerId" = u."id" INNER JOIN "user_identity" ui ON u."identityId" = ui."id" WHERE LOWER(TRIM(ui."email")) = \'admin@activepieces.com\';');
    console.log('4. User status is ACTIVE: SELECT u."status" FROM "user" u INNER JOIN "user_identity" ui ON u."identityId" = ui."id" WHERE LOWER(TRIM(ui."email")) = \'admin@activepieces.com\';');
    console.log('');
    
    console.log('========================================\n');
}

main().catch((error) => {
    console.error('Error:', error);
    process.exit(1);
});

