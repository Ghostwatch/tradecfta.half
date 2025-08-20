const express = require('express');

const router = express.Router();
const auth = require('../middleware/auth');

// Homepage route (redirects to dashboard if authenticated, login if not)
router.get('/', (req, res) => {
  if (req.session.user) {
    res.redirect('/dashboard');
  } else {
    res.redirect('/auth/login');
  }
});

// Dashboard route
router.get('/dashboard', auth, (req, res) => {
  res.render('dashboard', {
    pageTitle: 'Dashboard',
    user: req.session.user,
    breadcrumbs: [{ text: 'Dashboard', url: '/dashboard' }],
    isDashboard: true,
  });
});

// Login page route
router.get('/auth/login', (req, res) => {
  // If already logged in, redirect to dashboard
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  return res.render('auth/login', {
    layout: 'auth',
    pageTitle: 'Login',
  });
});

module.exports = router;
