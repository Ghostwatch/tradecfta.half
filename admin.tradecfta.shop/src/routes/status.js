const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const router = express.Router();

// Database configurations
const databases = {
    users_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'users_db'
    },
    blog_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'blog_db'
    },
    manufacturers_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'manufacturers_db'
    },
    orders_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'orders_db'
    },
    ads_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'ads_db'
    },
    logistics_db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'tradecfta_user',
        password: process.env.DB_PASSWORD || 'userpassword',
        database: 'logistics_db'
    }
};

// Function to test database connection
async function testConnection(config) {
    try {
        const connection = await mysql.createConnection(config);
        await connection.ping();
        await connection.end();
        return true;
    } catch (error) {
        console.error(`Error connecting to ${config.database}:`, error.message);
        return false;
    }
}

// Endpoint to check all database connections
router.get('/api/status/databases', async (req, res) => {
    const statuses = {};
    
    for (const [dbName, config] of Object.entries(databases)) {
        statuses[dbName] = await testConnection(config);
    }

    // Get service ports status
    const services = {
        'Users Service (3710)': 3710,
        'Blog Service (3720)': 3720,
        'Manufacturers Service (3730)': 3730,
        'Orders Service (3740)': 3740,
        'Ads Service (3750)': 3750,
        'Logistics Service (3760)': 3760
    };

    const serviceStatuses = {};
    for (const [serviceName, port] of Object.entries(services)) {
        try {
            const response = await fetch(`http://localhost:${port}/health`);
            serviceStatuses[serviceName] = response.ok;
        } catch (error) {
            serviceStatuses[serviceName] = false;
        }
    }

    res.json({
        timestamp: new Date().toISOString(),
        databases: statuses,
        services: serviceStatuses
    });
});

module.exports = router;
