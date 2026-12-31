from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _login(email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_maintenance_lifecycle_and_vehicle_status_sync():
    headers = _login("manager@fleetflow.io", "manager123")
    vehicles = client.get("/api/vehicles/", headers=headers).json()
    target_v = next(v for v in vehicles if v["vehicle_id"] == "CAR-404")

    # Schedule maintenance
    create_res = client.post(
        "/api/maintenance/",
        headers=headers,
        json={
            "vehicle_id": target_v["id"],
            "category": "Oil Change",
            "description": "Test synthetic oil change",
            "service_provider": "Test Garage",
            "scheduled_date": str(date.today() + timedelta(days=2)),
            "estimated_cost": 4000.0,
            "odometer_reading": 46000.0,
            "priority": "Medium",
        },
    )
    assert create_res.status_code == 201
    m_id = create_res.json()["id"]

    # Start -> vehicle becomes Under Maintenance
    start_res = client.post(f"/api/maintenance/{m_id}/start", headers=headers)
    assert start_res.status_code == 200
    assert start_res.json()["status"] == "In Progress"
    v_after_start = client.get(f"/api/vehicles/{target_v['vehicle_id']}", headers=headers).json()
    assert v_after_start["current_status"] == "Under Maintenance"

    # Complete -> vehicle returns to Available
    comp_res = client.post(f"/api/maintenance/{m_id}/complete", headers=headers, json={"actual_cost": 4200.0})
    assert comp_res.status_code == 200
    assert comp_res.json()["status"] == "Completed"
    v_after_comp = client.get(f"/api/vehicles/{target_v['vehicle_id']}", headers=headers).json()
    assert v_after_comp["current_status"] == "Available"


def test_alerts_and_background_scan():
    headers = _login("admin@fleetflow.io", "admin123")
    scan_res = client.post("/api/alerts/scan", headers=headers)
    assert scan_res.status_code == 200
    assert "alerts_created" in scan_res.json()

    alerts_res = client.get("/api/alerts/", headers=headers)
    assert alerts_res.status_code == 200
    assert len(alerts_res.json()) >= 1


def test_driver_profiles_attendance_and_performance():
    headers = _login("admin@fleetflow.io", "admin123")
    profiles = client.get("/api/drivers/profiles", headers=headers)
    assert profiles.status_code == 200
    assert len(profiles.json()) >= 2

    # Check license expiry warning detected on seeded Suresh profile (expiring soon or already expired)
    assert any(p["license_expiring_soon"] or p["license_expired"] for p in profiles.json())

    drv_id = profiles.json()[0]["user_id"]
    att_res = client.post(
        "/api/drivers/attendance",
        headers=headers,
        json={
            "driver_id": drv_id,
            "attendance_date": str(date.today()),
            "status": "Present",
            "check_in_time": "08:30",
            "check_out_time": "17:30",
        },
    )
    assert att_res.status_code == 201

    perf_res = client.get("/api/drivers/performance", headers=headers)
    assert perf_res.status_code == 200
    assert len(perf_res.json()) >= 2


def test_fuel_records_and_analytics():
    headers = _login("manager@fleetflow.io", "manager123")
    vehicles = client.get("/api/vehicles/", headers=headers).json()
    v_id = vehicles[0]["id"]

    add_res = client.post(
        "/api/fuel/",
        headers=headers,
        json={
            "vehicle_id": v_id,
            "fuel_type": "Diesel",
            "quantity_liters": 50.0,
            "fuel_cost": 4500.0,
            "fuel_date": str(date.today()),
            "odometer_reading": 99000.0,
            "fuel_station": "Test Station",
        },
    )
    assert add_res.status_code == 201

    ana_res = client.get("/api/fuel/analytics", headers=headers)
    assert ana_res.status_code == 200
    data = ana_res.json()
    assert data["total_quantity_liters"] > 0
    assert data["total_expenditure_inr"] > 0
    assert len(data["vehicle_breakdown"]) >= 1


def test_operational_analytics_reports_and_csv():
    headers = _login("admin@fleetflow.io", "admin123")
    sum_res = client.get("/api/analytics/summary", headers=headers)
    assert sum_res.status_code == 200
    assert "kpis" in sum_res.json()
    assert "charts" in sum_res.json()

    for rtype in ["fleet-utilization", "vehicle-status", "driver-performance", "shipment-delivery", "maintenance", "fuel"]:
        r_res = client.get(f"/api/analytics/reports/{rtype}", headers=headers)
        assert r_res.status_code == 200
        assert "rows" in r_res.json()

    csv_res = client.get("/api/analytics/reports/maintenance/export", headers=headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "maintenance_code" in csv_res.text


def test_rbac_driver_restricted_from_m3_management():
    driver_headers = _login("driver.rajesh@fleetflow.io", "driver123")
    assert client.post(
        "/api/maintenance/",
        headers=driver_headers,
        json={"vehicle_id": 1, "category": "Oil Change", "scheduled_date": str(date.today())},
    ).status_code == 403
    assert client.post(
        "/api/fuel/",
        headers=driver_headers,
        json={"vehicle_id": 1, "quantity_liters": 20.0, "fuel_cost": 1800.0, "fuel_date": str(date.today())},
    ).status_code == 403
