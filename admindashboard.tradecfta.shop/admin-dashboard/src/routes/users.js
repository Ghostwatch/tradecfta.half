const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { sendMail } = require('../utils/mailer');
const { generateHash, comparePassword } = require('../utils/password');
const { generateToken, verifyToken } = require('../utils/token');
const { pool } = require('../config/db');
const logger = require('../utils/logger');

// GET /api/users - Get all users with pagination and filtering
router.get('/', [auth, admin], async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const searchTerm = req.query.search || '';
        const roleFilter = req.query.role || '';
        const statusFilter = req.query.status || '';

        // Build the WHERE clause based on filters
        let whereClause = '';
        const queryParams = [];

        if (searchTerm) {
            whereClause += ` AND (
                LOWER(first_name) LIKE LOWER($${queryParams.length + 1}) OR 
                LOWER(last_name) LIKE LOWER($${queryParams.length + 1}) OR 
                LOWER(email) LIKE LOWER($${queryParams.length + 1})
            )`;
            queryParams.push(`%${searchTerm}%`);
        }

        if (roleFilter) {
            whereClause += ` AND role = $${queryParams.length + 1}`;
            queryParams.push(roleFilter);
        }

        if (statusFilter) {
            whereClause += ` AND status = $${queryParams.length + 1}`;
            queryParams.push(statusFilter);
        }

        // Get total count for pagination
        const countQuery = `
            SELECT COUNT(*) 
            FROM users 
            WHERE deleted_at IS NULL${whereClause}
        `;
        const countResult = await pool.query(countQuery, queryParams);
        const totalItems = parseInt(countResult.rows[0].count);

        // Get paginated users
        const usersQuery = `
            SELECT 
                id, first_name, last_name, email, phone_number,
                role, status, email_verified, last_login_at,
                created_at, updated_at
            FROM users
            WHERE deleted_at IS NULL${whereClause}
            ORDER BY created_at DESC
            LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
        `;
        queryParams.push(limit, offset);

        const usersResult = await pool.query(usersQuery, queryParams);

        return res.json({
            items: usersResult.rows,
            pagination: {
                total: totalItems,
                page,
                limit,
                pages: Math.ceil(totalItems / limit)
            }
        });
    } catch (error) {
        logger.error('Error fetching users:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', [auth, admin], async (req, res) => {
    try {
        const userId = req.params.id;
        const query = `
            SELECT 
                id, first_name, last_name, email, phone_number,
                role, status, email_verified, last_login_at,
                created_at, updated_at
            FROM users
            WHERE id = $1 AND deleted_at IS NULL
        `;
        const result = await pool.query(query, [userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.json(result.rows[0]);
    } catch (error) {
        logger.error('Error fetching user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/users - Create new user
router.post('/', [
    auth, 
    admin,
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('phoneNumber').trim().optional(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').isIn(['user', 'admin', 'vendor']).withMessage('Invalid role'),
    body('status').isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            firstName,
            lastName,
            email,
            phoneNumber,
            password,
            role,
            status
        } = req.body;

        // Check if email already exists
        const emailCheck = await pool.query(
            'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
            [email]
        );

        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Generate password hash
        const passwordHash = await generateHash(password);

        // Create user
        const query = `
            INSERT INTO users (
                first_name, last_name, email, phone_number,
                password_hash, role, status,
                created_by
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
        `;

        const values = [
            firstName,
            lastName,
            email,
            phoneNumber,
            passwordHash,
            role,
            status,
            req.user.id
        ];

        const result = await pool.query(query, values);
        const userId = result.rows[0].id;

        // Send welcome email
        await sendMail({
            to: email,
            subject: 'Welcome to Trade CFTA',
            template: 'welcome',
            context: {
                name: firstName,
                verificationLink: `${process.env.FRONTEND_URL}/verify-email?token=${generateToken({ userId })}`
            }
        });

        return res.status(201).json({
            message: 'User created successfully',
            userId
        });
    } catch (error) {
        logger.error('Error creating user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/users/:id - Update user
router.put('/:id', [
    auth,
    admin,
    body('firstName').trim().optional().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').trim().optional().notEmpty().withMessage('Last name cannot be empty'),
    body('email').trim().optional().isEmail().withMessage('Valid email is required'),
    body('phoneNumber').trim().optional(),
    body('role').optional().isIn(['user', 'admin', 'vendor']).withMessage('Invalid role'),
    body('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const updates = req.body;

        // Check if user exists
        const userCheck = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // If email is being updated, check if new email is available
        if (updates.email) {
            const emailCheck = await pool.query(
                'SELECT id FROM users WHERE email = $1 AND id != $2 AND deleted_at IS NULL',
                [updates.email, userId]
            );

            if (emailCheck.rows.length > 0) {
                return res.status(400).json({ error: 'Email already registered' });
            }
        }

        // Build update query
        const updateFields = [];
        const values = [];
        let paramCount = 1;

        for (const [key, value] of Object.entries(updates)) {
            if (value !== undefined && !['password', 'id'].includes(key)) {
                // Convert camelCase to snake_case for database
                const dbField = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                updateFields.push(`${dbField} = $${paramCount}`);
                values.push(value);
                paramCount++;
            }
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        values.push(req.user.id); // updated_by
        values.push(userId);

        const query = `
            UPDATE users
            SET 
                ${updateFields.join(', ')},
                updated_at = CURRENT_TIMESTAMP,
                updated_by = $${paramCount}
            WHERE id = $${paramCount + 1}
            RETURNING id
        `;

        await pool.query(query, values);

        return res.json({
            message: 'User updated successfully',
            userId
        });
    } catch (error) {
        logger.error('Error updating user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/users/:id - Soft delete user
router.delete('/:id', [auth, admin], async (req, res) => {
    try {
        const userId = req.params.id;

        // Check if user exists and not already deleted
        const userCheck = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Soft delete user
        const query = `
            UPDATE users
            SET 
                deleted_at = CURRENT_TIMESTAMP,
                deleted_by = $1,
                status = 'inactive'
            WHERE id = $2
            RETURNING id
        `;

        await pool.query(query, [req.user.id, userId]);

        return res.json({
            message: 'User deleted successfully',
            userId
        });
    } catch (error) {
        logger.error('Error deleting user:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/users/:id/reset-password - Reset user's password (admin only)
router.post('/:id/reset-password', [
    auth,
    admin,
    body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const { newPassword } = req.body;

        // Check if user exists
        const userCheck = await pool.query(
            'SELECT id, email, first_name FROM users WHERE id = $1 AND deleted_at IS NULL',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = userCheck.rows[0];

        // Generate new password hash
        const passwordHash = await generateHash(newPassword);

        // Update password
        const query = `
            UPDATE users
            SET 
                password_hash = $1,
                password_reset_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP,
                updated_by = $2
            WHERE id = $3
        `;

        await pool.query(query, [passwordHash, req.user.id, userId]);

        // Send password reset notification
        await sendMail({
            to: user.email,
            subject: 'Your Password Has Been Reset',
            template: 'password-reset',
            context: {
                name: user.first_name,
                loginLink: `${process.env.FRONTEND_URL}/login`
            }
        });

        return res.json({
            message: 'Password reset successfully',
            userId
        });
    } catch (error) {
        logger.error('Error resetting password:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/users/:id/verify-email - Verify user's email
router.post('/:id/verify-email', [auth, admin], async (req, res) => {
    try {
        const userId = req.params.id;

        // Check if user exists
        const userCheck = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Mark email as verified
        const query = `
            UPDATE users
            SET 
                email_verified = true,
                email_verified_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP,
                updated_by = $1
            WHERE id = $2
        `;

        await pool.query(query, [req.user.id, userId]);

        return res.json({
            message: 'Email verified successfully',
            userId
        });
    } catch (error) {
        logger.error('Error verifying email:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
