# FleetFlow — Milestone 3 Report: Maintenance Management & Analytics

## 1. Objective
Milestone 3 completes the FleetFlow logistics platform on top of Milestones 1 and 2 by adding **Vehicle Maintenance Scheduling, Internal Alerts, Enhanced Driver Management & Attendance, Fuel Monitoring & Analytics, Operational Dashboards with Recharts, Fleet Performance Reports with CSV Export, and Optional Celery Background Tasks**.

---

## 2. PRD Tasks Completed
1. **Develop maintenance scheduling module**: Full CRUD, filtering (vehicle, status, category, date, overdue, upcoming), and start/complete/cancel lifecycle with automatic vehicle status synchronization.
2. **Build driver assignment system**: Extended driver profiles with license numbers, expiry warnings, availability (`Available`, `On Trip`, `On Leave`, `Inactive`), phone, experience, active/completed trips, and attendance logs.
3. **Generate maintenance alerts and reports**: Internal notification center (`/alerts`) with severity levels, read/unread state, and on-demand/scheduled alert scanner (`POST /api/alerts/scan`).
4. **Implement operational analytics workflows**: Real database-backed KPIs and Recharts visualizations (`/analytics`) covering vehicle status, shipment delivery status, fuel expenditure trend, and driver performance.
5. **Build fleet performance dashboards**: Dedicated Operational Analytics & 6 Fleet Performance Reports (`/reports`) with CSV export.
6. **Develop fuel monitoring analytics**: Fuel record entry, history filtering, vehicle-wise breakdown, monthly trend, average efficiency (`km/L`), and cost per kilometre (`₹/km`).
7. **Configure background jobs using Celery**:
   - **Honest Local Status**: `celery` and `redis` are **not** installed in the local Windows Python environment.
   - Provided an **optional** Celery task module ([celery_app.py](file:///c:/Users/chaithanya/OneDrive/Desktop/Chaithanya/FleetFlow/backend/app/celery_app.py)) with hourly beat schedule so anyone with Redis + Celery can run:
     - `celery -A app.celery_app.celery_app worker --loglevel=info`
     - `celery -A app.celery_app.celery_app beat --loglevel=info`
   - Main application runs **without** Redis by executing the exact same `MaintenanceService.scan_and_generate_alerts` logic via `POST /api/alerts/scan` and the **Run Alert Scan** button on `/alerts`.

---

## 3. Database Schema Changes (`0003_milestone3_schema`)
- `maintenance_records`: `maintenance_code`, `vehicle_id`, `category`, `description`, `service_provider`, `scheduled_date`, `service_date`, `completed_date`, `estimated_cost`, `actual_cost`, `odometer_reading`, `priority`, `status`, `notes`.
- `alerts`: `alert_type`, `vehicle_id`, `maintenance_id`, `driver_id`, `severity`, `message`, `is_read`, `created_at`.
- `driver_profiles`: `user_id` (unique FK `users.id`), `driver_code`, `license_number`, `license_expiry_date`, `phone`, `experience_years`, `availability_status`, `notes`.
- `driver_attendance`: `driver_id`, `attendance_date`, `status` (`Present`, `Absent`, `On Leave`), `check_in_time`, `check_out_time`, `notes`.
- `fuel_records`: `record_code`, `vehicle_id`, `fuel_type`, `quantity_liters`, `fuel_cost`, `fuel_date`, `odometer_reading`, `fuel_station`, `notes`.

---

## 4. Key API Endpoints Added
- **Maintenance (`/api/maintenance`)**: `GET /`, `POST /`, `GET /{id}`, `PUT /{id}`, `POST /{id}/start`, `POST /{id}/complete`, `POST /{id}/cancel`
- **Alerts (`/api/alerts`)**: `GET /`, `GET /unread-count`, `PATCH /{id}/read`, `POST /mark-all-read`, `POST /scan`
- **Drivers, Attendance & Performance (`/api/drivers`)**: `GET /profiles`, `POST /register`, `PUT /profiles/{user_id}`, `GET /attendance`, `POST /attendance`, `GET /performance`
- **Fuel (`/api/fuel`)**: `GET /`, `POST /`, `GET /analytics`
- **Analytics & Reports (`/api/analytics`)**: `GET /summary`, `GET /reports/{report_type}`, `GET /reports/{report_type}/export` (CSV)

---

## 5. Key Formulas & Calculations
- **Fleet Utilization %**: `(Active + In Transit Vehicles) / Total Vehicles × 100`
- **Delivery Completion Rate %**: `Delivered Shipments / Total Shipments × 100`
- **Fuel Cost per km**: `Total Fuel Cost / (Max Odometer − Min Odometer)` (per vehicle with `>=2` readings)
- **Driver On-Time Rate %**: `Delivered / (Delivered + Delayed) × 100`

---

## 6. Automated Testing
- **Pytest (`tests/`):** **20 / 20 passed** (`8` Milestone 1 + `6` Milestone 2 + `6` Milestone 3).
- Verified maintenance start/complete vehicle status sync, alert scanning, license expiry warnings, attendance, fuel analytics, all 6 reports, CSV export, and RBAC `403` enforcement for Drivers.

---

## 7. Mentor Explanation Guide (Student-Friendly)

### 2-Minute Explanation
> "In Milestone 3 of FleetFlow, I added Maintenance Management, Alerts, Enhanced Driver Profiles & Attendance, Fuel Monitoring, Operational Analytics, and Exportable Reports on top of Milestones 1 and 2. When a vehicle enters maintenance, its status automatically updates to `Under Maintenance` so it cannot be assigned to a trip; when completed, it returns to `Available`. An alert scanner flags overdue maintenance and expiring driver licenses internally without needing external email/SMS services. Fuel logs compute total cost, monthly trends, efficiency (`km/L`), and `₹/km`. Finally, the Analytics dashboard visualizes live database data using Recharts, and 6 operational reports export directly to CSV."

### Step-by-Step Demo Sequence
1. Sign in as **Administrator** (`admin@fleetflow.io` / `admin123`).
2. **Maintenance (`/maintenance`)**: Show `Overdue` / `Upcoming` tabs, schedule or start maintenance, and note automatic vehicle status sync.
3. **Alerts (`/alerts`)**: Click **Run Alert Scan** to demonstrate overdue maintenance & license expiry alerts.
4. **Driver Management (`/drivers`) & Attendance (`/attendance`)**: Point out **Suresh Gowda's** license expiry warning badge, completion rates, and daily attendance summary.
5. **Fuel Monitoring (`/fuel`)**: Show KPIs, vehicle-wise cost bar chart, monthly fuel trend line chart, and fuel log table.
6. **Analytics (`/analytics`)**: Show the 4 live Recharts graphs (Vehicle Status, Shipment Status, Fuel Trend, Driver Performance).
7. **Reports (`/reports`)**: Switch across the 6 report tabs and click **Export CSV**.
