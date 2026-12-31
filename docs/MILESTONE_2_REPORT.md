# FleetFlow — Milestone 2 Report: Shipment Tracking & Route Optimization

## 1. Milestone Objective
Milestone 2 extends the FleetFlow platform (built in Milestone 1) with **end-to-end Shipment Tracking, Trip Scheduling, Route Optimization, Leaflet + OpenStreetMap Visualization, Simulated GPS Telemetry, WebSocket Live Updates, and Explainable ETA Calculation**.

---

## 2. Tasks Completed
1. **Shipment Tracking Workflows**: Full CRUD, search, status/priority filtering, resource assignment, and validated state machine (`Created → Assigned → In Transit → Delayed → Delivered / Cancelled`).
2. **GPS & Map Services**: Reusable `FleetMap` component using **Leaflet + OpenStreetMap** with custom markers, route polylines, popups, legend, and offline tile-error fallback.
3. **Delivery Status Monitoring**: Chronological `ShipmentEvent` timeline tracking every status change, user, location, and timestamp.
4. **Route Optimization Logic**: Deterministic comparison across 4 route strategies (`Fastest Route`, `Shortest Route`, `Fuel Efficient Route`, `Traffic Avoidance`) using Haversine distance, fuel consumption, and simulated traffic factors.
5. **Traffic-Aware Route Planning**: Interactive Route Planner UI comparing distance, duration, fuel cost (INR), ETA, and simulated traffic levels (`Low`, `Moderate`, `High`).
6. **Trip Scheduling System**: Trip creation, vehicle/driver availability & conflict validation, automatic vehicle status updates, and trip-to-shipment status synchronization.
7. **WebSocket Real-Time Tracking**: FastAPI WebSocket endpoint (`/api/tracking/ws`) broadcasting simulated GPS updates with graceful frontend polling fallback.
8. **ETA Calculation Workflows**: Explainable formula computing initial ETA, updated ETA, remaining distance, and remaining time.

---

## 3. Shipment Module Architecture & Lifecycle
- **Models**: `Shipment` and `ShipmentEvent` (`backend/app/models/shipment.py`).
- **Validated Transitions**:
  - `Created` → `Assigned`, `Cancelled`
  - `Assigned` → `In Transit`, `Delayed`, `Cancelled`
  - `In Transit` → `Delayed`, `Delivered`
  - `Delayed` → `In Transit`, `Delivered`, `Cancelled`
  - `Delivered` / `Cancelled` → Terminal states (no further transitions allowed).
- Every transition inserts an immutable `ShipmentEvent` record with `previous_status`, `new_status`, `timestamp`, `updated_by_name`, `location`, and `notes`.

---

## 4. Trip Lifecycle & Validation
- **Model**: `Trip` (`backend/app/models/trip.py`).
- **Statuses**: `Scheduled` → `Started` / `In Progress` → `Completed` (or `Cancelled`).
- **Backend Validations**:
  - Rejects vehicles marked `Under Maintenance`.
  - Prevents double-booking a vehicle or driver already assigned to an active/scheduled trip.
  - Starting a trip sets the vehicle to `In Transit` and linked shipments to `In Transit`.
  - Completing a trip releases the vehicle back to `Available` and marks linked shipments as `Delivered`.

---

## 5. Route Planning Algorithm
Implemented in `backend/app/services/route_service.py`:
- Uses **Haversine great-circle distance** between Indian hub coordinates (`Bengaluru`, `Mysuru`, `Chennai`, `Hyderabad`, `Pune`, `Mumbai`, `Coimbatore`, `Mangaluru`).
- Applies deterministic road-curvature multipliers (`1.10x` to `1.24x`), vehicle fuel-efficiency profiles (`L/100km`), and **simulated traffic factors**:
  - `Low`: `1.00×` base speed
  - `Moderate`: `0.82×` base speed
  - `High`: `0.62×` base speed
- Computes an explainable optimization score (`0–100`) aligned with the selected preference.

---

