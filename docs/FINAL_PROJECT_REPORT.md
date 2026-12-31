# FleetFlow — Final Project Report

## 1. Project Title
**FleetFlow — Intelligent Fleet Management & Logistics Tracking Platform**

---

## 2. Abstract
FleetFlow is a full-stack logistics and fleet operating system developed during the Infosys Springboard internship across four structured milestones (Weeks 1–8). Built using **React.js**, **Tailwind CSS**, **Leaflet + OpenStreetMap**, **Recharts**, **FastAPI**, **SQLAlchemy**, **Alembic**, and **PostgreSQL**, FleetFlow unifies vehicle inventory, role-based access control, shipment tracking, trip scheduling, deterministic route optimization, simulated GPS WebSocket telemetry, maintenance scheduling, internal alerting, driver attendance, fuel analytics, and CSV reporting into one cohesive platform.

---

## 3. Problem Statement & Existing Challenges
Small and mid-sized logistics operators frequently manage vehicles, shipments, driver rosters, maintenance logs, and fuel bills across disconnected spreadsheets. This causes double-booked drivers, vehicles dispatched while under maintenance, no shipment status audit trail, and zero visibility into fuel cost per kilometre or fleet utilization.

---

## 4. Objectives & Proposed Solution
- **Centralized Fleet & RBAC Foundation (Milestone 1):** JWT authentication with 4 role-specific workspaces (*Administrator*, *Fleet Manager*, *Dispatcher*, *Driver*).
- **Shipment & Route Operations (Milestone 2):** Validated shipment lifecycle, trip conflict checks, Leaflet + OpenStreetMap mapping, 4-strategy route comparison, simulated GPS over WebSockets, and explainable ETA.
- **Maintenance, Fuel & Analytics (Milestone 3):** Maintenance scheduling with automatic vehicle status sync, internal alerts, driver compliance & attendance, fuel `km/L` & `₹/km` analytics, Recharts dashboards, and CSV exports.
- **Testing, Dockerization & Documentation (Milestone 4):** End-to-end automated Pytest suite (`24/24` passing), PostgreSQL-compatible Alembic migrations, Docker Compose multi-container configuration, and final documentation.

---

## 5. System Architecture & Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons, Leaflet (OpenStreetMap), Recharts.
- **Backend:** FastAPI, Uvicorn, Pydantic v2, SQLAlchemy ORM, Alembic, Python-JOSE (JWT), Passlib/Bcrypt, WebSockets.
- **Database:** PostgreSQL 16 (via Docker Compose) or SQLite (`fleetflow.db`) for zero-config local development.
- **Containerization:** Multi-stage `frontend/Dockerfile` (Node 20 → Nginx with WebSocket proxy), `backend/Dockerfile` (Python 3.12-slim running Alembic + seeder + Uvicorn), orchestrated via `docker-compose.yml`.

---

## 6. Database Design (3 Alembic Revisions)
1. `0001_initial_schema`: `users`, `vehicles`.
2. `0002_milestone2_schema`: `trips`, `shipments`, `shipment_events`, `tracking_logs`, plus vehicle GPS columns.
3. `0003_milestone3_schema`: `maintenance_records`, `alerts`, `driver_profiles`, `driver_attendance`, `fuel_records`.

---

## 7. Module Summaries
- **Authentication & RBAC:** Bcrypt password hashing, 24-hour HS256 JWT tokens, and role enforcement on both FastAPI dependencies (`deps.require_roles`) and React routes/sidebars.
- **Shipment Tracking & State Machine:** Enforces `Created → Assigned → In Transit → Delayed → Delivered / Cancelled`, logging every change to `shipment_events`.
- **Trip Scheduling:** Blocks `Under Maintenance` vehicles and double-booked vehicles/drivers; syncs vehicle & shipment statuses on start/complete.
- **Route Planning & GPS Simulation:** Haversine distance + deterministic road/traffic factors (`Low` 1.00×, `Moderate` 0.82×, `High` 0.62×) + WebSocket live updates (`/api/tracking/ws`) + explainable ETA.
- **Maintenance & Alerts:** Automatically sets vehicles to `Under Maintenance` on start and `Available` on completion; scans overdue services and expiring licenses via `POST /api/alerts/scan` (and optional `app/celery_app.py`).
- **Fuel, Analytics & Reports:** Odometer-based `km/L` and `₹/km` calculations, 4 Recharts charts, 6 operational reports, and CSV export.

---

## 8. Testing & Results
- **Backend Automated Tests (`pytest tests/`):** **24 / 24 passed** across `test_milestone1.py` (8), `test_milestone2.py` (6), `test_milestone3.py` (6), and `test_milestone4_e2e.py` (4).
- **Frontend Production Build (`npm run build`):** **2,190 modules** bundled cleanly with 0 errors.

---

## 9. Limitations & Future Enhancements
- **Limitations:** Uses simulated GPS telemetry and simulated traffic rather than paid telematics/Google Maps APIs; Celery/Redis is optional for local Windows runs; Docker Desktop was not installed on this local host to run live container builds during verification.
- **Future Enhancements:** Live hardware OBD-II/GPS webhook ingestion, automated email/SMS alerts, multi-stop TSP route optimization, and CI/CD test automation.

---

## 10. Conclusion
FleetFlow successfully delivers an end-to-end, role-secured, modular fleet management and logistics tracking platform ready for internship evaluation.
