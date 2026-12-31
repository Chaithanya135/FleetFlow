# FleetFlow – Project Execution & Command Guide

This guide contains all commands and options required to set up, initialize, and run the FleetFlow platform from scratch.

---

## ⚡ Method 1: Zero-Terminal Silent Launcher (No Terminal Windows)

If you want to view and use the frontend **without any black terminal or console windows open**:

1. Double-click **`start_silent.vbs`** in the project root.
2. It starts both FastAPI and Vite completely in the background (hidden) and opens your browser directly to **[http://localhost:3000](http://localhost:3000)**.
3. Whenever you want to stop background services, simply double-click **`stop_services.bat`**.

---

## 💻 Method 2: Standard Windows Launcher (With Logs)

If you want to see console logs in separate windows:

1. Double-click **`run_all.bat`** in the project root:
   ```cmd
   .\run_all.bat
   ```
2. Two terminal windows will open:
   - **FleetFlow Backend**: Database migrations, demo seeder, and FastAPI server on port 8000.
   - **FleetFlow Frontend**: Vite React dev server on port 3000.

---

## 🛠️ Method 3: Step-by-Step Manual Commands

Use this method to run backend and frontend in separate terminals.

### 1. Prerequisites
Ensure you have the following installed on your machine:
- **Python 3.10+** (Python 3.12 recommended)
- **Node.js v18+** (Node.js v20 recommended) & **npm**

---

### 2. Backend Setup & Startup (Terminal 1)

Open a terminal in the project root directory:

```powershell
# 1. Navigate to the backend directory
cd backend

# 2. (Optional) Create a virtual environment if one does not exist
python -m venv venv

# 3. Activate the virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Or on Windows Command Prompt (CMD):
venv\Scripts\activate.bat

# 4. Install backend dependencies
pip install -r requirements.txt

# 5. Run database migrations (Alembic)
python -m alembic upgrade head

# 6. Seed demo users, drivers, and vehicles (idempotent)
python -m app.initial_data

# 7. Start the FastAPI development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

> **Backend is now live at:** [http://localhost:8000](http://localhost:8000)  
> **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)  
> **Health Check Endpoint:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

---

### 3. Frontend Setup & Startup (Terminal 2)

Open a second terminal in the project root directory:

```powershell
# 1. Navigate to the frontend directory
cd frontend

# 2. Install frontend dependencies (only required the first time)
npm install

# 3. Start the Vite React development server
npm run dev
```

> **Frontend is now live at:** [http://localhost:3000](http://localhost:3000)

---

## 🐳 Method 3: Run with Docker Compose

If you have Docker Desktop installed, you can start PostgreSQL, FastAPI, and React in containers:

```bash
# Build and start all 3 services (PostgreSQL, Backend, Frontend)
docker-compose up --build

# Stop all containers
docker-compose down
```

---

## 🔐 Demo Credentials

The login screen contains **One-Click Demo Login Buttons** for each role, or you can enter credentials manually:

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Administrator** | `admin@fleetflow.io` | `admin123` | Full system access, user management, fleet CRUD, KPIs |
| **Fleet Manager** | `manager@fleetflow.io` | `manager123` | Vehicle management, status assignment, driver assignment |
| **Dispatcher** | `dispatcher@fleetflow.io` | `dispatcher123` | Route tracking, status toggles (In Transit/Available) |
| **Driver (Rajesh)** | `driver.rajesh@fleetflow.io` | `driver123` | Driver portal: view assigned vehicle (`TRK-101`) |
| **Driver (Suresh)** | `driver.suresh@fleetflow.io` | `driver123` | Driver portal: view assigned vehicle (`VAN-202`) |

---

## 🔧 Useful Maintenance Commands

### Reset Database & Seed Data
```powershell
cd backend
# Delete local SQLite DB (if using SQLite)
Remove-Item fleetflow.db -ErrorAction SilentlyContinue

# Re-apply migrations
venv\Scripts\python.exe -m alembic upgrade head

# Re-seed demo data
venv\Scripts\python.exe -m app.initial_data
```

### Build Frontend for Production
```powershell
cd frontend
npm run build
```

### Check Backend Health via Terminal
```powershell
curl http://localhost:8000/api/health
```
