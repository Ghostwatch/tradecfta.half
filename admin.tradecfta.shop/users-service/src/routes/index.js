const userRoutes = require('./user.routes');

function setupRoutes(app) {
  app.use('/api/users', userRoutes);
}

module.exports = {
  setupRoutes
};
