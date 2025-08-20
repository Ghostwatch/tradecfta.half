-- Create user if not exists
CREATE USER IF NOT EXISTS 'tradecfta_user'@'localhost' IDENTIFIED BY 'userpassword';
CREATE USER IF NOT EXISTS 'tradecfta_user'@'%' IDENTIFIED BY 'userpassword';

-- Create databases
CREATE DATABASE IF NOT EXISTS users_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS blog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS manufacturers_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS orders_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ads_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS logistics_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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

-- Use users_db and create tables
USE users_db;

-- Main Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email_address VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    display_name VARCHAR(150),
    profile_picture_url VARCHAR(500),
    user_type ENUM('Manufacturer', 'Logistics_Provider', 'Admin', 'Buyer', 'Customer_Service', 'Guest') NOT NULL DEFAULT 'Buyer',
    account_status ENUM('Active', 'Inactive', 'Suspended', 'Pending_Verification', 'Banned') DEFAULT 'Pending_Verification',
    email_verified BOOLEAN DEFAULT FALSE,
    phone_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP NULL,
    login_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_username (username),
    INDEX idx_email (email_address),
    INDEX idx_user_type (user_type),
    INDEX idx_account_status (account_status)
);

-- Create a default admin user
INSERT INTO users (
    username, 
    email_address, 
    password_hash, 
    first_name, 
    last_name, 
    user_type, 
    account_status,
    email_verified
) VALUES (
    'admin',
    'admin@tradecfta.shop',
    '$2b$10$RsV/vHqgmpbWL9YQTxYPxuVoTZ6X0HEH8CQtQPPXQMkWBf3GVBfVu', -- Password: admin123
    'System',
    'Administrator',
    'Admin',
    'Active',
    TRUE
) ON DUPLICATE KEY UPDATE email_address = email_address;
