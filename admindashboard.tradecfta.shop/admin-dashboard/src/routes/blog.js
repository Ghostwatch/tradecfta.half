const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');

// List all routes
router.get('/', isAuthenticated, (req, res) => {
  res.render('blog/list', {
    pageTitle: 'Blog Posts',
    user: req.user,
  });
});

module.exports = router;
