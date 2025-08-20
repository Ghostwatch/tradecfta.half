const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createConnection } = require('../../shared/config/database');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3760;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const connection = await createConnection({ database: 'logistics_db' });
    await connection.ping();
    await connection.end();
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', database: 'disconnected', error: error.message });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Logistics service listening on port ${port}`);
});
