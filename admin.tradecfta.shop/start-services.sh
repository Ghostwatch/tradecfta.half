#!/bin/bash

echo "=== Starting TradeCFTA Backend Services ==="

# Function to start a service
start_service() {
    local service=$1
    local port=$2
    echo "Starting $service on port $port..."
    cd $service
    npm install
    PORT=$port npm run dev &
    cd ..
}

# Start all services
start_service "users-service" 3710
start_service "blog-service" 3720
start_service "manufacturers-service" 3730
start_service "orders-service" 3740
start_service "ads-service" 3750
start_service "logistics-service" 3760

echo "\nAll services started. Use the following endpoints for health checks:"
echo "Users Service: http://localhost:3710/health"
echo "Blog Service: http://localhost:3720/health"
echo "Manufacturers Service: http://localhost:3730/health"
echo "Orders Service: http://localhost:3740/health"
echo "Ads Service: http://localhost:3750/health"
echo "Logistics Service: http://localhost:3760/health"
