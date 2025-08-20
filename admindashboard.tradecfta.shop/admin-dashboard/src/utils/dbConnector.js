const mysql = require('mysql2/promise');

const databases = {
  users: { port: 3710, name: 'users_db' },
  blog: { port: 3720, name: 'blog_db' },
  manufacturers: { port: 3730, name: 'manufacturers_db' },
  orders: { port: 3740, name: 'orders_db' },
  ads: { port: 3750, name: 'ads_db' },
  logistics: { port: 3760, name: 'logistics_db' },
};

const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'root',
};

async function checkDatabaseConnections() {
  console.log('\n=== Database Connection Status ===');
  const results = {};
  
  for (const [service, config] of Object.entries(databases)) {
    try {
      const connection = await mysql.createConnection({
        ...dbConfig,
        database: config.name,
      });
      
      await connection.ping();
      console.log(`✓ ${service.toUpperCase()} DB (Port ${config.port}): Connected`);
      results[service] = true;
      await connection.end();
    } catch (error) {
      console.log(`✗ ${service.toUpperCase()} DB (Port ${config.port}): Failed - ${error.message}`);
      results[service] = false;
    }
  }
  
  const allConnected = Object.values(results).every((status) => status);
  console.log('\nOverall Status:', allConnected ? '✓ All Databases Connected' : '✗ Some Databases Disconnected');
  console.log('===============================\n');
  
  return allConnected;
}

module.exports = { checkDatabaseConnections };
