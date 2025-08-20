const mysql = require('mysql2/promise');
const logger = require('./logger');

async function createConnection(config) {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'password123',
      database: config.database,
      port: process.env.DB_PORT || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    logger.info(`Connected to ${config.database} database`);
    return connection;
  } catch (error) {
    logger.error(`Database connection error: ${error.message}`);
    throw error;
  }
}

module.exports = { createConnection };
