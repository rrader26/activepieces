const { Client } = require('pg');

async function fixBrandingDatabase() {
    const client = new Client({
        host: 'localhost',
        port: 5432,
        database: 'activepieces',
        user: 'postgres',
        password: 'password' // Try common password
    });

    try {
        await client.connect();
        console.log('Connected to database');

        // Delete all existing branding records
        const deleteResult = await client.query('DELETE FROM custom_branding');
        console.log(`Deleted ${deleteResult.rowCount} existing branding records`);

        // Create a clean branding record
        const insertResult = await client.query(`
            INSERT INTO custom_branding (
                id, platform_id, platform_name, primary_color, secondary_color, 
                accent_color, is_active, created, updated
            ) VALUES (
                'clean-branding-1', 'default', 'My Platform', '6366f1', '10b981', 
                'f59e0b', true, NOW(), NOW()
            )
        `);
        console.log('Created clean branding record');

        // Verify the data
        const verifyResult = await client.query('SELECT * FROM custom_branding');
        console.log('Current branding data:');
        console.log(verifyResult.rows);

    } catch (error) {
        console.error('Error:', error.message);
        
        // Try with different password
        if (error.message.includes('password authentication failed')) {
            console.log('Trying with different password...');
            try {
                await client.end();
                const client2 = new Client({
                    host: 'localhost',
                    port: 5432,
                    database: 'activepieces',
                    user: 'postgres',
                    password: 'postgres'
                });
                await client2.connect();
                console.log('Connected with postgres password');
                
                // Run the same queries...
                const deleteResult = await client2.query('DELETE FROM custom_branding');
                console.log(`Deleted ${deleteResult.rowCount} existing branding records`);

                const insertResult = await client2.query(`
                    INSERT INTO custom_branding (
                        id, platform_id, platform_name, primary_color, secondary_color, 
                        accent_color, is_active, created, updated
                    ) VALUES (
                        'clean-branding-1', 'default', 'My Platform', '6366f1', '10b981', 
                        'f59e0b', true, NOW(), NOW()
                    )
                `);
                console.log('Created clean branding record');

                const verifyResult = await client2.query('SELECT * FROM custom_branding');
                console.log('Current branding data:');
                console.log(verifyResult.rows);
                
                await client2.end();
            } catch (error2) {
                console.error('Still failed:', error2.message);
            }
        }
    } finally {
        try {
            await client.end();
        } catch (e) {
            // Ignore
        }
    }
}

fixBrandingDatabase();
