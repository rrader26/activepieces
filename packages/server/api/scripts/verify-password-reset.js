/**
 * Script to verify password reset was successful
 * This helps diagnose login issues
 */

const bcrypt = require('bcrypt');

const hash = '$2b$10$VWph6QL3yDJ2ciFoPKmIbey19C63LET9GrZA0h3vqch05QY47kDZ6';

console.log('\n=== Password Reset Verification ===\n');
console.log('Hash format check:');
console.log(`  Format: ${hash.substring(0, 7)}`);
console.log(`  Rounds: ${hash.substring(7, 9)}`);
console.log(`  Valid bcrypt: ${hash.startsWith('$2') ? '✅ YES' : '❌ NO'}`);
console.log(`  Hash length: ${hash.length} characters\n`);

console.log('=== SQL Queries to Run ===\n');

console.log('1. Verify the UPDATE was successful:');
console.log(`   SELECT "email", "verified", "id", SUBSTRING("password", 1, 30) || '...' as hash_prefix`);
console.log(`   FROM "user_identity"`);
console.log(`   WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';\n`);

console.log('2. Check ALL user_identity records (in case of duplicates):');
console.log(`   SELECT "email", "verified", "id" FROM "user_identity" WHERE "email" ILIKE '%admin%';\n`);

console.log('3. Verify the password hash matches what you set:');
console.log(`   SELECT "email",`);
console.log(`          CASE WHEN "password" = '$2b$10$VWph6QL3yDJ2ciFoPKmIbey19C63LET9GrZA0h3vqch05QY47kDZ6' THEN '✅ MATCHES' ELSE '❌ DIFFERENT' END as hash_match,`);
console.log(`          "verified`, 'as is_verified');
console.log(`   FROM "user_identity"`);
console.log(`   WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';\n`);

console.log('4. If verified is false, set it to true:');
console.log(`   UPDATE "user_identity" SET "verified" = true WHERE LOWER(TRIM("email")) = 'admin@activepieces.com';\n`);

console.log('=== Testing Password (if you provide it) ===\n');
const password = process.argv[2];
if (password) {
  bcrypt.compare(password, hash).then(match => {
    console.log(`Password "${password}" matches hash: ${match ? '✅ YES' : '❌ NO'}\n`);
    console.log('If this says NO, you need to:');
    console.log('  1. Generate a new hash with: node reset-admin-password.js admin@activepieces.com YOUR_PASSWORD');
    console.log('  2. Update the database with the new hash\n');
  });
} else {
  console.log('To test your password, run:');
  console.log(`  node verify-password-reset.js YOUR_PASSWORD\n`);
}

console.log('=== Common Issues ===\n');
console.log('1. Account not verified - check "verified" column is true');
console.log('2. Wrong email case - email is stored lowercase');
console.log('3. Multiple records - check for duplicate emails');
console.log('4. Wrong password - the hash must match the password you type');
console.log('5. Database not updated - verify the UPDATE actually ran\n');

