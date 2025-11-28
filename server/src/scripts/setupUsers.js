const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

async function setupUsers() {
    try {
        const pool = await getPool();

        console.log('Checking users table structure...');

        // Check if users table exists and get its structure
        const tableCheck = await pool.request().query(`
            SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'users'
            ORDER BY ORDINAL_POSITION
        `);

        if (tableCheck.recordset.length === 0) {
            console.log('Users table does not exist. Please create it first.');
            return;
        }

        console.log('\nUsers table structure:');
        tableCheck.recordset.forEach(col => {
            console.log(`  - ${col.COLUMN_NAME} (${col.DATA_TYPE}${col.CHARACTER_MAXIMUM_LENGTH ? `(${col.CHARACTER_MAXIMUM_LENGTH})` : ''})`);
        });

        // Get existing users
        const existingUsers = await pool.request().query('SELECT * FROM dbo.users');
        console.log(`\nFound ${existingUsers.recordset.length} existing users`);

        if (existingUsers.recordset.length > 0) {
            console.log('\nExisting users:');
            existingUsers.recordset.forEach(user => {
                console.log(`  - Username: ${user.username || user.Username || user.user_name}, Role: ${user.role || user.Role || user.user_role || 'N/A'}`);
            });
        }

        // Hash passwords for new users
        const salt = await bcrypt.genSalt(10);
        const adminPassword = await bcrypt.hash('admin123', salt);
        const userPassword = await bcrypt.hash('user123', salt);

        console.log('\n--- NEW HASHED PASSWORDS GENERATED ---');
        console.log('Admin user: username=admin, password=admin123');
        console.log(`Hashed: ${adminPassword}`);
        console.log('\nRegular user: username=user, password=user123');
        console.log(`Hashed: ${userPassword}`);

        // Attempt to identify column names (they might vary)
        const columns = tableCheck.recordset.map(c => c.COLUMN_NAME.toLowerCase());
        const usernameCol = columns.find(c => c.includes('username') || c.includes('user_name') || c === 'username');
        const passwordCol = columns.find(c => c.includes('password') || c.includes('pass'));
        const roleCol = columns.find(c => c.includes('role'));
        const idCol = columns.find(c => c.includes('id'));

        console.log('\n--- DETECTED COLUMNS ---');
        console.log(`ID Column: ${idCol || 'NOT FOUND'}`);
        console.log(`Username Column: ${usernameCol || 'NOT FOUND'}`);
        console.log(`Password Column: ${passwordCol || 'NOT FOUND'}`);
        console.log(`Role Column: ${roleCol || 'NOT FOUND'}`);

        // Provide SQL commands to manually update
        console.log('\n--- SQL COMMANDS TO UPDATE USERS ---');
        if (usernameCol && passwordCol && roleCol) {
            console.log(`\n-- Update or insert admin user:`);
            console.log(`IF EXISTS (SELECT 1 FROM dbo.users WHERE ${usernameCol} = 'admin')`);
            console.log(`    UPDATE dbo.users SET ${passwordCol} = '${adminPassword}', ${roleCol} = 'admin' WHERE ${usernameCol} = 'admin'`);
            console.log(`ELSE`);
            console.log(`    INSERT INTO dbo.users (${usernameCol}, ${passwordCol}, ${roleCol}) VALUES ('admin', '${adminPassword}', 'admin')`);

            console.log(`\n-- Update or insert regular user:`);
            console.log(`IF EXISTS (SELECT 1 FROM dbo.users WHERE ${usernameCol} = 'user')`);
            console.log(`    UPDATE dbo.users SET ${passwordCol} = '${userPassword}', ${roleCol} = 'user' WHERE ${usernameCol} = 'user'`);
            console.log(`ELSE`);
            console.log(`    INSERT INTO dbo.users (${usernameCol}, ${passwordCol}, ${roleCol}) VALUES ('user', '${userPassword}', 'user')`);
        }

        console.log('\n--- PLAIN TEXT CREDENTIALS ---');
        console.log('Admin: username=admin, password=admin123, role=admin');
        console.log('User: username=user, password=user123, role=user');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit(0);
    }
}

setupUsers();
