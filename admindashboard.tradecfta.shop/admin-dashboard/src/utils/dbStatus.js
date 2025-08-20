// Database Status Checker Utility
const axios = require('axios');

const services = [
  { name: 'Auth Service', url: 'http://localhost:3710/api/health' },
  { name: 'User Service', url: 'http://localhost:3720/api/health' },
  { name: 'Profile Service', url: 'http://localhost:3730/api/health' },
  { name: 'Product Service', url: 'http://localhost:3740/api/health' },
  { name: 'Order Service', url: 'http://localhost:3750/api/health' },
  { name: 'Payment Service', url: 'http://localhost:3760/api/health' },
];

async function checkDatabaseConnections() {
  console.log('\n=== Database Connection Status ===');
  console.log('Checking all service connections...\n');

  const results = await Promise.all(
    services.map(async (service) => {
      try {
        const response = await axios.get(service.url);
        const status = response.data.database === 'connected';
        console.log(`${service.name}: ${status ? '✓ Connected' : '✗ Disconnected'}`);
        return { service: service.name, status };
      } catch (error) {
        console.log(`${service.name}: ✗ Service Unreachable`);
        return { service: service.name, status: false };
      }
    }),
  );

  const allConnected = results.every((r) => r.status);
  console.log('\nOverall Status:', allConnected ? '✓ All Services Connected' : '✗ Some Services Disconnected');
  console.log('===============================\n');
  return allConnected;
}

module.exports = { checkDatabaseConnections };