## 6. GPS Simulation & WebSocket Implementation
- **Simulated GPS**: Clearly labeled **Simulated GPS Telemetry**. Advances `route_progress_pct` along route waypoints, interpolates `(latitude, longitude)`, calculates realistic speed (`km/h`), updates `vehicles` table, and records `tracking_logs`.
- **WebSocket**: `WS /api/tracking/ws` sends an initial `tracking_snapshot` on connect and broadcasts `tracking_update` messages whenever `POST /api/tracking/simulate-step` or a WebSocket `{"action": "step"}` command is triggered.
- **Frontend Fallback**: `LiveTracking.jsx` automatically switches to 5-second HTTP polling if WebSocket disconnects.

---

## 7. Explainable ETA Calculation
$$\text{Remaining Time (min)} = \frac{\text{Distance Remaining (km)}}{\text{Base Speed (km/h)} \times \text{Simulated Traffic Factor}} \times 60$$
Displays Initial ETA, Updated ETA, Remaining Distance, and Remaining Time.

---

## 8. APIs Added
- **Shipments (`/api/shipments`)**: `GET /`, `POST /`, `GET /{id}`, `PUT /{id}`, `POST /{id}/assign`, `PATCH /{id}/status`, `POST /{id}/cancel`, `GET /{id}/history`
- **Trips (`/api/trips`)**: `GET /`, `POST /`, `GET /{id}`, `POST /{id}/assign`, `PATCH /{id}/status`
- **Routes (`/api/routes`)**: `GET /cities`, `POST /compare`, `POST /calculate`
- **Tracking (`/api/tracking`)**: `GET /vehicles`, `POST /simulate-step`, `POST /eta`, `WS /ws`

---

## 9. Database Schema Changes (`0002_milestone2_schema`)
- Added `current_lat`, `current_lng`, `current_speed`, `last_tracked_at` to `vehicles`.
- Added tables: `trips`, `shipments`, `shipment_events`, `tracking_logs`.

---

## 10. Mock Data Description
`backend/app/seed_milestone2.py` idempotently seeds:
- Starting coordinates for all fleet vehicles.
- **8 Trips** across `Scheduled`, `Started`, `In Progress`, `Completed`, `Cancelled`.
- **16 Shipments** across all 6 statuses and 4 priorities (`Low`, `Medium`, `High`, `Urgent`) with Indian hubs and customer names.
- Historical `ShipmentEvent` timelines and initial `TrackingLog` entries.

---

## 11. Testing Performed
- **Backend Pytest**: `python -m pytest tests/` → **14/14 passed** (8 Milestone 1 tests + 6 Milestone 2 tests covering shipment CRUD/transitions/RBAC, trip conflict validation, route comparison, ETA, GPS simulation, and WebSocket).
- **Frontend Vite Build**: `npm run build` verified cleanly.

---

## 12. Screenshots to Capture for Submission
1. **Shipments List & Filters** (`/shipments`)
2. **Shipment Details with Leaflet Map & Event Timeline** (`/shipments/1`)
3. **Trip Scheduling & Route Map Modal** (`/trips`)
4. **Route Optimization Comparison Cards & Multi-Route Map** (`/route-planner`)
5. **Live WebSocket GPS Simulation & Explainable ETA Card** (`/tracking`)

---

## 13. Limitations
- Uses deterministic **simulated GPS** and **simulated traffic** (`Low`/`Moderate`/`High`) instead of paid external telematics or Google Maps APIs.
- Route polylines use interpolated highway waypoints over OpenStreetMap tiles rather than turn-by-turn commercial routing.

---

## 14. Mentor Explanation Guide (Student-Friendly)

