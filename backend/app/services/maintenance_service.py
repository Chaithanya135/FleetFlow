import random
from datetime import date, timedelta, datetime, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.maintenance import MaintenanceRecord, MaintenanceStatus, Alert
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.driver_m3 import DriverProfile
from app.schemas.maintenance import (
    MaintenanceCreate,
    MaintenanceUpdate,
    MaintenanceCompleteRequest,
)


class MaintenanceService:
    @staticmethod
    def _generate_code(db: Session) -> str:
        for _ in range(10):
            code = f"MNT-2026-{random.randint(100, 999)}"
            if not db.query(MaintenanceRecord).filter(MaintenanceRecord.maintenance_code == code).first():
                return code
        return f"MNT-2026-{int(datetime.now(timezone.utc).timestamp())}"

    @staticmethod
    def _create_alert_if_missing(
        db: Session,
        alert_type: str,
        severity: str,
        message: str,
        vehicle_id: Optional[int] = None,
        maintenance_id: Optional[int] = None,
        driver_id: Optional[int] = None,
    ) -> Optional[Alert]:
        q = db.query(Alert).filter(
            Alert.alert_type == alert_type,
            Alert.message == message,
            Alert.is_read == False,
        )
        if q.first():
            return None
        alert = Alert(
            alert_type=alert_type,
            severity=severity,
            message=message,
            vehicle_id=vehicle_id,
            maintenance_id=maintenance_id,
            driver_id=driver_id,
            is_read=False,
        )
        db.add(alert)
        return alert

    @staticmethod
    def list_records(
        db: Session,
        vehicle_id: Optional[int] = None,
        status_filter: Optional[str] = None,
        category_filter: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        filter_mode: Optional[str] = None,  # overdue | upcoming
    ) -> List[MaintenanceRecord]:
        q = db.query(MaintenanceRecord).options(joinedload(MaintenanceRecord.vehicle))
        if vehicle_id:
            q = q.filter(MaintenanceRecord.vehicle_id == vehicle_id)
        if status_filter and status_filter != "All":
            q = q.filter(MaintenanceRecord.status == status_filter)
        if category_filter and category_filter != "All":
            q = q.filter(MaintenanceRecord.category == category_filter)
        if start_date:
            q = q.filter(MaintenanceRecord.scheduled_date >= start_date)
        if end_date:
            q = q.filter(MaintenanceRecord.scheduled_date <= end_date)

        today = date.today()
        if filter_mode == "overdue":
            q = q.filter(
                MaintenanceRecord.scheduled_date < today,
                MaintenanceRecord.status.in_([MaintenanceStatus.SCHEDULED.value, MaintenanceStatus.DUE.value]),
            )
        elif filter_mode == "upcoming":
            q = q.filter(
                MaintenanceRecord.scheduled_date >= today,
                MaintenanceRecord.scheduled_date <= today + timedelta(days=14),
                MaintenanceRecord.status.in_([MaintenanceStatus.SCHEDULED.value, MaintenanceStatus.DUE.value]),
            )
        return q.order_by(MaintenanceRecord.scheduled_date.asc(), MaintenanceRecord.id.desc()).all()

    @staticmethod
    def get_record(db: Session, record_id: int) -> MaintenanceRecord:
        rec = (
            db.query(MaintenanceRecord)
            .options(joinedload(MaintenanceRecord.vehicle))
            .filter(MaintenanceRecord.id == record_id)
            .first()
        )
        if not rec:
            raise HTTPException(status_code=404, detail=f"Maintenance record {record_id} not found.")
        return rec

    @classmethod
    def create_record(cls, db: Session, data: MaintenanceCreate) -> MaintenanceRecord:
        vehicle = db.query(Vehicle).filter(Vehicle.id == data.vehicle_id).first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found.")

        code = data.maintenance_code or cls._generate_code(db)
        if db.query(MaintenanceRecord).filter(MaintenanceRecord.maintenance_code == code).first():
            raise HTTPException(status_code=400, detail=f"Maintenance code '{code}' already exists.")

        rec = MaintenanceRecord(
            maintenance_code=code,
            vehicle_id=data.vehicle_id,
            category=data.category,
            description=data.description,
            service_provider=data.service_provider,
            scheduled_date=data.scheduled_date,
            service_date=data.service_date,
            estimated_cost=data.estimated_cost,
            odometer_reading=data.odometer_reading,
            priority=data.priority,
            status=data.status,
            notes=data.notes,
        )
        db.add(rec)
        db.flush()

        # Sync vehicle status if maintenance starts immediately
        if rec.status == MaintenanceStatus.IN_PROGRESS.value:
            vehicle.current_status = VehicleStatus.UNDER_MAINTENANCE.value
            cls._create_alert_if_missing(
                db,
                "Vehicle Maintenance Status",
                "High",
                f"Vehicle {vehicle.vehicle_id} entered maintenance ({rec.category}).",
                vehicle_id=vehicle.id,
                maintenance_id=rec.id,
            )
        elif rec.priority == "Critical":
            cls._create_alert_if_missing(
                db,
                "Critical Maintenance",
                "Critical",
                f"Critical maintenance {rec.maintenance_code} scheduled for {vehicle.vehicle_id} ({rec.category}).",
                vehicle_id=vehicle.id,
                maintenance_id=rec.id,
            )

        db.commit()
        return cls.get_record(db, rec.id)

    @classmethod
    def update_record(cls, db: Session, record_id: int, data: MaintenanceUpdate) -> MaintenanceRecord:
        rec = cls.get_record(db, record_id)
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(rec, field, value)

        vehicle = db.query(Vehicle).filter(Vehicle.id == rec.vehicle_id).first()
        if vehicle and "status" in update_data:
            if rec.status == MaintenanceStatus.IN_PROGRESS.value:
                vehicle.current_status = VehicleStatus.UNDER_MAINTENANCE.value
            elif rec.status in [MaintenanceStatus.COMPLETED.value, MaintenanceStatus.CANCELLED.value]:
                # Return vehicle to Available if no other In Progress maintenance exists
                other_active = (
                    db.query(MaintenanceRecord)
                    .filter(
                        MaintenanceRecord.vehicle_id == vehicle.id,
                        MaintenanceRecord.id != rec.id,
                        MaintenanceRecord.status == MaintenanceStatus.IN_PROGRESS.value,
                    )
                    .first()
                )
                if not other_active and vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                    vehicle.current_status = VehicleStatus.AVAILABLE.value

        db.commit()
        return cls.get_record(db, rec.id)

    @classmethod
    def start_maintenance(cls, db: Session, record_id: int) -> MaintenanceRecord:
        rec = cls.get_record(db, record_id)
        if rec.status in [MaintenanceStatus.COMPLETED.value, MaintenanceStatus.CANCELLED.value]:
            raise HTTPException(status_code=400, detail=f"Cannot start a {rec.status} maintenance record.")
        rec.status = MaintenanceStatus.IN_PROGRESS.value
        rec.service_date = rec.service_date or date.today()
        vehicle = db.query(Vehicle).filter(Vehicle.id == rec.vehicle_id).first()
        if vehicle:
            vehicle.current_status = VehicleStatus.UNDER_MAINTENANCE.value
            cls._create_alert_if_missing(
                db,
                "Vehicle Maintenance Status",
                "High" if rec.priority in ["High", "Critical"] else "Medium",
                f"Vehicle {vehicle.vehicle_id} is now Under Maintenance ({rec.maintenance_code}: {rec.category}).",
                vehicle_id=vehicle.id,
                maintenance_id=rec.id,
            )
        db.commit()
        return cls.get_record(db, rec.id)

    @classmethod
    def complete_maintenance(
        cls, db: Session, record_id: int, req: MaintenanceCompleteRequest
    ) -> MaintenanceRecord:
        rec = cls.get_record(db, record_id)
        if rec.status == MaintenanceStatus.CANCELLED.value:
            raise HTTPException(status_code=400, detail="Cannot complete a cancelled maintenance record.")
        rec.status = MaintenanceStatus.COMPLETED.value
        rec.completed_date = req.completed_date or date.today()
        if req.actual_cost is not None:
            rec.actual_cost = req.actual_cost
        elif rec.actual_cost is None:
            rec.actual_cost = rec.estimated_cost
        if req.odometer_reading is not None:
            rec.odometer_reading = req.odometer_reading
        if req.notes:
            rec.notes = req.notes

        vehicle = db.query(Vehicle).filter(Vehicle.id == rec.vehicle_id).first()
        if vehicle:
            other_active = (
                db.query(MaintenanceRecord)
                .filter(
                    MaintenanceRecord.vehicle_id == vehicle.id,
                    MaintenanceRecord.id != rec.id,
                    MaintenanceRecord.status == MaintenanceStatus.IN_PROGRESS.value,
                )
                .first()
            )
            if not other_active and vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                vehicle.current_status = VehicleStatus.AVAILABLE.value

        db.commit()
        return cls.get_record(db, rec.id)

    @classmethod
    def cancel_maintenance(cls, db: Session, record_id: int, notes: Optional[str] = None) -> MaintenanceRecord:
        rec = cls.get_record(db, record_id)
        if rec.status == MaintenanceStatus.COMPLETED.value:
            raise HTTPException(status_code=400, detail="Cannot cancel a completed maintenance record.")
        rec.status = MaintenanceStatus.CANCELLED.value
        if notes:
            rec.notes = notes
        vehicle = db.query(Vehicle).filter(Vehicle.id == rec.vehicle_id).first()
        if vehicle and vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
            other_active = (
                db.query(MaintenanceRecord)
                .filter(
                    MaintenanceRecord.vehicle_id == vehicle.id,
                    MaintenanceRecord.id != rec.id,
                    MaintenanceRecord.status == MaintenanceStatus.IN_PROGRESS.value,
                )
                .first()
            )
            if not other_active:
                vehicle.current_status = VehicleStatus.AVAILABLE.value
        db.commit()
        return cls.get_record(db, rec.id)

    @classmethod
    def scan_and_generate_alerts(cls, db: Session) -> dict:
        """
        Local scheduled/on-demand maintenance & license expiry alert job.
        Also invoked by the optional Celery task in app/celery_app.py.
        """
        today = date.today()
        created_count = 0

        records = (
            db.query(MaintenanceRecord)
            .options(joinedload(MaintenanceRecord.vehicle))
            .filter(MaintenanceRecord.status.in_([MaintenanceStatus.SCHEDULED.value, MaintenanceStatus.DUE.value]))
            .all()
        )
        for rec in records:
            v_code = rec.vehicle.vehicle_id if rec.vehicle else f"#{rec.vehicle_id}"
            days_until = (rec.scheduled_date - today).days
            if days_until < 0:
                rec.status = MaintenanceStatus.DUE.value
                a = cls._create_alert_if_missing(
                    db,
                    "Overdue Maintenance",
                    "Critical" if rec.priority == "Critical" else "High",
                    f"OVERDUE: {rec.category} ({rec.maintenance_code}) for {v_code} was due on {rec.scheduled_date}.",
                    vehicle_id=rec.vehicle_id,
                    maintenance_id=rec.id,
                )
                if a:
                    created_count += 1
            elif days_until <= 7:
                a = cls._create_alert_if_missing(
                    db,
                    "Maintenance Due",
                    "Medium",
                    f"Upcoming: {rec.category} ({rec.maintenance_code}) for {v_code} due in {days_until} day(s) ({rec.scheduled_date}).",
                    vehicle_id=rec.vehicle_id,
                    maintenance_id=rec.id,
                )
                if a:
                    created_count += 1

        # License expiry checks
        profiles = db.query(DriverProfile).options(joinedload(DriverProfile.user)).all()
        for prof in profiles:
            d_name = prof.user.full_name if prof.user else prof.driver_code
            days_left = (prof.license_expiry_date - today).days
            if days_left < 0:
                a = cls._create_alert_if_missing(
                    db,
                    "License Expiry",
                    "Critical",
                    f"EXPIRED LICENSE: {d_name} ({prof.license_number}) expired on {prof.license_expiry_date}.",
                    driver_id=prof.user_id,
                )
                if a:
                    created_count += 1
            elif days_left <= 30:
                a = cls._create_alert_if_missing(
                    db,
                    "License Expiry",
                    "High",
                    f"License expiring soon: {d_name} ({prof.license_number}) expires in {days_left} day(s).",
                    driver_id=prof.user_id,
                )
                if a:
                    created_count += 1

        db.commit()
        return {"scanned_maintenance": len(records), "scanned_drivers": len(profiles), "alerts_created": created_count}
