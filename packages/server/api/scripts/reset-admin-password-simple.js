const bcrypt = require('bcrypt');

const email = 'admin@activepieces.com';
const newPassword = 'admin123'; // Simple password for local dev

async function generateHash() {
    try {
        const hash = await bcrypt.hash(newPassword, 10);
        
        console.log('\n========================================');
        console.log('ADMIN PASSWORD RESET');
        console.log('========================================\n');
        console.log('Email:', email);
        console.log('New Password:', newPassword);
        console.log('\nBcrypt Hash:');
        console.log(hash);
        console.log('\n----------------------------------------\n');
        console.log('SQL UPDATE COMMAND:');
        console.log('----------------------------------------\n');
        console.log(`UPDATE "user_identity"`);
        console.log(`SET "password" = '${hash}'`);
        console.log(`WHERE LOWER(TRIM("email")) = '${email.toLowerCase()}';`);
        console.log('\n========================================\n');
        
        // Verify the hash works
        const isValid = await bcrypt.compare(newPassword, hash);
        console.log('✅ Hash verification:', isValid ? 'SUCCESS' : 'FAILED');
        console.log('\n');
        
    } catch (error) {
        console.error('Error generating hash:', error);
        process.exit(1);
    }
}

generateHash();

