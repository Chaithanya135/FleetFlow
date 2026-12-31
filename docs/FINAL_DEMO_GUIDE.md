# FleetFlow — Final Demo Guide & Presentation Outline

## 1. Startup Instructions

### Option A: Local Development (Currently Verified Live)
```powershell
# Terminal 1 — Backend
cd backend
.\venv\Scripts\python.exe -m alembic upgrade head
.\venv\Scripts\python.exe -m app.initial_data
.\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8001 --reload

# Terminal 2 — Frontend
cd frontend
npx vite --host
```
- **Frontend:** http://localhost:3000/login
- **Backend Swagger Docs:** http://localhost:8001/docs

### Option B: Docker Compose (Local Container Stack)
```bash
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f backend
# Stop without deleting PostgreSQL volume:
docker compose down
```
- **Frontend (Nginx):** http://localhost:3000
- **Backend:** http://localhost:8000/docs

---

## 2. Demo Accounts
| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@fleetflow.io` | `admin123` |
| **Fleet Manager** | `manager@fleetflow.io` | `manager123` |
| **Dispatcher** | `dispatcher@fleetflow.io` | `dispatcher123` |
| **Driver (Rajesh)** | `driver.rajesh@fleetflow.io` | `driver123` |

---

## 3. Reset Demo Data Command
```powershell
cd backend
.\venv\Scripts\python.exe reset_demo_data.py
```

---

## 4. Exact Demo Sequence (5–7 Minutes)
1. **Login (`/login`):** Sign in as **Fleet Manager** (`manager@fleetflow.io`).
2. **Milestone 1 — Vehicles & Drivers (`/vehicles`, `/drivers`):** Show vehicle search/filter, then open **Driver Management** to show Suresh's license expiry warning and click **Assign Vehicle / Availability**.
3. **Milestone 3 — Maintenance & Background Jobs (`/maintenance`, `/background-jobs`):**
   - Show Overdue/Upcoming maintenance filters and start/complete workflow.
   - Open **System Monitoring** (`/background-jobs`), click **Run** on `scan_maintenance_alerts` to show Job Execution History + right-side Latest Alerts.
4. **Milestone 3 — Fuel, Analytics & Reports (`/fuel`, `/analytics`, `/reports`):**
   - Show Fuel Monitoring `km/L` & `₹/km` charts.
   - Show Operational Analytics 4 Recharts graphs.
   - Open Reports and click **Export CSV**.
5. **Dispatcher Role (`/shipments`, `/route-planner`, `/trips`, `/tracking`):**
   - Sign in as **Dispatcher** → open `FF-SHP-10001` (Leaflet map + timeline), compare 4 routes on **Route Planner**, check maintenance vehicle block on **Trip Scheduling**, run **Step Forward (+10%)** on **Live GPS Tracking** to show WebSocket + Explainable ETA, and click **Send Notification** in the top bar.
6. **Driver Role:** Sign in as **Driver (Rajesh)** → show Driver's 5-item sidebar, assigned trips, attendance, and `Send Notification`.
7. **Administrator Finale:** Sign in as **Administrator** → show Admin's 9-item sidebar, top Bell notification counter, and read-only **System Monitoring** overseeing Fleet Manager's jobs & Driver/Dispatcher notifications.

---

## 5. Presentation Outline (16 Slides)
1. Title Slide (*FleetFlow — Logistics & Fleet OS*)
2. Problem Statement (Fragmented spreadsheets & lack of visibility)
3. Objectives (M1–M4 goals)
4. Proposed Solution (Unified RBAC platform)
5. System Architecture (React + FastAPI + PostgreSQL/SQLite + WebSocket)
6. Technology Stack
7. Milestone 1: Fleet & Vehicle Management
8. Milestone 2: Shipment Tracking & Status State Machine
9. Milestone 2: Route Planning (Leaflet/OSM) & Simulated GPS WebSocket
10. Milestone 3: Maintenance Scheduling & Internal Alerts
11. Milestone 3: Driver Compliance, Attendance & Fuel Analytics
12. Milestone 3: Operational Dashboards & CSV Reports
13. Milestone 4: Docker & Docker Compose Local Deployment
14. Testing Summary (`24/24` Pytest + Vite production build)
15. Limitations & Future Scope
16. Conclusion & Live Demo
