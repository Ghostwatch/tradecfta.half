# Trade CFTA System Setup Script (PowerShell)
Write-Host "`n=== TRADE CFTA System Setup ===" -ForegroundColor Cyan

# MySQL connection parameters
$MYSQL_USER = "root"
$MYSQL_PASSWORD = "password123"
$MYSQL_HOST = "localhost"

# Function to execute SQL file
function Execute-SqlFile {
    param($FilePath)
    Write-Host "Executing $FilePath..."
    try {
        mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST < $FilePath
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Successfully executed $FilePath" -ForegroundColor Green
        } else {
            Write-Host "✗ Failed to execute $FilePath" -ForegroundColor Red
        }
    } catch {
        Write-Host "✗ Error executing $FilePath : $_" -ForegroundColor Red
    }
}

# Step 1: Drop existing databases
Write-Host "`nDropping existing databases..." -ForegroundColor Yellow
$dropDatabases = @"
DROP DATABASE IF EXISTS users_db;
DROP DATABASE IF EXISTS blog_db;
DROP DATABASE IF EXISTS manufacturers_db;
DROP DATABASE IF EXISTS orders_db;
DROP DATABASE IF EXISTS ads_db;
DROP DATABASE IF EXISTS logistics_db;
"@
echo $dropDatabases | mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST

# Step 2: Create new databases
Write-Host "`nCreating new databases..." -ForegroundColor Yellow
$SCHEMAS_DIR = ".\databases"

Write-Host "1. Setting up Users Database (Port 3710)..."
Execute-SqlFile "$SCHEMAS_DIR\users-schedule.sql"

Write-Host "2. Setting up Blog Database (Port 3720)..."
Execute-SqlFile "$SCHEMAS_DIR\blog-schema.sql"

Write-Host "3. Setting up Manufacturers Database (Port 3730)..."
Execute-SqlFile "$SCHEMAS_DIR\manufacturers-schema.sql"

Write-Host "4. Setting up Orders Database (Port 3740)..."
Execute-SqlFile "$SCHEMAS_DIR\order-schema.sql"

Write-Host "5. Setting up Ads Database (Port 3750)..."
Execute-SqlFile "$SCHEMAS_DIR\ads-schema.sql"

Write-Host "6. Setting up Logistics Database (Port 3760)..."
Execute-SqlFile "$SCHEMAS_DIR\logistics-schema.sql"

# Step 3: Verify databases
Write-Host "`nVerifying database creation..." -ForegroundColor Yellow
mysql -u$MYSQL_USER -p$MYSQL_PASSWORD -h$MYSQL_HOST -e "SHOW DATABASES;" | Select-String -Pattern "users_db|blog_db|manufacturers_db|orders_db|ads_db|logistics_db"

# Step 4: Install dependencies
Write-Host "`nInstalling dependencies..." -ForegroundColor Yellow

# Backend services setup
$backendServices = @(
    @{Name="Users Service"; Path="..\admin.tradecfta.shop\users-service"; Port=3710},
    @{Name="Blog Service"; Path="..\admin.tradecfta.shop\blog-service"; Port=3720},
    @{Name="Manufacturers Service"; Path="..\admin.tradecfta.shop\manufacturers-service"; Port=3730},
    @{Name="Orders Service"; Path="..\admin.tradecfta.shop\orders-service"; Port=3740},
    @{Name="Ads Service"; Path="..\admin.tradecfta.shop\ads-service"; Port=3750},
    @{Name="Logistics Service"; Path="..\admin.tradecfta.shop\logistics-service"; Port=3760}
)

foreach ($service in $backendServices) {
    Write-Host "Installing dependencies for $($service.Name)..."
    Set-Location $service.Path
    npm install
    Set-Location -
}

# Frontend services setup
$frontendServices = @(
    @{Name="Admin Dashboard"; Path="..\admindashboard.tradecfta.shop\admin-dashboard"; Port=3600},
    @{Name="Manufacturers Dashboard"; Path="..\manufacturers-dashboard"; Port=3500},
    @{Name="Ads Dashboard"; Path="..\ads-dashboard"; Port=3400},
    @{Name="Logistics Dashboard"; Path="..\logistics-dashboard"; Port=3300},
    @{Name="Blog Dashboard"; Path="..\blog-dashboard"; Port=3200}
)

foreach ($service in $frontendServices) {
    Write-Host "Installing dependencies for $($service.Name)..."
    Set-Location $service.Path
    npm install
    Set-Location -
}

# Install system monitor dependencies
Write-Host "Installing system monitor dependencies..."
Set-Location "..\admin.tradecfta.shop"
npm install axios

Write-Host "`n=== Service Endpoints ===" -ForegroundColor Green
Write-Host "Backend APIs:"
Write-Host "✓ Users API:          http://localhost:3710" -ForegroundColor Cyan
Write-Host "✓ Blog API:           http://localhost:3720" -ForegroundColor Cyan
Write-Host "✓ Manufacturers API:  http://localhost:3730" -ForegroundColor Cyan
Write-Host "✓ Orders API:         http://localhost:3740" -ForegroundColor Cyan
Write-Host "✓ Ads API:           http://localhost:3750" -ForegroundColor Cyan
Write-Host "✓ Logistics API:      http://localhost:3760" -ForegroundColor Cyan

Write-Host "`nFrontend Applications:"
Write-Host "✓ Admin Dashboard:    http://localhost:3600" -ForegroundColor Yellow
Write-Host "✓ Manufacturers App:  http://localhost:3500" -ForegroundColor Yellow
Write-Host "✓ Ads Dashboard:     http://localhost:3400" -ForegroundColor Yellow
Write-Host "✓ Logistics App:     http://localhost:3300" -ForegroundColor Yellow
Write-Host "✓ Blog Dashboard:    http://localhost:3200" -ForegroundColor Yellow

Write-Host "`n=== Setup Complete ===" -ForegroundColor Green
Write-Host "To start monitoring the system, run:"
Write-Host "cd ..\admin.tradecfta.shop"
Write-Host "node shared/utils/system-monitor.js" -ForegroundColor Yellow
