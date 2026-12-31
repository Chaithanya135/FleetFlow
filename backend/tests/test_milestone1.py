import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_api_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_admin_login():
    res = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "admin123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "Administrator"


def test_driver_login():
    res = client.post("/api/auth/login", json={"email": "driver.rajesh@fleetflow.io", "password": "driver123"})
    assert res.status_code == 200
    assert res.json()["role"] == "Driver"


def test_dashboard_stats():
    # Login as admin
    login_res = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/dashboard/stats", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_vehicles"] >= 8
    assert "fleet_utilization_pct" in data
    assert data["total_drivers"] >= 2


def test_dashboard_vehicle_status():
    login_res = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/dashboard/vehicle-status", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 8
    assert len(data["breakdown"]) == 4


def test_dashboard_recent_activity():
    login_res = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/dashboard/recent-activity", headers=headers)
    assert res.status_code == 200
    assert len(res.json()) >= 1


def test_vehicle_crud_workflow():
    login_res = client.post("/api/auth/login", json={"email": "admin@fleetflow.io", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create vehicle
    new_veh = {
        "vehicle_id": "TEST-BUS-99",
        "registration_number": "KA-01-EQ-9999",
        "vehicle_type": "Bus",
        "capacity": 4500.0,
        "fuel_type": "Electric",
        "current_status": "Available",
        "location": "Whitefield Terminal"
    }
    create_res = client.post("/api/vehicles/", headers=headers, json=new_veh)
    assert create_res.status_code == 201
    created_id = create_res.json()["vehicle_id"]

    # 2. Get vehicle
    get_res = client.get(f"/api/vehicles/{created_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["registration_number"] == "KA-01-EQ-9999"

    # 3. Update vehicle
    update_res = client.put(
        f"/api/vehicles/{created_id}",
        headers=headers,
        json={"current_status": "In Transit", "location": "Hosur Highway"}
    )
    assert update_res.status_code == 200
    assert update_res.json()["current_status"] == "In Transit"

    # 4. Duplicate check should fail
    dup_res = client.post("/api/vehicles/", headers=headers, json=new_veh)
    assert dup_res.status_code == 400

    # 5. Delete vehicle
    del_res = client.delete(f"/api/vehicles/{created_id}", headers=headers)
    assert del_res.status_code == 204


def test_rbac_driver_forbidden_to_register():
    # Login as driver
    login_res = client.post("/api/auth/login", json={"email": "driver.rajesh@fleetflow.io", "password": "driver123"})
    driver_token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {driver_token}"}

    # Try to register a vehicle
    res = client.post(
        "/api/vehicles/",
        headers=headers,
        json={
            "vehicle_id": "FORBIDDEN-01",
            "registration_number": "XX-99-9999",
            "vehicle_type": "Car",
            "capacity": 500.0,
            "fuel_type": "Petrol",
            "current_status": "Available",
            "location": "Depot"
        }
    )
    assert res.status_code == 403
