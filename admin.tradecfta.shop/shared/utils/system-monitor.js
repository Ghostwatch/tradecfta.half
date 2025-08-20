const axios = require('axios');

const services = [
  { name: 'Users Service', url: 'http://localhost:3710/health' },
  { name: 'Blog Service', url: 'http://localhost:3720/health' },
  { name: 'Manufacturers Service', url: 'http://localhost:3730/health' },
  { name: 'Orders Service', url: 'http://localhost:3740/health' },
  { name: 'Ads Service', url: 'http://localhost:3750/health' },
  { name: 'Logistics Service', url: 'http://localhost:3760/health' }
];

async function checkAllServices() {
  console.clear();
  console.log('\n=== TRADE CFTA System Status ===');
  console.log('Checking all services...\n');

  const results = await Promise.all(
    services.map(async (service) => {
      try {
        const response = await axios.get(service.url, { timeout: 5000 });
        const status = response.data;
        
        console.log(`${service.name}:`);
        console.log(`  Service: ${status.service.status === 'healthy' ? '✓' : '✗'}`);
        console.log(`  Database: ${status.database.status === 'connected' ? '✓' : '✗'}`);
        console.log(`  Port: ${status.service.port}`);
        if (status.database.userCount !== undefined) {
          console.log(`  Records: ${status.database.userCount}`);
        }
        console.log('');
        
        return { service: service.name, status: true };
      } catch (error) {
        console.log(`${service.name}:`);
        console.log(`  Status: ✗ Service Unreachable`);
        console.log(`  Error: ${error.message}\n`);
        return { service: service.name, status: false };
      }
    })
  );

  const allHealthy = results.every(r => r.status);
  console.log('Overall System Status:', allHealthy ? '✓ All Services Healthy' : '✗ Some Services Unhealthy');
  console.log('===============================\n');

  return allHealthy;
}

// Run initial check
checkAllServices();

// Check every 30 seconds
setInterval(checkAllServices, 30000);

module.exports = { checkAllServices };
