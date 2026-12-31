@echo off
title FleetFlow Platform Launcher
echo ========================================================
echo       Starting FleetFlow Platform (Backend + Frontend)
echo ========================================================
start "FleetFlow Backend" cmd /c "%~dp0start_backend.bat"
timeout /t 3 /nobreak >nul
start "FleetFlow Frontend" cmd /c "%~dp0start_frontend.bat"
echo FleetFlow is launching!
echo Backend:  http://localhost:8000 (API Docs: http://localhost:8000/docs)
echo Frontend: http://localhost:3000
