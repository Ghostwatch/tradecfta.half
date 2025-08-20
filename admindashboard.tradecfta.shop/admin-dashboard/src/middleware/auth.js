/**
 * Authentication middleware
 * Checks if user is authenticated before allowing access to protected routes
 */
function auth(req, res, next) {
  if (!req.session.user) {
    // Store the requested URL to redirect back after login
    req.session.returnTo = req.originalUrl;
    
    // Redirect to login page
    return res.redirect('/auth/login');
  }
  return next();
}

module.exports = auth;
