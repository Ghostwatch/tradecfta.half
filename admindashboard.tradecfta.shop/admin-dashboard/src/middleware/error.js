const createError = require('http-errors');
const logger = require('../utils/logger');

// Error handling middleware
const errorHandler = (err, req, res, next) => {
    // Log error
    logger.error(err.stack);

    // Default error
    let statusCode = err.status || 500;
    let message = err.message || 'Internal Server Error';

    // Handle specific error types
    if (err instanceof createError.HttpError) {
        statusCode = err.status;
        message = err.message;
    }

    // API error response
    if (req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1)) {
        return res.status(statusCode).json({
            success: false,
            message: message,
            errors: err.errors || null
        });
    }

    // Web error response
    res.status(statusCode);
    res.render('error', {
        layout: 'error',
        pageTitle: `${statusCode} - ${message}`,
        error: {
            status: statusCode,
            message: message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : null
        }
    });
};

// 404 handler
const notFoundHandler = (req, res, next) => {
    next(createError(404));
};

// Validation error handler
const validationErrorHandler = (err, req, res, next) => {
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Validation Error',
            errors: err.errors
        });
    }
    next(err);
};

module.exports = {
    errorHandler,
    notFoundHandler,
    validationErrorHandler
};
