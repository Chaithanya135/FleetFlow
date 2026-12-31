from datetime import datetime, timezone
from app.database.session import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.vehicle import Vehicle, VehicleType, FuelType, VehicleStatus


def init_db() -> None:
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Check if users already seeded
        if db.query(User).count() == 0:
            print("Seeding demo users for all four roles...")
            demo_users = [
                User(
                    full_name="FleetFlow System Administrator",
                    email="admin@fleetflow.io",
                    hashed_password=get_password_hash("admin123"),
                    role=UserRole.ADMINISTRATOR.value,
                    is_active=True,
                ),
                User(
                    full_name="Vikram Sharma (Fleet Manager)",
                    email="manager@fleetflow.io",
                    hashed_password=get_password_hash("manager123"),
                    role=UserRole.FLEET_MANAGER.value,
                    is_active=True,
                ),
                User(
                    full_name="Pooja Mehta (Dispatcher)",
                    email="dispatcher@fleetflow.io",
                    hashed_password=get_password_hash("dispatcher123"),
                    role=UserRole.DISPATCHER.value,
                    is_active=True,
                ),
                User(
                    full_name="Rajesh Kumar (Driver)",
                    email="driver.rajesh@fleetflow.io",
                    hashed_password=get_password_hash("driver123"),
                    role=UserRole.DRIVER.value,
                    is_active=True,
                ),
                User(
                    full_name="Suresh Gowda (Driver)",
                    email="driver.suresh@fleetflow.io",
                    hashed_password=get_password_hash("driver123"),
                    role=UserRole.DRIVER.value,
                    is_active=True,
                ),
            ]
            for u in demo_users:
                db.add(u)
            db.commit()
            print("Demo users successfully created.")

        # Retrieve drivers for assignment
        driver_rajesh = db.query(User).filter(User.email == "driver.rajesh@fleetflow.io").first()
        driver_suresh = db.query(User).filter(User.email == "driver.suresh@fleetflow.io").first()

        # Check if vehicles already seeded
        if db.query(Vehicle).count() == 0:
            print("Seeding at least 8 sample vehicles across types, fuels, and statuses...")
            sample_vehicles = [
                Vehicle(
                    vehicle_id="TRK-101",
                    registration_number="KA-01-MJ-4050",
                    vehicle_type=VehicleType.TRUCK.value,
                    capacity=28000.0,
                    fuel_type=FuelType.DIESEL.value,
                    assigned_driver_id=driver_rajesh.id if driver_rajesh else None,
                    current_status=VehicleStatus.IN_TRANSIT.value,
                    location="Bangalore Express Hub",
                ),
                Vehicle(
                    vehicle_id="VAN-202",
                    registration_number="KA-05-EV-1122",
                    vehicle_type=VehicleType.VAN.value,
                    capacity=2500.0,
                    fuel_type=FuelType.ELECTRIC.value,
                    assigned_driver_id=driver_suresh.id if driver_suresh else None,
                    current_status=VehicleStatus.ACTIVE.value,
                    location="Bangalore Koramangala Hub",
                ),
                Vehicle(
                    vehicle_id="BUS-303",
                    registration_number="MH-02-EA-9812",
                    vehicle_type=VehicleType.BUS.value,
                    capacity=5500.0,
                    fuel_type=FuelType.CNG.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.AVAILABLE.value,
                    location="Mumbai Port Terminal",
                ),
                Vehicle(
                    vehicle_id="CAR-404",
                    registration_number="DL-01-CV-3341",
                    vehicle_type=VehicleType.CAR.value,
                    capacity=650.0,
                    fuel_type=FuelType.PETROL.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.AVAILABLE.value,
                    location="Delhi NCR Depot",
                ),
                Vehicle(
                    vehicle_id="CNT-505",
                    registration_number="TN-07-TR-7890",
                    vehicle_type=VehicleType.CONTAINER_VEHICLE.value,
                    capacity=35000.0,
                    fuel_type=FuelType.DIESEL.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.UNDER_MAINTENANCE.value,
                    location="Chennai Service Yard",
                ),
                Vehicle(
                    vehicle_id="TRK-106",
                    registration_number="MH-12-VN-4401",
                    vehicle_type=VehicleType.TRUCK.value,
                    capacity=22000.0,
                    fuel_type=FuelType.HYBRID.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.AVAILABLE.value,
                    location="Pune Logistics Center",
                ),
                Vehicle(
                    vehicle_id="VAN-207",
                    registration_number="TS-09-EV-8822",
                    vehicle_type=VehicleType.VAN.value,
                    capacity=3200.0,
                    fuel_type=FuelType.ELECTRIC.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.IN_TRANSIT.value,
                    location="Hyderabad Tech Corridor",
                ),
                Vehicle(
                    vehicle_id="CNT-508",
                    registration_number="GJ-01-XX-9090",
                    vehicle_type=VehicleType.CONTAINER_VEHICLE.value,
                    capacity=40000.0,
                    fuel_type=FuelType.DIESEL.value,
                    assigned_driver_id=None,
                    current_status=VehicleStatus.ACTIVE.value,
                    location="Ahmedabad Cargo Port",
                ),
            ]
            for v in sample_vehicles:
                db.add(v)
            db.commit()
            print("8 sample vehicles seeded successfully.")

        # Seed Milestone 2 trips, shipments, events, and simulated GPS logs
        from app.seed_milestone2 import seed_milestone2
        seed_milestone2(db)

        # Seed Milestone 3 maintenance, alerts, driver profiles, attendance, and fuel records
        from app.seed_milestone3 import seed_milestone3
        seed_milestone3(db)
    except Exception as e:
        db.rollback()
        print(f"Error during database initialization: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
