const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

async function updatePasswords() {
    try {
        const pool = await getPool();

        console.log('Updating passwords for existing users...\n');

        // Define passwords for each user
        const users = [
            { email: 'admin@insurer.com', password: 'admin123' },
            { email: 'adj.smith@insurer.com', password: 'adjuster123' },
            { email: 'mgmt@citymotors.com', password: 'garage123' },
            { email: 'tech1@citymotors.com', password: 'tech123' }
        ];

        const salt = await bcrypt.genSalt(10);

        console.log('=== PASSWORD UPDATE SUMMARY ===\n');

        for (const user of users) {
            const hashedPassword = await bcrypt.hash(user.password, salt);

            // Update the password in the database
            await pool.request()
                .input('email', user.email)
                .input('password_hash', hashedPassword)
                .query('UPDATE dbo.users SET password_hash = @password_hash WHERE email = @email');

            console.log(`✓ Updated: ${user.email}`);
            console.log(`  Password: ${user.password}`);
            console.log(`  Hash: ${hashedPassword}\n`);
        }

        console.log('\n=== LOGIN CREDENTIALS ===\n');
        console.log('Administrator:');
        console.log('  Email: admin@insurer.com');
        console.log('  Password: admin123');
        console.log('  Role: administrator\n');

        console.log('Adjuster:');
        console.log('  Email: adj.smith@insurer.com');
        console.log('  Password: adjuster123');
        console.log('  Role: adjuster\n');

        console.log('Garage Manager:');
        console.log('  Email: mgmt@citymotors.com');
        console.log('  Password: garage123');
        console.log('  Role: garage_user\n');

        console.log('Garage Technician:');
        console.log('  Email: tech1@citymotors.com');
        console.log('  Password: tech123');
        console.log('  Role: garage_user\n');

        console.log('All passwords have been updated successfully!');

    } catch (error) {
        console.error('Error updating passwords:', error);
    } finally {
        process.exit(0);
    }
}

updatePasswords();
