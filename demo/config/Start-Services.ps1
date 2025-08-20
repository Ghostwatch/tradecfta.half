# Trade CFTA Services Startup Script
Write-Host "`n=== Starting Trade CFTA Services ===" -ForegroundColor Cyan

# Function to start a service
function Start-TradeService {
    param(
        [string]$ServiceName,
        [string]$Path,
        [int]$Port
    )
    
    Write-Host "`nStarting $ServiceName on port $Port..." -ForegroundColor Yellow
    try {
        Set-Location $Path
        $env:PORT = $Port
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"
        Write-Host "✓ Started $ServiceName" -ForegroundColor Green
    }
    catch {
        Write-Host "✗ Failed to start $ServiceName : $_" -ForegroundColor Red
    }
}

# Backend Services
$backendRoot = "..\admin.tradecfta.shop"
Start-TradeService -ServiceName "Users Service" -Path "$backendRoot\users-service" -Port 3710
Start-TradeService -ServiceName "Blog Service" -Path "$backendRoot\blog-service" -Port 3720
Start-TradeService -ServiceName "Manufacturers Service" -Path "$backendRoot\manufacturers-service" -Port 3730
Start-TradeService -ServiceName "Orders Service" -Path "$backendRoot\orders-service" -Port 3740
Start-TradeService -ServiceName "Ads Service" -Path "$backendRoot\ads-service" -Port 3750
Start-TradeService -ServiceName "Logistics Service" -Path "$backendRoot\logistics-service" -Port 3760

# Frontend Services
Start-TradeService -ServiceName "Admin Dashboard" -Path "..\admindashboard.tradecfta.shop\admin-dashboard" -Port 3600
Start-TradeService -ServiceName "Manufacturers Dashboard" -Path "..\manufacturers-dashboard" -Port 3500
Start-TradeService -ServiceName "Ads Dashboard" -Path "..\ads-dashboard" -Port 3400
Start-TradeService -ServiceName "Logistics Dashboard" -Path "..\logistics-dashboard" -Port 3300
Start-TradeService -ServiceName "Blog Dashboard" -Path "..\blog-dashboard" -Port 3200

Write-Host "`n=== All Services Started ===" -ForegroundColor Green
Write-Host "To monitor system status, run:"
Write-Host "cd ..\admin.tradecfta.shop"
Write-Host "node shared/utils/system-monitor.js" -ForegroundColor Yellow
