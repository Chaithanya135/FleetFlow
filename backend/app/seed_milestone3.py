from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.vehicle import Vehicle
from app.models.maintenance import MaintenanceRecord, MaintenanceStatus
from app.models.driver_m3 import DriverProfile, DriverAttendance
from app.models.fuel import FuelRecord
from app.services.maintenance_service import MaintenanceService


def seed_milestone3(db: Session) -> None:
    """
    Idempotently seeds Milestone 3 data:
    - Driver profiles (with realistic Indian licenses & 1 expiring soon)
    - Attendance records
    - Maintenance records (upcoming, overdue, in progress, completed, cancelled)
    - Fuel records (spanning 3 months with ascending odometer readings)
    - Internal alerts via MaintenanceService.scan_and_generate_alerts
    """
    today = date.today()

    driver_rajesh = db.query(User).filter(User.email == "driver.rajesh@fleetflow.io").first()
    driver_suresh = db.query(User).filter(User.email == "driver.suresh@fleetflow.io").first()

    # 1. Seed Driver Profiles
    if db.query(DriverProfile).count() == 0:
        if driver_rajesh:
            db.add(DriverProfile(
                user_id=driver_rajesh.id,
                driver_code="DRV-101",
                license_number="KA01-2019-004521",
                license_expiry_date=today + timedelta(days=280),
                phone="+91-98450-11001",
                experience_years=7.5,
                availability_status="On Trip",
                notes="Senior highway heavy-vehicle operator.",
            ))
        if driver_suresh:
            db.add(DriverProfile(
                user_id=driver_suresh.id,
                driver_code="DRV-102",
                license_number="KA05-2021-008812",
                license_expiry_date=today + timedelta(days=18),  # Expiring soon -> triggers alert!
                phone="+91-98450-22002",
                experience_years=4.5,
                availability_status="Available",
                notes="EV van & city logistics specialist.",
            ))
        db.commit()

    # 2. Seed Attendance Records
    if db.query(DriverAttendance).count() == 0:
        for days_ago in range(1, 8):
            d = today - timedelta(days=days_ago)
            if driver_rajesh:
                db.add(DriverAttendance(
                    driver_id=driver_rajesh.id,
                    attendance_date=d,
                    status="Present" if days_ago != 5 else "On Leave",
                    check_in_time="08:00" if days_ago != 5 else None,
                    check_out_time="17:30" if days_ago != 5 else None,
                    notes="Routine highway shift" if days_ago != 5 else "Approved personal leave",
                ))
            if driver_suresh:
                db.add(DriverAttendance(
                    driver_id=driver_suresh.id,
                    attendance_date=d,
                    status="Present" if days_ago != 3 else "Absent",
                    check_in_time="08:30" if days_ago != 3 else None,
                    check_out_time="17:00" if days_ago != 3 else None,
                    notes="Hub delivery shift" if days_ago != 3 else "Unplanned absence",
                ))
        db.commit()

    trk_101 = db.query(Vehicle).filter(Vehicle.vehicle_id == "TRK-101").first()
    van_202 = db.query(Vehicle).filter(Vehicle.vehicle_id == "VAN-202").first()
    bus_303 = db.query(Vehicle).filter(Vehicle.vehicle_id == "BUS-303").first()
    car_404 = db.query(Vehicle).filter(Vehicle.vehicle_id == "CAR-404").first()
    cnt_505 = db.query(Vehicle).filter(Vehicle.vehicle_id == "CNT-505").first()
    trk_106 = db.query(Vehicle).filter(Vehicle.vehicle_id == "TRK-106").first()

    # 3. Seed Maintenance Records (Overdue, Upcoming, In Progress, Completed, Cancelled)
    if db.query(MaintenanceRecord).count() == 0:
        specs = [
            ("MNT-2026-101", cnt_505, "Engine Service", "Major overhaul & coolant flush", "Tata Motors Service Yard", today - timedelta(days=2), today - timedelta(days=2), None, 28500.0, None, 142500.0, "Critical", MaintenanceStatus.IN_PROGRESS.value),
            ("MNT-2026-102", trk_101, "Oil Change", "15,000 km synthetic engine oil change", "Ashok Leyland Hub", today - timedelta(days=4), None, None, 6200.0, None, 98400.0, "High", MaintenanceStatus.DUE.value),  # Overdue
            ("MNT-2026-103", trk_106, "Brake Service", "Front & rear brake pad inspection", "Pune Express Garage", today + timedelta(days=3), None, None, 11500.0, None, 74200.0, "High", MaintenanceStatus.SCHEDULED.value),  # Upcoming
            ("MNT-2026-104", van_202, "General Inspection", "EV battery health & tire alignment", "BLR EV Care Center", today + timedelta(days=10), None, None, 4500.0, None, 31000.0, "Medium", MaintenanceStatus.SCHEDULED.value),
            ("MNT-2026-105", bus_303, "Tire Replacement", "Replaced rear dual-axle tires", "MRF Commercial Hub", today - timedelta(days=20), today - timedelta(days=20), today - timedelta(days=19), 34000.0, 35200.0, 118000.0, "Medium", MaintenanceStatus.COMPLETED.value),
            ("MNT-2026-106", car_404, "General Inspection", "Annual fitness & emission test", "Delhi Auto Works", today - timedelta(days=35), today - timedelta(days=35), today - timedelta(days=35), 2500.0, 2300.0, 45000.0, "Low", MaintenanceStatus.COMPLETED.value),
            ("MNT-2026-107", van_202, "Tire Replacement", "Duplicate scheduled request cancelled", "BLR EV Care Center", today - timedelta(days=10), None, None, 8000.0, None, 30500.0, "Low", MaintenanceStatus.CANCELLED.value),
        ]
        for code, veh, cat, desc, prov, sched, serv, comp, est, act, odo, prio, st in specs:
            if not veh:
                continue
            db.add(MaintenanceRecord(
                maintenance_code=code,
                vehicle_id=veh.id,
                category=cat,
                description=desc,
                service_provider=prov,
                scheduled_date=sched,
                service_date=serv,
                completed_date=comp,
                estimated_cost=est,
                actual_cost=act,
                odometer_reading=odo,
                priority=prio,
                status=st,
            ))
        db.commit()

    # 4. Seed Fuel Records across 3 months with ascending odometer readings
    if db.query(FuelRecord).count() == 0:
        fuel_specs = [
            ("FUL-2026-101", trk_101, "Diesel", 120.0, 10800.0, today - timedelta(days=65), 96800.0, "IndianOil NH-48 Hub"),
            ("FUL-2026-102", trk_101, "Diesel", 145.0, 13050.0, today - timedelta(days=35), 97550.0, "HPCL Krishnagiri Plaza"),
            ("FUL-2026-103", trk_101, "Diesel", 130.0, 11700.0, today - timedelta(days=5), 98300.0, "BPCL Hosur Depot"),
            ("FUL-2026-104", trk_106, "Hybrid", 95.0, 8360.0, today - timedelta(days=55), 73100.0, "Shell Expressway Pune"),
            ("FUL-2026-105", trk_106, "Hybrid", 110.0, 9680.0, today - timedelta(days=18), 74000.0, "IndianOil Lonavala"),
            ("FUL-2026-106", bus_303, "CNG", 75.0, 5850.0, today - timedelta(days=40), 117200.0, "Mahanagar Gas Mumbai"),
            ("FUL-2026-107", bus_303, "CNG", 80.0, 6240.0, today - timedelta(days=12), 117900.0, "Mahanagar Gas Thane"),
            ("FUL-2026-108", car_404, "Petrol", 38.0, 3876.0, today - timedelta(days=25), 44500.0, "IndianOil Delhi NCR"),
            ("FUL-2026-109", car_404, "Petrol", 42.0, 4284.0, today - timedelta(days=4), 45100.0, "HPCL Gurgaon"),
            ("FUL-2026-110", cnt_505, "Diesel", 180.0, 16200.0, today - timedelta(days=22), 142000.0, "BPCL Chennai Port"),
        ]
        for code, veh, ftype, qty, cost, fdate, odo, stn in fuel_specs:
            if not veh:
                continue
            db.add(FuelRecord(
                record_code=code,
                vehicle_id=veh.id,
                fuel_type=ftype,
                quantity_liters=qty,
                fuel_cost=cost,
                fuel_date=fdate,
                odometer_reading=odo,
                fuel_station=stn,
            ))
        db.commit()

    # 5. Run Alert Scanner once so initial alerts exist
    MaintenanceService.scan_and_generate_alerts(db)
