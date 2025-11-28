const { getPool } = require('../config/db');

async function viewUsers() {
    try {
        const pool = await getPool();

        console.log('Fetching all users from dbo.users...\n');

        const result = await pool.request().query(`
            SELECT user_id, email, first_name, last_name, user_role, mobile_number, is_active, garage_id
            FROM dbo.users
        `);

        if (result.recordset.length === 0) {
            console.log('No users found in the table.');
        } else {
            console.log(`Found ${result.recordset.length} users:\n`);
            result.recordset.forEach((user, index) => {
                console.log(`User ${index + 1}:`);
                console.log(`  ID: ${user.user_id}`);
                console.log(`  Email: ${user.email || 'NULL'}`);
                console.log(`  Name: ${user.first_name || 'NULL'} ${user.last_name || 'NULL'}`);
                console.log(`  Role: ${user.user_role || 'NULL'}`);
                console.log(`  Mobile: ${user.mobile_number || 'NULL'}`);
                console.log(`  Active: ${user.is_active}`);
                console.log(`  Garage ID: ${user.garage_id || 'NULL'}`);
                console.log('');
            });
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit(0);
    }
}

viewUsers();
