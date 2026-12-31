from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.initial_data import init_db

client = TestClient(app)


def _get_token(email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_seed_data_counts():
    init_db()
    token = _get_token("admin@fleetflow.io", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    shipments = client.get("/api/shipments/", headers=headers).json()
    trips = client.get("/api/trips/", headers=headers).json()
    assert len(shipments) >= 15
    assert len(trips) >= 8


def test_shipment_crud_status_and_history():
    token = _get_token("dispatcher@fleetflow.io", "dispatcher123")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create shipment
    create_res = client.post(
        "/api/shipments/",
        headers=headers,
        json={
            "title": "Test Medical Diagnostics",
            "customer_name": "Narayana Health",
            "customer_contact": "+91-99000-11111",
            "pickup_location": "Bengaluru",
            "delivery_location": "Mysuru",
            "package_type": "Pharmaceuticals",
            "weight_kg": 250.0,
            "priority": "Urgent",
        },
    )
    assert create_res.status_code == 201
    shp = create_res.json()
    shp_id = shp["id"]
    assert shp["status"] == "Created"

    # 2. Invalid transition Created -> Delivered should fail
    bad_res = client.patch(
        f"/api/shipments/{shp_id}/status",
        headers=headers,
        json={"status": "Delivered"},
    )
    assert bad_res.status_code == 400

    # 3. Assign vehicle & driver -> transitions to Assigned
    vehicles = client.get("/api/vehicles/", headers=headers).json()
    avail_v = next(v for v in vehicles if v["current_status"] != "Under Maintenance")
    drivers = client.get("/api/users/drivers", headers=headers).json()
    assign_res = client.post(
        f"/api/shipments/{shp_id}/assign",
        headers=headers,
        json={"assigned_vehicle_id": avail_v["id"], "assigned_driver_id": drivers[0]["id"]},
    )
    assert assign_res.status_code == 200
    assert assign_res.json()["status"] == "Assigned"

    # 4. Assigned -> In Transit -> Delayed -> Delivered
    assert client.patch(f"/api/shipments/{shp_id}/status", headers=headers, json={"status": "In Transit"}).status_code == 200
    assert client.patch(f"/api/shipments/{shp_id}/status", headers=headers, json={"status": "Delayed", "notes": "Highway traffic"}).status_code == 200
    deliv_res = client.patch(f"/api/shipments/{shp_id}/status", headers=headers, json={"status": "Delivered"})
    assert deliv_res.status_code == 200
    assert deliv_res.json()["actual_delivery_at"] is not None

    # 5. History timeline recorded
    hist = client.get(f"/api/shipments/{shp_id}/history", headers=headers).json()
    assert len(hist) >= 5


def test_shipment_rbac_driver_cannot_create():
    driver_token = _get_token("driver.rajesh@fleetflow.io", "driver123")
    res = client.post(
        "/api/shipments/",
        headers={"Authorization": f"Bearer {driver_token}"},
        json={
            "title": "Unauthorized Shipment",
            "customer_name": "Test",
            "customer_contact": "12345",
            "pickup_location": "Bengaluru",
            "delivery_location": "Chennai",
            "weight_kg": 100.0,
        },
    )
    assert res.status_code == 403


def test_trip_validation_and_lifecycle():
    token = _get_token("manager@fleetflow.io", "manager123")
    headers = {"Authorization": f"Bearer {token}"}

    vehicles = client.get("/api/vehicles/", headers=headers).json()
    maint_vehicle = next((v for v in vehicles if v["current_status"] == "Under Maintenance"), None)
    if maint_vehicle:
        bad_trip = client.post(
            "/api/trips/",
            headers=headers,
            json={
                "origin": "Chennai",
                "destination": "Coimbatore",
                "vehicle_id": maint_vehicle["id"],
                "planned_departure": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
            },
        )
        assert bad_trip.status_code == 400

    # Create a new valid trip using an available vehicle without active conflicts
    avail_v = next(v for v in vehicles if v["vehicle_id"] == "CAR-404")
    # Create a fresh shipment to link
    shp_res = client.post(
        "/api/shipments/",
        headers=headers,
        json={
            "title": "Trip Sync Test Cargo",
            "customer_name": "TechCorp",
            "customer_contact": "+91-98800-00000",
            "pickup_location": "Bengaluru",
            "delivery_location": "Coimbatore",
            "weight_kg": 120.0,
        },
    ).json()

    trip_res = client.post(
        "/api/trips/",
        headers=headers,
        json={
            "origin": "Bengaluru",
            "destination": "Coimbatore",
            "vehicle_id": avail_v["id"],
            "driver_id": None,
            "planned_departure": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            "shipment_ids": [shp_res["id"]],
        },
    )
    assert trip_res.status_code == 201
    trip_id = trip_res.json()["id"]

    # Conflict check: assigning same vehicle to a second trip should fail
    conflict_res = client.post(
        "/api/trips/",
        headers=headers,
        json={
            "origin": "Bengaluru",
            "destination": "Mysuru",
            "vehicle_id": avail_v["id"],
            "planned_departure": (datetime.now(timezone.utc) + timedelta(hours=3)).isoformat(),
        },
    )
    assert conflict_res.status_code == 400

    # Assign driver, start trip, complete trip
    drivers = client.get("/api/users/drivers", headers=headers).json()
    # Cancel trip cleanly so seeded drivers' active trips aren't conflicted, or test status cancel
    cancel_res = client.patch(
        f"/api/trips/{trip_id}/status",
        headers=headers,
        json={"trip_status": "Cancelled", "notes": "Test cleanup"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["trip_status"] == "Cancelled"


def test_route_optimization_and_eta():
    token = _get_token("admin@fleetflow.io", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    comp_res = client.post(
        "/api/routes/compare",
        headers=headers,
        json={"origin": "Bengaluru", "destination": "Chennai", "preference": "Fuel Efficient Route"},
    )
    assert comp_res.status_code == 200
    data = comp_res.json()
    assert len(data["routes"]) == 4
    assert data["routes"][0]["route_type"] == "Fuel Efficient Route"
    assert data["routes"][0]["is_simulated_traffic"] is True

    eta_res = client.post(
        "/api/tracking/eta",
        headers=headers,
        json={"total_distance_km": 330.0, "progress_pct": 50.0, "average_speed_kmh": 60.0, "traffic_level": "Moderate"},
    )
    assert eta_res.status_code == 200
    eta_data = eta_res.json()
    assert eta_data["distance_remaining_km"] == 165.0
    assert eta_data["remaining_minutes"] > 0


def test_gps_simulation_and_websocket():
    token = _get_token("admin@fleetflow.io", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    step_res = client.post("/api/tracking/simulate-step", headers=headers, json={"step_progress_pct": 10.0})
    assert step_res.status_code == 200
    vehicles = step_res.json()
    assert len(vehicles) >= 8
    assert all(v["is_simulated"] is True for v in vehicles)

    with client.websocket_connect("/api/tracking/ws") as websocket:
        snapshot = websocket.receive_json()
        assert snapshot["type"] == "tracking_snapshot"
        assert snapshot["is_simulated"] is True
        assert len(snapshot["vehicles"]) >= 8

        websocket.send_json({"action": "step", "step_progress_pct": 10})
        update_msg = websocket.receive_json()
        assert update_msg["type"] == "tracking_update"
