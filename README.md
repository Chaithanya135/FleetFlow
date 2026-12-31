# FleetFlow – Intelligent Fleet Management & Logistics Tracking Platform

**Milestone 1 & Milestone 2 Deliverables: Core System Setup, JWT Authentication, Fleet Dashboard, Vehicle Management, Shipment Tracking, Trip Scheduling, Route Optimization (Leaflet + OpenStreetMap), Simulated GPS & WebSocket Live Tracking, and Explainable ETA Calculation**

---

## 🏗️ Architecture & Project Structure

FleetFlow is an enterprise-grade logistics and fleet operating system built with **FastAPI**, **React.js**, **SQLAlchemy ORM**, **PostgreSQL**, and **Alembic**.

```
FleetFlow/
├── frontend/
│   ├── src/
│   │   ├── components/            # Reusable UI components & tables
│   │   ├── pages/                 # Login, Dashboard, Vehicles, Registration, Drivers, Users, Profile
│   │   ├── layouts/               # DashboardLayout with dark navy sidebar & light content canvas
│   │   ├── services/              # api.js (Axios + JWT interceptor), authService, vehicleService
│   │   ├── context/               # AuthContext (session, token storage, RBAC permissions)
│   │   ├── assets/                # Media, logos, and icons
│   │   ├── App.jsx                # React Router v6 routing & protected routes
│   │   ├── main.jsx               # React DOM entrypoint
│   │   └── index.css              # Tailwind CSS styles
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── index.html
├── backend/
│   ├── app/
│   │   ├── api/                   # API routes: auth.py, vehicles.py, dashboard.py, users.py, router.py
│   │   ├── core/                  # config.py, security.py (bcrypt & JWT)
│   │   ├── models/                # SQLAlchemy ORM models: user.py, vehicle.py
│   │   ├── schemas/               # Pydantic v2 schemas: user.py, vehicle.py, dashboard.py, token.py
│   │   ├── services/              # Business logic: auth_service, vehicle_service, dashboard_service
│   │   ├── database/              # session.py (SQLAlchemy engine & session generator)
│   │   ├── initial_data.py        # Database seeder (idempotent demo users & vehicles)
│   │   └── main.py                # FastAPI entrypoint, CORS, lifespan, /api/health
│   ├── alembic/                   # Database migrations (env.py, versions/0001_initial_schema.py)
│   ├── alembic.ini                # Alembic migration configuration
│   ├── requirements.txt           # Python dependencies (FastAPI, SQLAlchemy, Alembic, psycopg2-binary)
│   └── .env.example               # Environment variables template
├── docker-compose.yml             # PostgreSQL 16 + FastAPI + React multi-container stack
├── README.md                      # Complete system documentation & demo guide
├── run_all.bat                    # One-click Windows launcher (starts both backend & frontend)
├── start_backend.bat              # Starts FastAPI backend on port 8000
└── start_frontend.bat             # Starts Vite React dev server on port 3000
```

---

## 🔐 Role-Based Access Control (RBAC) & Demo Credentials

FleetFlow supports 4 distinct user roles with strict server-side and client-side authorization:

| Role | Email | Password | Permissions & Capabilities |
|---|---|---|---|
| **Administrator** | `admin@fleetflow.io` | `admin123` | Full system access: manage users, register/edit/delete vehicles, view all dashboard KPIs. |
| **Fleet Manager** | `manager@fleetflow.io` | `manager123` | Fleet operations: register/edit/delete vehicles, monitor vehicle statuses, view analytics. |
| **Dispatcher** | `dispatcher@fleetflow.io` | `dispatcher123` | Logistics operations: view fleet, update vehicle statuses (In Transit/Available), driver coordination. |
| **Driver (Rajesh)** | `driver.rajesh@fleetflow.io` | `driver123` | Driver portal: view assigned vehicle (`TRK-101`), view personal profile. *(Vehicle registration is 403 Forbidden).* |
| **Driver (Suresh)** | `driver.suresh@fleetflow.io` | `driver123` | Driver portal: view assigned vehicle (`VAN-202`), view personal profile. |

*Note: The login screen contains **One-Click Demo Buttons** to automatically fill credentials for any of the 4 roles.*

---

## 🗄️ Database Schema & Alembic Migrations

### Users Table (`users`)
- `id` (Integer, Primary Key)
- `full_name` (String, Not Null)
- `email` (String, Unique, Indexed, Not Null)
- `hashed_password` (String, Bcrypt hashed)
- `role` (String, Enum: Administrator, Fleet Manager, Driver, Dispatcher)
- `is_active` (Boolean, Default True)
- `created_at` (DateTime, UTC)

### Vehicles Table (`vehicles`)
- `id` (Integer, Primary Key)
- `vehicle_id` (String, Unique, Indexed, e.g. `TRK-101`)
- `registration_number` (String, Unique, Indexed, e.g. `KA-01-MJ-4050`)
- `vehicle_type` (String, Enum: `Truck`, `Van`, `Bus`, `Car`, `Container Vehicle`)
- `capacity` (Float, Cargo capacity in kg)
- `fuel_type` (String, Enum: `Petrol`, `Diesel`, `Electric`, `CNG`, `Hybrid`)
- `assigned_driver_id` (Integer, Foreign Key to `users.id`, Nullable)
- `current_status` (String, Enum: `Active`, `Available`, `In Transit`, `Under Maintenance`)
- `location` (String, e.g. `Bangalore Express Hub`)
- `created_at` / `updated_at` (DateTime, UTC)

---

## ⚙️ Configuration & PostgreSQL Integration

