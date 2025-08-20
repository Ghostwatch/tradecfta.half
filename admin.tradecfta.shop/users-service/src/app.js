const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createConnection } = require('../../shared/config/database');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3710;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    console.log('Checking Users service health...');
    const connection = await createConnection({ database: 'users_db' });
    await connection.ping();
    
    // Get some basic database info
    const [dbStatus] = await connection.query('SELECT COUNT(*) as userCount FROM users');
    const [dbInfo] = await connection.query('SELECT VERSION() as version');
    
    await connection.end();
    
    const status = {
      service: {
        name: 'Users Service',
        port: port,
        status: 'healthy',
        timestamp: new Date().toISOString()
      },
      database: {
        name: 'users_db',
        status: 'connected',
        version: dbInfo.version,
        userCount: dbStatus.userCount,
        connectionId: connection.threadId
      }
    };
    
    console.log('Health Check Result:', JSON.stringify(status, null, 2));
    res.json(status);
  } catch (error) {
    console.error('Health Check Failed:', error.message);
    res.status(500).json({
      service: {
        name: 'Users Service',
        port: port,
        status: 'unhealthy',
        timestamp: new Date().toISOString()
      },
      database: {
        name: 'users_db',
        status: 'disconnected',
        error: error.message
      }
    });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Users service listening on port ${port}`);
});
