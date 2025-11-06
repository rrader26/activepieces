/**
 * Script to reset admin password in the database
 * Usage: node packages/server/api/scripts/reset-admin-password.js <email> <newPassword>
 * 
 * Example: node packages/server/api/scripts/reset-admin-password.js admin@activepieces.com MyNewPassword123
 */

const bcrypt = require('bcrypt');
const readline = require('readline');

const SALT_ROUNDS = 10;

async function hashPassword(password) {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

function getEmail() {
  return process.argv[2] || 'admin@activepieces.com';
}

function getPassword() {
  return process.argv[3];
}

async function main() {
  const email = getEmail().toLowerCase().trim();
  const newPassword = getPassword();
  
  if (!newPassword) {
    console.error('Error: Please provide a password');
    console.log('Usage: node reset-admin-password.js <email> <newPassword>');
    console.log('Example: node reset-admin-password.js admin@activepieces.com MyNewPassword123');
    process.exit(1);
  }

  console.log(`\nGenerating bcrypt hash for email: ${email}`);
  console.log(`Password length: ${newPassword.length} characters\n`);
  
  const hashedPassword = await hashPassword(newPassword);
  
  console.log('✅ Generated bcrypt hash:');
  console.log(hashedPassword);
  console.log('\n📋 SQL Commands:\n');
  console.log('--- PostgreSQL ---');
  console.log(`UPDATE "user_identity" SET "password" = '${hashedPassword}' WHERE LOWER(TRIM("email")) = '${email}';`);
  console.log('\n--- SQLite ---');
  console.log(`UPDATE "user_identity" SET "password" = '${hashedPassword}' WHERE LOWER(TRIM("email")) = '${email}';`);
  console.log('\n--- Verify the update ---');
  console.log(`SELECT "email", SUBSTRING("password", 1, 20) || '...' as password_hash FROM "user_identity" WHERE LOWER(TRIM("email")) = '${email}';`);
  
  // Test the hash
  const testMatch = await verifyPassword(newPassword, hashedPassword);
  console.log(`\n✅ Password verification test: ${testMatch ? 'PASSED' : 'FAILED'}`);
  console.log(`✅ Hash format check: ${hashedPassword.startsWith('$2') ? 'VALID (bcrypt)' : 'INVALID'}`);
  console.log(`\n💡 Make sure to:`);
  console.log('   1. Copy the SQL command for your database type');
  console.log('   2. Email is stored as lowercase: ' + email);
  console.log('   3. Hash starts with $2 (bcrypt format)');
  console.log('   4. Run the UPDATE command in your database');
  console.log('   5. Verify with the SELECT command\n');
}

main().catch(console.error);