### Core Concepts in Simple Words
1. **What shipment tracking means**: Following a customer's package from pickup to delivery with live status, location, and history.
2. **How a shipment is created**: An Admin/Manager/Dispatcher fills out customer, pickup/delivery cities, weight, and priority; the backend generates a tracking number (`FF-SHP-xxxxx`) and logs a `Created` event.
3. **How shipment status changes**: A state machine enforces valid steps (`Created → Assigned → In Transit → Delivered`), blocking impossible jumps like `Created → Delivered`.
4. **What a trip is**: A scheduled vehicle journey from origin to destination that can carry one or more shipments.
5. **How vehicles and drivers are assigned**: The backend checks that the vehicle is not `Under Maintenance` and neither vehicle nor driver is busy on another active trip.
6. **How route optimization works**: It compares 4 deterministic options (Fastest, Shortest, Fuel Efficient, Traffic Avoidance) using distance, fuel burn, and simulated traffic multipliers.
7. **What Leaflet and OpenStreetMap are**: Free, open-source mapping tools—OpenStreetMap provides the map tiles and Leaflet draws markers and routes in React without paid API keys.
8. **How GPS simulation works**: Since we don't have physical GPS hardware, a simulator moves the vehicle step-by-step along route waypoints and updates coordinates and speed in the database.
9. **What WebSocket is**: A two-way persistent connection between FastAPI and React so updates appear instantly without refreshing the page.
10. **How real-time updates reach the frontend**: Clicking "Step Forward" or "Auto-Simulate" triggers the backend to broadcast JSON telemetry over `/api/tracking/ws`, and React updates the Leaflet marker immediately (with polling fallback if offline).
11. **How ETA is calculated**: `Remaining Distance ÷ (Base Speed × Traffic Factor) × 60`, giving an explainable remaining time in minutes.
12. **What traffic simulation means**: Modeling `Low` (100% speed), `Moderate` (82% speed), and `High` (62% speed) congestion levels transparently.
13. **What APIs were created**: REST endpoints under `/api/shipments`, `/api/trips`, `/api/routes`, `/api/tracking`, plus WebSocket `/api/tracking/ws`.
14. **How the database stores records**: PostgreSQL/SQLite tables `shipments`, `shipment_events`, `trips`, and `tracking_logs` linked via foreign keys.
15. **How to demonstrate all features**: Follow the 5-step demo below.

### 2-Minute Explanation
> "In Milestone 2 of FleetFlow, I built Shipment Tracking and Route Optimization on top of our Milestone 1 FastAPI + React + RBAC foundation. Dispatchers can create shipments and schedule trips while the backend prevents assigning maintenance vehicles or double-booking drivers. Every shipment status change is validated by a state machine and saved to an event timeline. Using Leaflet and OpenStreetMap, users can compare 4 route strategies—Fastest, Shortest, Fuel Efficient, and Traffic Avoidance—factoring in simulated traffic and fuel costs. Finally, a simulated GPS engine streams live vehicle coordinates, speed, and explainable ETA updates to the frontend over FastAPI WebSockets."

### 5-Minute Explanation
Cover the 2-minute summary, then walk through:
1. Database schema (`0002_milestone2_schema`: `trips`, `shipments`, `shipment_events`, `tracking_logs`).
2. Backend validation (RBAC so Drivers only see/update their own shipments, state machine preventing invalid transitions, trip conflict checks).
3. Route optimization math (Haversine + road multipliers + simulated traffic factors + explainable ETA).
4. Real-time architecture (WebSocket `ConnectionManager` + React polling fallback).

### Step-by-Step Mentor Demo
1. Login as **Administrator** (`admin@fleetflow.io` / `admin123`).
2. Open **Shipments** → filter by status → click **Track** on `FF-SHP-10001` to show the Leaflet map and chronological timeline.
3. Open **Route Planner** → compare **Bengaluru → Chennai** across all 4 routes → click **Create Trip with Selected Route**.
4. Open **Trip Scheduling** → show conflict validation & start/complete controls.
5. Open **Live GPS Tracking** → show **WebSocket Connected** badge → click **Step Forward (+10%)** or **Auto-Simulate (3s)** to watch the marker move and ETA recalculate live!

### Potential Mentor Questions & Answers
- **Q: Why didn't you use Google Maps?**  
  *A: Google Maps requires a paid billing key; Leaflet + OpenStreetMap is completely free, open-source, and ideal for academic/internship projects.*
- **Q: Is your GPS data real?**  
  *A: No, it is a clearly labeled deterministic GPS simulation along route waypoints for local demonstration without physical GPS hardware.*
- **Q: What happens if WebSocket disconnects?**  
  *A: The frontend detects `onclose`/`onerror` and automatically switches to 5-second HTTP polling so tracking never breaks.*
- **Q: How do you prevent invalid shipment statuses?**  
  *A: The backend checks an `ALLOWED_SHIPMENT_TRANSITIONS` dictionary and returns HTTP 400 for invalid jumps like `Created → Delivered`.*
