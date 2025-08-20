const express = require('express');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const { sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();

// Login form handler
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
], async (req, res) => {
  // Get validation errors
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.render('auth/login', {
      layout: 'auth',
      pageTitle: 'Login',
      error_msg: errors.array()[0].msg,
      values: req.body,
    });
  }

  try {
    const { email, password } = req.body;
    
    // Temporary admin credentials for testing
    if (email === 'admin@tradecfta.com' && password === 'admin123') {
      // Set user session
      req.session.user = {
        id: 1,
        email,
        name: 'Admin User',
        role: 'admin',
      };
      
      // If there's a returnTo URL, redirect there
      const returnTo = req.session.returnTo || '/dashboard';
      delete req.session.returnTo;
      
      return res.redirect(returnTo);
    }

    // Invalid credentials
    return res.render('auth/login', {
      layout: 'auth',
      pageTitle: 'Login',
      error_msg: 'Invalid email or password',
      values: req.body,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.render('auth/login', {
      layout: 'auth',
      pageTitle: 'Login',
      error_msg: 'An error occurred. Please try again.',
      values: req.body,
    });
  }
});

// Logout handler
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth/login');
  });
});

// Forgot password page
router.get('/forgot-password', (req, res) => {
  res.render('auth/forgot-password', {
    layout: 'auth',
    pageTitle: 'Forgot Password',
  });
});

// Handle forgot password form submission
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
], async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.render('auth/forgot-password', {
      layout: 'auth',
      pageTitle: 'Forgot Password',
      error_msg: errors.array()[0].msg,
      values: req.body,
    });
  }

  try {
    const { email } = req.body;
    
    // For testing purposes - in production, check against your database
    if (email === 'admin@tradecfta.com') {
      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetExpires = Date.now() + 3600000; // 1 hour

      // In production: Save token and expiry to database
      // For now, we'll store it in session (NOT recommended for production)
      req.session.resetToken = {
        email,
        token: resetToken,
        expires: resetExpires,
      };

      // Send reset email
      await sendPasswordResetEmail(email, resetToken, 'Admin User');

      req.flash('success_msg', 'Password reset link sent to your email');
      return res.redirect('/auth/login');
    }

    // Don't reveal if email exists or not
    req.flash('success_msg', 'If an account exists with this email, a password reset link has been sent');
    return res.redirect('/auth/login');
  } catch (err) {
    console.error('Password reset error:', err);
    return res.render('auth/forgot-password', {
      layout: 'auth',
      pageTitle: 'Forgot Password',
      error_msg: 'An error occurred. Please try again.',
      values: req.body,
    });
  }
});

// Reset password page
router.get('/reset-password/:token', (req, res) => {
  const { token } = req.params;
  
  // In production: Verify token from database
  // For now, check session
  if (!req.session.resetToken || 
      req.session.resetToken.token !== token || 
      Date.now() > req.session.resetToken.expires) {
    req.flash('error_msg', 'Password reset token is invalid or has expired');
    return res.redirect('/auth/login');
  }

  res.render('auth/reset-password', {
    layout: 'auth',
    pageTitle: 'Reset Password',
    token,
  });
});

// Handle password reset
router.post('/reset-password', [
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
    .withMessage('Password must contain uppercase, lowercase, number and special character'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
], async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.render('auth/reset-password', {
      layout: 'auth',
      pageTitle: 'Reset Password',
      token: req.body.token,
      error_msg: errors.array()[0].msg,
    });
  }

  try {
    const { token, password } = req.body;

    // In production: Verify token and update password in database
    // For now, check session
    if (!req.session.resetToken || 
        req.session.resetToken.token !== token || 
        Date.now() > req.session.resetToken.expires) {
      req.flash('error_msg', 'Password reset token is invalid or has expired');
      return res.redirect('/auth/login');
    }

    // In production: Update user's password in database
    // For testing, we'll just clear the reset token
    delete req.session.resetToken;

    req.flash('success_msg', 'Password has been reset successfully. Please log in with your new password.');
    return res.redirect('/auth/login');
  } catch (err) {
    console.error('Password reset error:', err);
    return res.render('auth/reset-password', {
      layout: 'auth',
      pageTitle: 'Reset Password',
      token: req.body.token,
      error_msg: 'An error occurred. Please try again.',
    });
  }
});

module.exports = router;
