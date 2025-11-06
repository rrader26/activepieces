/**
 * Script to diagnose password issues
 * Usage: node packages/server/api/scripts/diagnose-password.js <email> <password>
 */

const bcrypt = require('bcrypt');

async function main() {
  const email = (process.argv[2] || 'admin@activepieces.com').toLowerCase().trim();
  const password = process.argv[3];
  const hash = '$2a$12$aSS.fcNSGny5z6ROFY/hjeJ6YSZ/SzRlAp96ovPqF7lW9ihOaEL3S';

  console.log('\n=== Password Diagnosis ===\n');
  console.log(`Email: ${email}`);
  console.log(`Hash format: ${hash.substring(0, 7)}`);
  console.log(`Hash rounds: ${hash.substring(7, 9)}`);
  console.log(`Hash valid: ${hash.startsWith('$2') ? '✅ Yes (bcrypt)' : '❌ No'}\n`);

  if (password) {
    console.log('Testing password against your hash...');
    const matches = await bcrypt.compare(password, hash);
    console.log(`Password match: ${matches ? '✅ MATCHES' : '❌ DOES NOT MATCH'}\n`);
  }

  console.log('=== SQL Queries to Check Database ===\n');
  console.log('1. Check if user_identity exists:');
  console.log(`   SELECT "email", "verified", "id", SUBSTRING("password", 1, 20) || '...' as hash FROM "user_identity" WHERE LOWER(TRIM("email")) = '${email}';\n`);

  console.log('2. Update password with your hash (if user exists):');
  console.log(`   UPDATE "user_identity" SET "password" = '${hash}' WHERE LOWER(TRIM("email")) = '${email}';\n`);

  console.log('3. Ensure account is verified:');
  console.log(`   UPDATE "user_identity" SET "verified" = true WHERE LOWER(TRIM("email")) = '${email}';\n`);

  console.log('=== Generate NEW hash with 10 rounds (Activepieces default) ===\n');
  if (password) {
    const newHash = await bcrypt.hash(password, 10);
    console.log(`New hash (10 rounds): ${newHash}`);
    console.log(`\nUPDATE command:`);
    console.log(`UPDATE "user_identity" SET "password" = '${newHash}' WHERE LOWER(TRIM("email")) = '${email}';`);
    
    const testMatch = await bcrypt.compare(password, newHash);
    console.log(`\n✅ Verification test: ${testMatch ? 'PASSED' : 'FAILED'}\n`);
  } else {
    console.log('Run with password to generate new hash:');
    console.log(`node diagnose-password.js ${email} YOUR_PASSWORD\n`);
  }
}

main().catch(console.error);

