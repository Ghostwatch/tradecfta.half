const { body, param, query } = require('express-validator');

const userValidation = {
    createUser: [
        body('firstName')
            .trim()
            .notEmpty().withMessage('First name is required')
            .isLength({ max: 50 }).withMessage('First name must be 50 characters or less'),
        body('lastName')
            .trim()
            .notEmpty().withMessage('Last name is required')
            .isLength({ max: 50 }).withMessage('Last name must be 50 characters or less'),
        body('email')
            .trim()
            .isEmail().withMessage('Valid email is required')
            .normalizeEmail()
            .isLength({ max: 255 }).withMessage('Email must be 255 characters or less'),
        body('phoneNumber')
            .optional()
            .trim()
            .matches(/^[+]?[\d\s-]+$/).withMessage('Invalid phone number format')
            .isLength({ max: 20 }).withMessage('Phone number must be 20 characters or less'),
        body('password')
            .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
            .isLength({ max: 72 }).withMessage('Password must be 72 characters or less')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
            .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
        body('role')
            .isIn(['user', 'admin', 'vendor']).withMessage('Invalid role'),
        body('status')
            .isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
    ],

    updateUser: [
        param('id')
            .isUUID(4).withMessage('Invalid user ID'),
        body('firstName')
            .optional()
            .trim()
            .notEmpty().withMessage('First name cannot be empty')
            .isLength({ max: 50 }).withMessage('First name must be 50 characters or less'),
        body('lastName')
            .optional()
            .trim()
            .notEmpty().withMessage('Last name cannot be empty')
            .isLength({ max: 50 }).withMessage('Last name must be 50 characters or less'),
        body('email')
            .optional()
            .trim()
            .isEmail().withMessage('Valid email is required')
            .normalizeEmail()
            .isLength({ max: 255 }).withMessage('Email must be 255 characters or less'),
        body('phoneNumber')
            .optional()
            .trim()
            .matches(/^[+]?[\d\s-]+$/).withMessage('Invalid phone number format')
            .isLength({ max: 20 }).withMessage('Phone number must be 20 characters or less'),
        body('role')
            .optional()
            .isIn(['user', 'admin', 'vendor']).withMessage('Invalid role'),
        body('status')
            .optional()
            .isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
    ],

    getUsers: [
        query('page')
            .optional()
            .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
        query('search')
            .optional()
            .trim()
            .isLength({ max: 255 }).withMessage('Search term must be 255 characters or less'),
        query('role')
            .optional()
            .isIn(['user', 'admin', 'vendor']).withMessage('Invalid role'),
        query('status')
            .optional()
            .isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
    ],

    getUser: [
        param('id')
            .isUUID(4).withMessage('Invalid user ID')
    ],

    deleteUser: [
        param('id')
            .isUUID(4).withMessage('Invalid user ID')
    ],

    resetPassword: [
        param('id')
            .isUUID(4).withMessage('Invalid user ID'),
        body('newPassword')
            .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
            .isLength({ max: 72 }).withMessage('Password must be 72 characters or less')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
            .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
    ],

    verifyEmail: [
        param('id')
            .isUUID(4).withMessage('Invalid user ID')
    ]
};

module.exports = userValidation;
