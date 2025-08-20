const axios = require('axios');
const logger = require('./logger');

const apiEndpoints = [
    { name: 'Users API', url: process.env.USERS_API_URL || 'http://localhost:3710', path: '/health' },
    { name: 'Blog API', url: process.env.BLOG_API_URL || 'http://localhost:3720', path: '/health' },
    { name: 'Manufacturers API', url: process.env.MANUFACTURERS_API_URL || 'http://localhost:3730', path: '/health' },
    { name: 'Orders API', url: process.env.ORDERS_API_URL || 'http://localhost:3740', path: '/health' },
    { name: 'Ads API', url: process.env.ADS_API_URL || 'http://localhost:3750', path: '/health' },
    { name: 'Logistics API', url: process.env.LOGISTICS_API_URL || 'http://localhost:3760', path: '/health' }
];

async function checkApiConnectivity() {
    console.log('\nChecking API connectivity...\n');
    let allSuccess = true;
    
    for (const endpoint of apiEndpoints) {
        try {
            const fullUrl = `${endpoint.url}${endpoint.path}`;
            const start = Date.now();
            const response = await axios.get(fullUrl, { 
                timeout: 5000,
                validateStatus: false // Don't throw on non-2xx status
            });
            const duration = Date.now() - start;
            
            if (response.status === 200) {
                console.log(`✅ ${endpoint.name}`);
                console.log(`   URL: ${fullUrl}`);
                console.log(`   Status: ${response.status}`);
                console.log(`   Response Time: ${duration}ms`);
                console.log(`   Response: ${JSON.stringify(response.data)}\n`);
            } else {
                allSuccess = false;
                console.log(`❌ ${endpoint.name}`);
                console.log(`   URL: ${fullUrl}`);
                console.log(`   Status: ${response.status}`);
                console.log(`   Message: ${response.statusText || 'Unexpected response'}\n`);
                logger.error(`API Error - ${endpoint.name}: Status ${response.status}`);
            }
        } catch (error) {
            allSuccess = false;
            console.log(`❌ ${endpoint.name}`);
            console.log(`   URL: ${endpoint.url}${endpoint.path}`);
            console.log(`   Error: ${error.code || error.message || 'Unknown error'}\n`);
            logger.error(`API Connectivity Error - ${endpoint.name}: ${error.message}`);
        }
    }

    if (!allSuccess) {
        console.log('\n⚠️  Some API endpoints are not accessible. Please check if all services are running.\n');
    } else {
        console.log('\n✅ All API endpoints are accessible.\n');
    }
}

module.exports = {
    checkApiConnectivity
};
