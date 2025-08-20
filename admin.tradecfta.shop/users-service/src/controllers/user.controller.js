const User = require('../models/user.model');
const logger = require('../utils/logger');
const jwt = require('jsonwebtoken');

class UserController {
  static async register(req, res) {
    try {
      const { username, email, password, firstName, lastName } = req.body;
      
      const user = await User.create({
        username,
        email_address: email,
        password_hash: password,
        first_name: firstName,
        last_name: lastName
      });

      // Remove sensitive data before sending response
      const userData = user.toJSON();
      delete userData.password_hash;

      res.status(201).json(userData);
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(400).json({ error: 'Failed to register user' });
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ where: { email_address: email } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValid = await user.validatePassword(password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Update login stats
      user.last_login_at = new Date();
      user.login_count += 1;
      await user.save();

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, userType: user.user_type },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      res.json({ token });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  }

  static async logout(req, res) {
    // In a real application, you might want to invalidate the token
    res.json({ message: 'Logged out successfully' });
  }

  static async getAllUsers(req, res) {
    try {
      const users = await User.findAll({
        attributes: { exclude: ['password_hash'] }
      });
      res.json(users);
    } catch (error) {
      logger.error('Error fetching users:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  }

  static async getUserById(req, res) {
    try {
      const user = await User.findByPk(req.params.id, {
        attributes: { exclude: ['password_hash'] }
      });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      res.json(user);
    } catch (error) {
      logger.error('Error fetching user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  }

  static async updateUser(req, res) {
    try {
      const user = await User.findByPk(req.params.id);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const updateData = req.body;
      delete updateData.password_hash; // Don't allow password updates through this endpoint
      
      await user.update(updateData);
      
      const userData = user.toJSON();
      delete userData.password_hash;
      
      res.json(userData);
    } catch (error) {
      logger.error('Error updating user:', error);
      res.status(500).json({ error: 'Failed to update user' });
    }
  }

  static async deleteUser(req, res) {
    try {
      const user = await User.findByPk(req.params.id);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      await user.destroy();
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      logger.error('Error deleting user:', error);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }
}

module.exports = UserController;
