# FleetFlow — Mentor Q&A & Explanations

## 1–2 Minute Short Explanation
> "FleetFlow is a full-stack Fleet Management and Logistics Tracking Platform built with React, Tailwind CSS, Leaflet, Recharts, FastAPI, SQLAlchemy, Alembic, and PostgreSQL. Across 4 milestones, we built JWT authentication with 4 role-specific workspaces (Administrator, Fleet Manager, Dispatcher, Driver), vehicle CRUD, shipment tracking with a validated status timeline, trip scheduling with maintenance and double-booking conflict checks, deterministic route comparison with simulated traffic, WebSocket live GPS simulation with explainable ETA, maintenance scheduling with internal alerts, driver attendance, fuel `km/L` analytics, Recharts dashboards, CSV reports, and Docker Compose configuration—verified by 24 automated Pytest tests."

---

## Common Mentor Questions & Answers

1. **Why did you choose FastAPI?**  
   High performance, automatic OpenAPI/Swagger documentation (`/docs`), native Pydantic v2 validation, and built-in WebSocket support.

2. **Why React?**  
   Component reusability, fast state updates with hooks, clean integration with Leaflet maps and Recharts, and responsive Tailwind CSS styling.

3. **Why PostgreSQL (with SQLite fallback)?**  
   PostgreSQL provides ACID transactions, foreign-key integrity, and production-grade relational modeling (used in Docker Compose), while SQLite lets anyone run locally with zero external setup.

4. **What is JWT & how is RBAC implemented?**  
   JWT (JSON Web Token) is a signed token carrying `sub` (user ID) and `role`. Backend dependencies (`deps.require_roles`) enforce permissions on every API endpoint, while React filters routes and role-specific sidebars.

5. **What is SQLAlchemy & Alembic?**  
   SQLAlchemy maps Python classes to database tables (`ORM`). Alembic manages versioned schema migrations (`0001`, `0002`, `0003`) so database changes are repeatable and reversible.

6. **What is WebSocket?**  
   A persistent full-duplex connection (`/api/tracking/ws`) allowing FastAPI to push simulated GPS updates to React without page reloads—with automatic 5-second HTTP polling fallback.

7. **Is your GPS tracking real or simulated?**  
   Clearly labeled **Simulated GPS Telemetry**. It interpolates coordinates along route waypoints in `tracking_service.py` for local internship demonstration without physical GPS hardware.

8. **How does route optimization work?**  
   It computes Haversine distance between Indian hub coordinates, applies deterministic road multipliers and simulated traffic factors (`Low` 1.00×, `Moderate` 0.82×, `High` 0.62×), estimates fuel cost in INR, and ranks 4 strategies (*Fastest*, *Shortest*, *Fuel Efficient*, *Traffic Avoidance*).

9. **How do you calculate ETA?**  
   $\text{Remaining Time (min)} = \frac{\text{Distance Remaining (km)}}{\text{Base Speed (km/h)} \times \text{Traffic Factor}} \times 60$.

10. **How do you calculate Fleet Utilization?**  
    $\frac{\text{Active Vehicles} + \text{In Transit Vehicles}}{\text{Total Vehicles}} \times 100$.

11. **How does maintenance alert generation work?**  
    `MaintenanceService.scan_and_generate_alerts` scans `maintenance_records` for overdue/upcoming dates and `driver_profiles` for expiring licenses, creating deduplicated internal `Alert` records (also wired into optional `app/celery_app.py`).

12. **Why did you use Docker & Docker Compose?**  
    Docker packages the React/Nginx frontend, FastAPI backend, and PostgreSQL 16 database into reproducible containers, and Docker Compose starts all 3 services together with healthchecks and persistent volumes.

13. **How do frontend, backend, and database communicate in Docker?**  
    Nginx in the `frontend` container proxies `/api/` (including WebSocket upgrade headers) to `http://backend:8000/api/` over the internal Docker bridge network, and `backend` connects to `db:5432`.

14. **What are the limitations & future scope?**  
    Simulated GPS/traffic instead of paid external APIs; optional Celery/Redis for local Windows. Future additions include live GPS hardware webhooks, automated email/SMS alerts, and multi-stop route optimization.
