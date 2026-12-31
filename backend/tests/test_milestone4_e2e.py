"""
Milestone 4 End-to-End Workflow Validation Suite (Workflows A through J).
"""
from datetime import date, datetime, timedelta, timezone
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _auth_header(email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_workflow_a_authentication_and_rbac():
    # Invalid login rejected
    bad = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "wrong"})
    assert bad.status_code in (400, 401)

    # Unauthenticated protected endpoint rejected
    assert client.get("/api/vehicles/").status_code == 401

    # Valid login & /me
    admin_h = _auth_header("admin@fleetflow.io", "admin123")
    me = client.get("/api/auth/me", headers=admin_h)
    assert me.status_code == 200
    assert me.json()["role"] == "Administrator"

    # Driver restricted from admin-only /users/
    drv_h = _auth_header("driver.rajesh@fleetflow.io", "driver123")
    assert client.get("/api/users/", headers=drv_h).status_code == 403


def test_workflow_b_fleet_and_c_driver_management():
    mgr_h = _auth_header("manager@fleetflow.io", "manager123")

    # Search & filter vehicles
    trucks = client.get("/api/vehicles/?type_filter=Truck", headers=mgr_h).json()
    assert len(trucks) >= 1

    # Driver profiles & license expiry check
    profiles = client.get("/api/drivers/profiles", headers=mgr_h).json()
    assert len(profiles) >= 2
    assert any("license_expiry_date" in p for p in profiles)


def test_workflow_d_shipment_and_e_trip_and_f_tracking():
    disp_h = _auth_header("dispatcher@fleetflow.io", "dispatcher123")

    # Route comparison
    routes = client.post(
        "/api/routes/compare",
        headers=disp_h,
        json={"origin": "Bengaluru", "destination": "Mysuru", "preference": "Shortest Route"},
    )
    assert routes.status_code == 200
    assert len(routes.json()["routes"]) == 4

    # Live GPS simulation step + ETA
    sim = client.post("/api/tracking/simulate-step", headers=disp_h, json={"step_progress_pct": 10.0})
    assert sim.status_code == 200
    eta = client.post(
        "/api/tracking/eta",
        headers=disp_h,
        json={"total_distance_km": 150.0, "progress_pct": 20.0, "average_speed_kmh": 60.0, "traffic_level": "Low"},
    )
    assert eta.status_code == 200
    assert eta.json()["distance_remaining_km"] == 120.0

    # Driver & Dispatcher notification generation
    notif = client.post(
        "/api/alerts/generate",
        headers=disp_h,
        json={"alert_type": "Route Delay", "severity": "Medium", "message": "E2E test notification"},
    )
    assert notif.status_code == 201


def test_workflow_g_maintenance_h_fuel_i_analytics_j_reports():
    admin_h = _auth_header("admin@fleetflow.io", "admin123")

    # Maintenance overdue/upcoming filters
    assert client.get("/api/maintenance/?filter_mode=overdue", headers=admin_h).status_code == 200
    assert client.get("/api/maintenance/?filter_mode=upcoming", headers=admin_h).status_code == 200

    # Fuel analytics
    fuel = client.get("/api/fuel/analytics", headers=admin_h).json()
    assert fuel["total_expenditure_inr"] > 0

    # Operational analytics consistency
    summary = client.get("/api/analytics/summary", headers=admin_h).json()
    assert summary["kpis"]["total_vehicles"] >= 8
    assert summary["kpis"]["total_shipments"] >= 15

    # All 6 reports + CSV export
    for rtype in ["fleet-utilization", "vehicle-status", "driver-performance", "shipment-delivery", "maintenance", "fuel"]:
        r = client.get(f"/api/analytics/reports/{rtype}", headers=admin_h)
        assert r.status_code == 200
        csv_r = client.get(f"/api/analytics/reports/{rtype}/export", headers=admin_h)
        assert csv_r.status_code == 200
        assert "text/csv" in csv_r.headers["content-type"]
