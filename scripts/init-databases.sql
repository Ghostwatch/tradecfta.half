-- Create all databases
CREATE DATABASE IF NOT EXISTS users_db;
CREATE DATABASE IF NOT EXISTS blog_db;
CREATE DATABASE IF NOT EXISTS manufacturers_db;
CREATE DATABASE IF NOT EXISTS orders_db;
CREATE DATABASE IF NOT EXISTS ads_db;
CREATE DATABASE IF NOT EXISTS logistics_db;

-- Grant permissions to our application user
GRANT ALL PRIVILEGES ON users_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON blog_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON manufacturers_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON orders_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON ads_db.* TO 'tradecfta_user'@'%';
GRANT ALL PRIVILEGES ON logistics_db.* TO 'tradecfta_user'@'%';
FLUSH PRIVILEGES;

USE users_db;
-- Import users schema
source /docker-entrypoint-initdb.d/users-schema.sql

USE blog_db;
-- Import blog schema
source /docker-entrypoint-initdb.d/blog-schema.sql

USE manufacturers_db;
-- Import manufacturers schema
source /docker-entrypoint-initdb.d/manufacturers-schema.sql

USE orders_db;
-- Import orders schema
source /docker-entrypoint-initdb.d/order-schema.sql

USE ads_db;
-- Import ads schema
source /docker-entrypoint-initdb.d/ads-schema.sql

USE logistics_db;
-- Import logistics schema
source /docker-entrypoint-initdb.d/logistics-schema.sql
