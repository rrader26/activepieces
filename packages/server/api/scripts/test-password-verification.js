const bcrypt = require('bcrypt');

// Test if the password matches what's in the database
const password = 'admin123';
const hashInDb = '$2b$10$zOqLTlKgSvobT9hvKMjyz.j24bXJgVvqpd5NSjr3AjFe0YOEC.Suu';

async function testPassword() {
    console.log('\n========================================');
    console.log('PASSWORD VERIFICATION TEST');
    console.log('========================================\n');
    
    console.log('Testing password:', password);
    console.log('Hash in database:', hashInDb.substring(0, 30) + '...');
    console.log('\n');
    
    try {
        const matches = await bcrypt.compare(password, hashInDb);
        console.log('✅ Password comparison result:', matches ? 'MATCH' : 'NO MATCH');
        
        if (!matches) {
            console.log('\n❌ ISSUE FOUND: Password hash does not match!');
            console.log('This could mean:');
            console.log('1. The UPDATE command did not execute correctly');
            console.log('2. The hash in the database is different');
            console.log('3. There\'s whitespace or encoding issues');
        } else {
            console.log('\n✅ Password hash is correct');
            console.log('The issue might be elsewhere:');
            console.log('- Email lookup (case/whitespace)');
            console.log('- Account verification status');
            console.log('- Platform/auth configuration');
            console.log('- Domain restrictions');
        }
    } catch (error) {
        console.error('❌ Error during comparison:', error.message);
    }
    
    console.log('\n========================================\n');
}

testPassword();