### Option 1: Using PostgreSQL
Set your PostgreSQL connection string in `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/fleetflow_db"
```
Or start PostgreSQL via Docker Compose:
```bash
docker-compose up -d db
```

### Option 2: Zero-Config Local Testing
If PostgreSQL is not running locally, the application automatically uses SQLite (`sqlite:///./fleetflow.db`) so you can run and evaluate all 6 tasks immediately without installing external database software.

### Alembic Migration Commands
Test database migrations from the `backend/` directory:
```powershell
cd backend
# 1. Apply migrations to latest schema
venv\Scripts\python.exe -m alembic upgrade head

# 2. Test rolling back migration
venv\Scripts\python.exe -m alembic downgrade -1

# 3. Re-apply migration
venv\Scripts\python.exe -m alembic upgrade head

# 4. Seed demo accounts & 8 sample vehicles
venv\Scripts\python.exe -m app.initial_data
```

---

## 🚀 Running the Project

### Method A: One-Click Windows Launcher
From the project root directory:
- Double-click **`run_all.bat`** (or execute in terminal)
- **Frontend URL:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Swagger API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

### Method B: Manual CLI Execution

#### Backend:
```powershell
cd FleetFlow\backend
venv\Scripts\activate
python -m alembic upgrade head
python -m app.initial_data
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### Frontend:
```powershell
cd FleetFlow\frontend
npm run dev
```

### Method C: Docker Compose (Full Stack with PostgreSQL 16)
```bash
# Build and start PostgreSQL 16 + FastAPI + React/Nginx
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f

# Stop containers (preserves postgres_data volume)
docker compose down
```

### Reset & Reseed Demo Data
```powershell
cd backend
.\venv\Scripts\python.exe reset_demo_data.py
```

---

## 📡 Backend API Endpoints

- **Health Check:** `GET /api/health`
- **Authentication:**
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
- **Vehicles:**
  - `GET /api/vehicles/` (Supports `?search=`, `?status_filter=`, `?type_filter=`)
  - `POST /api/vehicles/` (Register new vehicle - Admin & Manager only)
  - `GET /api/vehicles/{vehicle_id}` (Details)
  - `PUT /api/vehicles/{vehicle_id}` (Update specifications/status)
  - `DELETE /api/vehicles/{vehicle_id}` (Decommission vehicle)
- **Dashboard:**
  - `GET /api/dashboard/stats` (Total, Active, Available, Maintenance, Drivers, Utilization %)
  - `GET /api/dashboard/vehicle-status` (Status distribution counts and percentages)
  - `GET /api/dashboard/recent-activity` (Operational dispatch and maintenance feed)
- **Users & Drivers:**
  - `GET /api/users/` (List users - Administrator only)
  - `GET /api/users/drivers` (List active drivers for vehicle assignment)
- **Shipments (Milestone 2):**
  - `GET /api/shipments/` & `POST /api/shipments/`
  - `GET /api/shipments/{id}`, `PUT /api/shipments/{id}`, `POST /api/shipments/{id}/assign`
  - `PATCH /api/shipments/{id}/status`, `POST /api/shipments/{id}/cancel`, `GET /api/shipments/{id}/history`
- **Trips (Milestone 2):**
  - `GET /api/trips/` & `POST /api/trips/`
  - `GET /api/trips/{id}`, `POST /api/trips/{id}/assign`, `PATCH /api/trips/{id}/status`
- **Route Optimization & Live Tracking (Milestone 2):**
  - `GET /api/routes/cities`, `POST /api/routes/compare`, `POST /api/routes/calculate`
  - `GET /api/tracking/vehicles`, `POST /api/tracking/simulate-step`, `POST /api/tracking/eta`
  - `WS /api/tracking/ws` (Real-time simulated GPS WebSocket stream)
- **Maintenance, Alerts, Drivers, Fuel & Analytics (Milestone 3):**
  - `GET/POST /api/maintenance/`, `PUT /api/maintenance/{id}`, `POST /api/maintenance/{id}/start|complete|cancel`
  - `GET /api/alerts/`, `GET /api/alerts/unread-count`, `PATCH /api/alerts/{id}/read`, `POST /api/alerts/scan`
  - `GET /api/drivers/profiles`, `POST /api/drivers/register`, `GET/POST /api/drivers/attendance`, `GET /api/drivers/performance`
  - `GET/POST /api/fuel/`, `GET /api/fuel/analytics`
  - `GET /api/analytics/summary`, `GET /api/analytics/reports/{report_type}`, `GET /api/analytics/reports/{report_type}/export` (CSV)

---

## 🧪 Automated Test Verification

Comprehensive Pytest suites in `backend/tests/` (`test_milestone1.py`, `test_milestone2.py`, `test_milestone3.py`) validate all 3 milestones:
```powershell
cd FleetFlow\backend
venv\Scripts\python.exe -m pytest tests/
```
**Results:** `24 passed (100% pass rate)` — 8 M1 + 6 M2 + 6 M3 + 4 M4 E2E tests.

### 📚 Project Documentation
- [docs/FINAL_PROJECT_REPORT.md](docs/FINAL_PROJECT_REPORT.md)
- [docs/FINAL_DEMO_GUIDE.md](docs/FINAL_DEMO_GUIDE.md)
- [docs/MENTOR_QA.md](docs/MENTOR_QA.md)
- [docs/PROJECT_PROGRESS.md](docs/PROJECT_PROGRESS.md)
- [docs/MILESTONE_2_REPORT.md](docs/MILESTONE_2_REPORT.md) & [docs/MILESTONE_3_REPORT.md](docs/MILESTONE_3_REPORT.md)
