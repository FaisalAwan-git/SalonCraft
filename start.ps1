# ==============================================================================
# SalonCraft – Automated Local Runner & Orchestrator
# ==============================================================================
# This script verifies prerequisites, sets up environment files, installs 
# dependencies, generates Prisma client, and launches both Backend & Frontend.
# ==============================================================================

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "   💈 Welcome to SalonCraft (University FYP Platform)   " -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check Node.js
$nodeInstalled = Get-Command "node" -ErrorAction SilentlyContinue
if (-not $nodeInstalled) {
    Write-Host "[!] Node.js is NOT detected on your system." -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Node.js v20 LTS by either:" -ForegroundColor Yellow
    Write-Host "  1. Downloading installer from: https://nodejs.org/en/download" -ForegroundColor White
    Write-Host "  2. Or running in an administrator terminal:" -ForegroundColor White
    Write-Host "     winget install OpenJS.NodeJS.LTS" -ForegroundColor Green
    Write-Host ""
    Write-Host "After installing Node.js, restart your terminal and run .\start.ps1 again." -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit..."
    exit 1
}

$nodeVersion = node -v
Write-Host "[✓] Node.js is ready: $nodeVersion" -ForegroundColor Green

# 2. Package manager (pnpm or npm)
$pkgManager = "npm"
if (Get-Command "pnpm" -ErrorAction SilentlyContinue) {
    $pkgManager = "pnpm"
}
Write-Host "[✓] Using package manager: $pkgManager" -ForegroundColor Green

# 3. Backend Setup
Write-Host "`n[*] Configuring Backend (Node.js + Express API)..." -ForegroundColor Cyan
$backendDir = Join-Path $PSScriptRoot "backend"

if (-not (Test-Path (Join-Path $backendDir ".env"))) {
    Copy-Item (Join-Path $backendDir ".env.example") (Join-Path $backendDir ".env")
    Write-Host "    Created backend/.env from .env.example" -ForegroundColor Yellow
}

if (-not (Test-Path (Join-Path $backendDir "node_modules"))) {
    Write-Host "    Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location $backendDir
    & $pkgManager install
    Set-Location $PSScriptRoot
}

# Generate Prisma Client
Write-Host "    Generating Prisma database client..." -ForegroundColor Cyan
Set-Location $backendDir
& npx prisma generate
Set-Location $PSScriptRoot

# 4. Frontend Setup
Write-Host "`n[*] Configuring Frontend (React 18 + Vite)..." -ForegroundColor Cyan
$frontendDir = Join-Path $PSScriptRoot "frontend"

if (-not (Test-Path (Join-Path $frontendDir ".env"))) {
    Set-Content -Path (Join-Path $frontendDir ".env") -Value "VITE_API_URL=/api/v1`n"
    Write-Host "    Created frontend/.env" -ForegroundColor Yellow
}

if (-not (Test-Path (Join-Path $frontendDir "node_modules"))) {
    Write-Host "    Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location $frontendDir
    & $pkgManager install
    Set-Location $PSScriptRoot
}

# 5. Launch Backend & Frontend in separate windows
Write-Host "`n=========================================================" -ForegroundColor Green
Write-Host "   🚀 Launching SalonCraft Services...                  " -ForegroundColor Green
Write-Host "=========================================================" -ForegroundColor Green
Write-Host "   Backend API:   http://localhost:5000" -ForegroundColor Cyan
Write-Host "   Frontend Web:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Green
Write-Host ""

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host 'Starting SalonCraft Backend API on port 5000...' -ForegroundColor Cyan; Set-Location '$backendDir'; $pkgManager run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host 'Starting SalonCraft Frontend on port 5173...' -ForegroundColor Green; Set-Location '$frontendDir'; $pkgManager run dev"

Start-Sleep -Seconds 3

Write-Host "Both services are running in their respective terminal windows." -ForegroundColor Green
Write-Host "To stop the servers, simply close their terminal windows." -ForegroundColor Gray
Write-Host ""
