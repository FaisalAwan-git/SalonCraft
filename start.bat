@echo off
title SalonCraft Runner
cd /d "%~dp0"

echo ========================================================
echo    SalonCraft - Booking, Staff Scheduling ^& Commission
echo ========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in your system PATH.
    echo Please install Node.js v20 LTS from: https://nodejs.org
    echo Or run: winget install OpenJS.NodeJS.LTS
    echo.
    pause
    exit /b 1
)

powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"
