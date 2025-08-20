#!/bin/bash

echo "=== TRADE CFTA System Reset Script ==="

# Stop all running containers
echo "Stopping all containers..."
docker-compose down

# Remove all containers and volumes
echo "Removing containers and volumes..."
docker-compose rm -f
docker volume prune -f

# Pull latest images
echo "Pulling latest images..."
docker-compose pull

# Start MySQL container first
echo "Starting MySQL container..."
docker-compose up -d mysql
sleep 10  # Wait for MySQL to be ready

# Initialize databases
echo "Initializing databases..."
mysql -h127.0.0.1 -uroot -prootpassword << EOF
DROP DATABASE IF EXISTS users_db;
DROP DATABASE IF EXISTS blog_db;
DROP DATABASE IF EXISTS manufacturers_db;
DROP DATABASE IF EXISTS orders_db;
DROP DATABASE IF EXISTS ads_db;
DROP DATABASE IF EXISTS logistics_db;

SOURCE ./databases/users-schedule.sql;
SOURCE ./databases/blog-schema.sql;
SOURCE ./databases/manufacturers-schema.sql;
SOURCE ./databases/order-schema.sql;
SOURCE ./databases/ads-schema.sql;
SOURCE ./databases/logistics-schema.sql;
EOF

# Start all services
echo "Starting all services..."
docker-compose up -d

echo "\nChecking service status..."
sleep 5
docker-compose ps

echo "\nChecking database connections..."
node -e "require('./src/utils/dbConnector.js').checkDatabaseConnections()"

echo "\n=== System Reset Complete ==="
echo "Admin Dashboard: http://localhost:3600"
echo "Manufacturers Dashboard: http://localhost:3500"
echo "Ads Dashboard: http://localhost:3400"
echo "Logistics Dashboard: http://localhost:3300"
echo "Blog Dashboard: http://localhost:3200"
