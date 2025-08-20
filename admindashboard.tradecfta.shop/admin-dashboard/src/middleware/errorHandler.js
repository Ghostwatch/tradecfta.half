// Error handling middleware
const errorHandler = (err, req, res, next) => {
    console.error(err.stack);

    // Check if headers have already been sent
    if (res.headersSent) {
        return next(err);
    }

    // Handle different types of errors
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            error: 'Validation Error',
            details: err.errors
        });
    }

    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({
            success: false,
            error: 'Unauthorized Access'
        });
    }

    if (err.name === 'ForbiddenError') {
        return res.status(403).json({
            success: false,
            error: 'Access Forbidden'
        });
    }

    // API errors
    if (req.path.startsWith('/api/')) {
        return res.status(500).json({
            success: false,
            error: 'Internal Server Error'
        });
    }

    // For web routes, render error page
    if (err.status === 404) {
        return res.status(404).render('errors/404', {
            layout: 'error',
            pageTitle: '404 Not Found',
            error: err.message || 'Page not found'
        });
    }

    // Default to 500 server error
    res.status(500).render('errors/500', {
        layout: 'error',
        pageTitle: '500 Server Error',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
};
