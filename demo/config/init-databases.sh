#!/bin/bash
echo "=== TRADE CFTA Database Initialization ==="
echo "Dropping and recreating all databases..."

# MySQL connection parameters
MYSQL_USER="root"
MYSQL_PASSWORD="password123"
MYSQL_HOST="localhost"

# Function to execute SQL files
execute_sql_file() {
    local file=$1
    echo "Executing $file..."
    mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST < "$file"
    if [ $? -eq 0 ]; then
        echo "✓ Successfully executed $file"
    else
        echo "✗ Error executing $file"
    fi
}

# Drop existing databases
echo "Dropping existing databases..."
mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST << EOF
DROP DATABASE IF EXISTS users_db;
DROP DATABASE IF EXISTS blog_db;
DROP DATABASE IF EXISTS manufacturers_db;
DROP DATABASE IF EXISTS orders_db;
DROP DATABASE IF EXISTS ads_db;
DROP DATABASE IF EXISTS logistics_db;
EOF

echo "\nInitializing databases..."

# Create and initialize databases
SCHEMA_DIR="./databases"
execute_sql_file "$SCHEMA_DIR/users-schedule.sql"
execute_sql_file "$SCHEMA_DIR/blog-schema.sql"
execute_sql_file "$SCHEMA_DIR/manufacturers-schema.sql"
execute_sql_file "$SCHEMA_DIR/order-schema.sql"
execute_sql_file "$SCHEMA_DIR/ads-schema.sql"
execute_sql_file "$SCHEMA_DIR/logistics-schema.sql"

echo "\nVerifying database creation..."
mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST -e "SHOW DATABASES;" | grep -E "users_db|blog_db|manufacturers_db|orders_db|ads_db|logistics_db"

echo "\n=== Database Initialization Complete ==="
