@echo off
title Stop FleetFlow Services
echo ========================================================
echo          Stopping FleetFlow Background Services
echo ========================================================

echo Stopping service on Port 8000 (Backend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo Stopping service on Port 3000 (Frontend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo.
echo [OK] All FleetFlow background services stopped cleanly.
timeout /t 2 >nul
