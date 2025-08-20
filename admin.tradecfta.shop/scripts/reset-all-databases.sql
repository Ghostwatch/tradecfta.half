-- Drop all existing databases except system databases
DROP DATABASE IF EXISTS users_db;
DROP DATABASE IF EXISTS blog_db;
DROP DATABASE IF EXISTS manufacturers_db;
DROP DATABASE IF EXISTS orders_db;
DROP DATABASE IF EXISTS ads_db;
DROP DATABASE IF EXISTS logistics_db;

-- Create databases with proper character set
CREATE DATABASE users_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE blog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE manufacturers_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE orders_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE ads_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE logistics_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user and grant privileges
DROP USER IF EXISTS 'tradecfta_user'@'localhost';
DROP USER IF EXISTS 'tradecfta_user'@'%';

CREATE USER 'tradecfta_user'@'localhost' IDENTIFIED BY 'userpassword';
CREATE USER 'tradecfta_user'@'%' IDENTIFIED BY 'userpassword';

-- Grant privileges
GRANT ALL PRIVILEGES ON users_db.* TO 'tradecfta_user'@'localhost';
GRANT ALL PRIVILEGES ON blog_db.* TO 'tradecfta_user'@'localhost';
GRANT ALL PRIVILEGES ON manufacturers_db.* TO 'tradecfta_user'@'localhost';
GRANT ALL PRIVILEGES ON orders_db.* TO 'tradecfta_user'@'localhost';
GRANT ALL PRIVILEGES ON ads_db.* TO 'tradecfta_user'@'localhost';
GRANT ALL PRIVILEGES ON logistics_db.* TO 'tradecfta_user'@'localhost';

GRANT ALL PRIVILEGES ON users_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON blog_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON manufacturers_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON orders_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON ads_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON logistics_db.* TO 'tradecfta_user'@'%';

FLUSH PRIVILEGES;

-- Import schemas
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/users-schedule.sql
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/blog-schema.sql
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/manufacturers-schema.sql
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/order-schema.sql
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/ads-schema.sql
source c:/Users/USER/Documents/Coding/TRADECFTA/demo/config/databases/logistics-schema.sql

-- Create default admin user
USE users_db;
INSERT INTO users (
    username,
    email_address,
    password_hash,
    first_name,
    last_name,
    display_name,
    user_type,
    account_status,
    email_verified
) VALUES (
    'admin',
    'admin@tradecfta.shop',
    '$2b$10$RsV/vHqgmpbWL9YQTxYPxuVoTZ6X0HEH8CQtQPPXQMkWBf3GVBfVu', -- Password: admin123
    'System',
    'Administrator',
    'System Administrator',
    'Admin',
    'Active',
    TRUE
) ON DUPLICATE KEY UPDATE email_address = email_address;
