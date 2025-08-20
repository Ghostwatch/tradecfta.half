#!/bin/bash

echo "=== TRADE CFTA System Setup ==="
echo "Setting up all databases and services..."

# MySQL connection parameters
MYSQL_USER="root"
MYSQL_PASSWORD="password123"
MYSQL_HOST="localhost"

# Function to execute SQL file
execute_sql_file() {
    local file=$1
    echo "Executing $file..."
    mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST < "$file" 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✓ Successfully executed $file"
    else
        echo "✗ Failed to execute $file"
    fi
}

# Step 1: Drop existing databases
echo "\nDropping existing databases..."
mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST << EOF
DROP DATABASE IF EXISTS users_db;
DROP DATABASE IF EXISTS blog_db;
DROP DATABASE IF EXISTS manufacturers_db;
DROP DATABASE IF EXISTS orders_db;
DROP DATABASE IF EXISTS ads_db;
DROP DATABASE IF EXISTS logistics_db;
EOF

# Step 2: Create new databases
echo "\nCreating new databases..."
SCHEMAS_DIR="./databases"

echo "1. Setting up Users Database (Port 3710)..."
execute_sql_file "$SCHEMAS_DIR/users-schedule.sql"

echo "2. Setting up Blog Database (Port 3720)..."
execute_sql_file "$SCHEMAS_DIR/blog-schema.sql"

echo "3. Setting up Manufacturers Database (Port 3730)..."
execute_sql_file "$SCHEMAS_DIR/manufacturers-schema.sql"

echo "4. Setting up Orders Database (Port 3740)..."
execute_sql_file "$SCHEMAS_DIR/order-schema.sql"

echo "5. Setting up Ads Database (Port 3750)..."
execute_sql_file "$SCHEMAS_DIR/ads-schema.sql"

echo "6. Setting up Logistics Database (Port 3760)..."
execute_sql_file "$SCHEMAS_DIR/logistics-schema.sql"

# Step 3: Verify databases
echo "\nVerifying database creation..."
mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST -e "SHOW DATABASES;" | grep -E "users_db|blog_db|manufacturers_db|orders_db|ads_db|logistics_db"

# Step 4: Start services
echo "\nStarting all services..."

# Kill any existing node processes
echo "Stopping existing Node.js processes..."
taskkill /F /IM node.exe 2>/dev/null

# Start backend services
cd ../admin.tradecfta.shop
echo "Starting backend services..."
cd users-service && npm run dev &
cd ../blog-service && npm run dev &
cd ../manufacturers-service && npm run dev &
cd ../orders-service && npm run dev &
cd ../ads-service && npm run dev &
cd ../logistics-service && npm run dev &

# Start frontend services
echo "Starting frontend services..."
cd ../../admindashboard.tradecfta.shop/admin-dashboard && npm run dev &
cd ../../manufacturers-dashboard && npm run dev &
cd ../../ads-dashboard && npm run dev &
cd ../../logistics-dashboard && npm run dev &
cd ../../blog-dashboard && npm run dev &

echo "\n=== Service Endpoints ==="
echo "Backend APIs:"
echo "✓ Users API:          http://localhost:3710"
echo "✓ Blog API:           http://localhost:3720"
echo "✓ Manufacturers API:  http://localhost:3730"
echo "✓ Orders API:         http://localhost:3740"
echo "✓ Ads API:           http://localhost:3750"
echo "✓ Logistics API:      http://localhost:3760"
echo "\nFrontend Applications:"
echo "✓ Admin Dashboard:    http://localhost:3600"
echo "✓ Manufacturers App:  http://localhost:3500"
echo "✓ Ads Dashboard:     http://localhost:3400"
echo "✓ Logistics App:     http://localhost:3300"
echo "✓ Blog Dashboard:    http://localhost:3200"

echo "\nWaiting for services to start..."
sleep 10

# Check service health
echo "\n=== Checking Service Health ==="
curl -s http://localhost:3710/health | jq .
curl -s http://localhost:3720/health | jq .
curl -s http://localhost:3730/health | jq .
curl -s http://localhost:3740/health | jq .
curl -s http://localhost:3750/health | jq .
curl -s http://localhost:3760/health | jq .

echo "\n=== Setup Complete ==="
echo "All databases created and services started."
