@echo off
title FleetFlow Backend (FastAPI)
echo ========================================================
echo       FleetFlow Logistics Engine - FastAPI Backend
echo ========================================================
cd /d "%~dp0backend"
set PATH=%LOCALAPPDATA%\Programs\Python\Python312;%LOCALAPPDATA%\Programs\Python\Python312\Scripts;%PATH%

echo Freeing Port 8001 if occupied...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8001 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

echo Running Alembic Database Migrations...
call venv\Scripts\python.exe -m alembic upgrade head

echo Initializing Default Database & Demo Data...
call venv\Scripts\python.exe -m app.initial_data

echo Starting FastAPI Server on http://localhost:8001...
echo Interactive Swagger Docs: http://localhost:8001/docs
call venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8001 --reload
pause
