@echo off
title FleetFlow Frontend (React)
echo ========================================================
echo       FleetFlow Logistics Engine - React Frontend
echo ========================================================
cd /d "%~dp0frontend"
set PATH=%LOCALAPPDATA%\Programs\node-v20;%PATH%

echo Starting Vite React Dev Server on http://localhost:3000...
call "%LOCALAPPDATA%\Programs\node-v20\npm.cmd" run dev -- --host
pause
