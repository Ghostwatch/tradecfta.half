const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// Login validation middleware
const loginValidation = [
    body('email').isEmail().normalizeEmail(),
    body('password').trim().notEmpty()
];

// Login endpoint
router.post('/login', loginValidation, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        // Check user in database
        const [users] = await pool.query(
            'SELECT id, email_address, password_hash, user_type, account_status FROM users WHERE email_address = ?',
            [email]
        );

        const user = users[0];

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        if (user.account_status !== 'Active') {
            return res.status(401).json({ message: 'Account is not active' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Create JWT token
        const token = jwt.sign(
            { 
                userId: user.id,
                userType: user.user_type,
                email: user.email_address
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Update last login
        await pool.query(
            'UPDATE users SET last_login_at = CURRENT_TIMESTAMP, login_count = login_count + 1 WHERE id = ?',
            [user.id]
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                email: user.email_address,
                userType: user.user_type
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
