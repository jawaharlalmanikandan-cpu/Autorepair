const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const pool = await getPool();

        // Get user from database
        const result = await pool.request()
            .input('email', email)
            .query(`
                SELECT user_id, email, password_hash, first_name, last_name, user_role, is_active, garage_id
                FROM dbo.users
                WHERE email = @email
            `);

        if (result.recordset.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = result.recordset[0];

        // Check if user is active
        if (!user.is_active) {
            return res.status(403).json({ error: 'Account is inactive. Please contact administrator.' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Map database role to frontend role
        let role = 'user';
        if (user.user_role === 'administrator') {
            role = 'admin';
        }

        // Return user data (excluding password hash)
        res.json({
            success: true,
            user: {
                id: user.user_id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: role,
                userRole: user.user_role, // Original role from database
                garageId: user.garage_id
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error during login' });
    }
});

// Get current user (for session validation)
router.get('/me', async (req, res) => {
    try {
        // This would normally check a session token
        // For now, just return success
        res.json({ success: true });
    } catch (error) {
        console.error('Auth check error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
