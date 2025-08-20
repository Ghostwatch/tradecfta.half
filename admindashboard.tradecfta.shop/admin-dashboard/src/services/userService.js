const { pool } = require('../config/db');
const { generateHash } = require('../utils/password');
const { sendMail } = require('../utils/mailer');
const { generateToken } = require('../utils/token');
const logger = require('../utils/logger');

class UserService {
    /**
     * Get users with pagination and filtering
     */
    async getUsers({ page = 1, limit = 10, search = '', role = '', status = '' }) {
        try {
            const offset = (page - 1) * limit;
            const queryParams = [];
            let whereClause = 'WHERE deleted_at IS NULL';

            if (search) {
                whereClause += ` AND (
                    LOWER(first_name) LIKE LOWER($${queryParams.length + 1}) OR 
                    LOWER(last_name) LIKE LOWER($${queryParams.length + 1}) OR 
                    LOWER(email) LIKE LOWER($${queryParams.length + 1})
                )`;
                queryParams.push(`%${search}%`);
            }

            if (role) {
                whereClause += ` AND role = $${queryParams.length + 1}`;
                queryParams.push(role);
            }

            if (status) {
                whereClause += ` AND status = $${queryParams.length + 1}`;
                queryParams.push(status);
            }

            // Get total count
            const countQuery = `
                SELECT COUNT(*) 
                FROM users 
                ${whereClause}
            `;
            const countResult = await pool.query(countQuery, queryParams);
            const totalItems = parseInt(countResult.rows[0].count);

            // Get users
            const usersQuery = `
                SELECT 
                    id, first_name, last_name, email, phone_number,
                    role, status, email_verified, last_login_at,
                    created_at, updated_at
                FROM users
                ${whereClause}
                ORDER BY created_at DESC
                LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
            `;
            queryParams.push(limit, offset);

            const usersResult = await pool.query(usersQuery, queryParams);

            return {
                items: usersResult.rows,
                pagination: {
                    total: totalItems,
                    page,
                    limit,
                    pages: Math.ceil(totalItems / limit)
                }
            };
        } catch (error) {
            logger.error('Error in UserService.getUsers:', error);
            throw error;
        }
    }

    /**
     * Get user by ID
     */
    async getUserById(userId) {
        try {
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
                throw new Error('User not found');
            }

            return result.rows[0];
        } catch (error) {
            logger.error('Error in UserService.getUserById:', error);
            throw error;
        }
    }

    /**
     * Create new user
     */
    async createUser({
        firstName,
        lastName,
        email,
        phoneNumber,
        password,
        role,
        status,
        createdBy
    }) {
        try {
            // Check if email exists
            const emailCheck = await pool.query(
                'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
                [email]
            );

            if (emailCheck.rows.length > 0) {
                throw new Error('Email already registered');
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
                createdBy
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

            return userId;
        } catch (error) {
            logger.error('Error in UserService.createUser:', error);
            throw error;
        }
    }

    /**
     * Update user
     */
    async updateUser(userId, updates, updatedBy) {
        try {
            // Check if user exists
            const userCheck = await pool.query(
                'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
                [userId]
            );

            if (userCheck.rows.length === 0) {
                throw new Error('User not found');
            }

            // If email is being updated, check availability
            if (updates.email) {
                const emailCheck = await pool.query(
                    'SELECT id FROM users WHERE email = $1 AND id != $2 AND deleted_at IS NULL',
                    [updates.email, userId]
                );

                if (emailCheck.rows.length > 0) {
                    throw new Error('Email already registered');
                }
            }

            // Build update query
            const updateFields = [];
            const values = [];
            let paramCount = 1;

            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined && !['password', 'id'].includes(key)) {
                    const dbField = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                    updateFields.push(`${dbField} = $${paramCount}`);
                    values.push(value);
                    paramCount++;
                }
            }

            if (updateFields.length === 0) {
                throw new Error('No valid fields to update');
            }

            values.push(updatedBy); // updated_by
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
            return userId;
        } catch (error) {
            logger.error('Error in UserService.updateUser:', error);
            throw error;
        }
    }

    /**
     * Soft delete user
     */
    async deleteUser(userId, deletedBy) {
        try {
            // Check if user exists and not deleted
            const userCheck = await pool.query(
                'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
                [userId]
            );

            if (userCheck.rows.length === 0) {
                throw new Error('User not found');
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

            await pool.query(query, [deletedBy, userId]);
            return userId;
        } catch (error) {
            logger.error('Error in UserService.deleteUser:', error);
            throw error;
        }
    }

    /**
     * Reset user's password
     */
    async resetPassword(userId, newPassword, updatedBy) {
        try {
            // Check if user exists
            const userCheck = await pool.query(
                'SELECT id, email, first_name FROM users WHERE id = $1 AND deleted_at IS NULL',
                [userId]
            );

            if (userCheck.rows.length === 0) {
                throw new Error('User not found');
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

            await pool.query(query, [passwordHash, updatedBy, userId]);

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

            return userId;
        } catch (error) {
            logger.error('Error in UserService.resetPassword:', error);
            throw error;
        }
    }

    /**
     * Verify user's email
     */
    async verifyEmail(userId, updatedBy) {
        try {
            // Check if user exists
            const userCheck = await pool.query(
                'SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL',
                [userId]
            );

            if (userCheck.rows.length === 0) {
                throw new Error('User not found');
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

            await pool.query(query, [updatedBy, userId]);
            return userId;
        } catch (error) {
            logger.error('Error in UserService.verifyEmail:', error);
            throw error;
        }
    }

    /**
     * Get user stats
     */
    async getUserStats() {
        try {
            const query = `
                SELECT
                    COUNT(*) FILTER (WHERE deleted_at IS NULL) as total_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND role = 'user') as total_customers,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND role = 'vendor') as total_vendors,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND role = 'admin') as total_admins,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'active') as active_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'inactive') as inactive_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'suspended') as suspended_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND email_verified = true) as verified_users,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND created_at >= NOW() - INTERVAL '30 days') as new_users_30d,
                    COUNT(*) FILTER (WHERE deleted_at IS NULL AND last_login_at >= NOW() - INTERVAL '30 days') as active_users_30d
                FROM users
            `;

            const result = await pool.query(query);
            return result.rows[0];
        } catch (error) {
            logger.error('Error in UserService.getUserStats:', error);
            throw error;
        }
    }

    /**
     * Get user activity
     */
    async getUserActivity(userId) {
        try {
            const query = `
                SELECT 
                    'login' as activity_type,
                    created_at as activity_date,
                    ip_address,
                    user_agent,
                    location
                FROM user_logins
                WHERE user_id = $1
                UNION ALL
                SELECT
                    'password_change' as activity_type,
                    updated_at as activity_date,
                    NULL as ip_address,
                    NULL as user_agent,
                    NULL as location
                FROM users
                WHERE id = $1 AND password_reset_at IS NOT NULL
                ORDER BY activity_date DESC
                LIMIT 50
            `;

            const result = await pool.query(query, [userId]);
            return result.rows;
        } catch (error) {
            logger.error('Error in UserService.getUserActivity:', error);
            throw error;
        }
    }
}

module.exports = new UserService();
