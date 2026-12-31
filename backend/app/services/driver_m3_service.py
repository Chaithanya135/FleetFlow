import random
from datetime import date, timedelta, datetime, timezone
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.vehicle import Vehicle
from app.models.trip import Trip, TripStatus
from app.models.shipment import Shipment, ShipmentStatus
from app.models.driver_m3 import DriverProfile, DriverAttendance, AttendanceStatus
from app.schemas.driver_m3 import (
    DriverProfileCreate,
    DriverProfileUpdate,
    DriverDetailOut,
    AttendanceCreate,
    DriverPerformanceOut,
)


class DriverM3Service:
    @staticmethod
    def _ensure_profile(db: Session, user: User) -> DriverProfile:
        prof = db.query(DriverProfile).filter(DriverProfile.user_id == user.id).first()
        if not prof:
            prof = DriverProfile(
                user_id=user.id,
                driver_code=f"DRV-{100 + user.id}",
                license_number=f"KA01-2020-00{user.id:03d}",
                license_expiry_date=date.today() + timedelta(days=365),
                phone="+91-98450-00000",
                experience_years=4.0,
                availability_status="Available",
            )
            db.add(prof)
            db.commit()
            db.refresh(prof)
        return prof

    @classmethod
    def list_driver_details(cls, db: Session, current_user: User) -> List[DriverDetailOut]:
        query = db.query(User).filter(User.role == UserRole.DRIVER.value)
        if current_user.role == UserRole.DRIVER.value:
            query = query.filter(User.id == current_user.id)
        drivers = query.order_by(User.id.asc()).all()
        today = date.today()

        result: List[DriverDetailOut] = []
        for u in drivers:
            prof = cls._ensure_profile(db, u)
            assigned_vehicles = [
                v.vehicle_id for v in db.query(Vehicle).filter(Vehicle.assigned_driver_id == u.id).all()
            ]
            active_trips = (
                db.query(Trip)
                .filter(
                    Trip.driver_id == u.id,
                    Trip.trip_status.in_([TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]),
                )
                .count()
            )
            completed_trips = (
                db.query(Trip)
                .filter(Trip.driver_id == u.id, Trip.trip_status == TripStatus.COMPLETED.value)
                .count()
            )
            days_left = (prof.license_expiry_date - today).days

            result.append(
                DriverDetailOut(
                    user_id=u.id,
                    full_name=u.full_name,
                    email=u.email,
                    is_active=u.is_active,
                    driver_code=prof.driver_code,
                    license_number=prof.license_number,
                    license_expiry_date=prof.license_expiry_date,
                    license_expiring_soon=(0 <= days_left <= 30),
                    license_expired=(days_left < 0),
                    phone=prof.phone,
                    experience_years=prof.experience_years,
                    availability_status="On Trip" if active_trips > 0 else prof.availability_status,
                    assigned_vehicles=assigned_vehicles,
                    active_trips=active_trips,
                    completed_trips=completed_trips,
                    notes=prof.notes,
                )
            )
        return result

    @classmethod
    def register_driver(cls, db: Session, data: DriverProfileCreate) -> DriverDetailOut:
        if db.query(User).filter(User.email == data.email).first():
            raise HTTPException(status_code=400, detail=f"Email '{data.email}' already registered.")
        if db.query(DriverProfile).filter(DriverProfile.license_number == data.license_number).first():
            raise HTTPException(status_code=400, detail=f"License number '{data.license_number}' already exists.")

        user = User(
            full_name=data.full_name,
            email=data.email,
            hashed_password=get_password_hash(data.password),
            role=UserRole.DRIVER.value,
            is_active=True,
        )
        db.add(user)
        db.flush()

        code = data.driver_code or f"DRV-{random.randint(200, 999)}"
        prof = DriverProfile(
            user_id=user.id,
            driver_code=code,
            license_number=data.license_number,
            license_expiry_date=data.license_expiry_date,
            phone=data.phone,
            experience_years=data.experience_years,
            availability_status=data.availability_status,
            notes=data.notes,
        )
        db.add(prof)
        db.commit()

        details = cls.list_driver_details(db, User(role=UserRole.ADMINISTRATOR.value))
        return next(d for d in details if d.user_id == user.id)

    @classmethod
    def update_profile(cls, db: Session, user_id: int, data: DriverProfileUpdate) -> DriverDetailOut:
        user = db.query(User).filter(User.id == user_id, User.role == UserRole.DRIVER.value).first()
        if not user:
            raise HTTPException(status_code=404, detail="Driver not found.")
        prof = cls._ensure_profile(db, user)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(prof, field, value)
        db.commit()
        details = cls.list_driver_details(db, User(role=UserRole.ADMINISTRATOR.value))
        return next(d for d in details if d.user_id == user.id)

    @staticmethod
    def list_attendance(
        db: Session,
        current_user: User,
        driver_id: Optional[int] = None,
        status_filter: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> List[DriverAttendance]:
        q = db.query(DriverAttendance).options(joinedload(DriverAttendance.driver))
        if current_user.role == UserRole.DRIVER.value:
            q = q.filter(DriverAttendance.driver_id == current_user.id)
        elif driver_id:
            q = q.filter(DriverAttendance.driver_id == driver_id)
        if status_filter and status_filter != "All":
            q = q.filter(DriverAttendance.status == status_filter)
        if start_date:
            q = q.filter(DriverAttendance.attendance_date >= start_date)
        if end_date:
            q = q.filter(DriverAttendance.attendance_date <= end_date)
        return q.order_by(DriverAttendance.attendance_date.desc(), DriverAttendance.id.desc()).all()

    @staticmethod
    def record_attendance(db: Session, data: AttendanceCreate) -> DriverAttendance:
        driver = db.query(User).filter(User.id == data.driver_id, User.role == UserRole.DRIVER.value).first()
        if not driver:
            raise HTTPException(status_code=404, detail="Driver not found.")
        existing = (
            db.query(DriverAttendance)
            .filter(
                DriverAttendance.driver_id == data.driver_id,
                DriverAttendance.attendance_date == data.attendance_date,
            )
            .first()
        )
        if existing:
            existing.status = data.status
            existing.check_in_time = data.check_in_time
            existing.check_out_time = data.check_out_time
            existing.notes = data.notes
            db.commit()
            db.refresh(existing)
            return existing

        rec = DriverAttendance(**data.model_dump())
        db.add(rec)
        db.commit()
        return (
            db.query(DriverAttendance)
            .options(joinedload(DriverAttendance.driver))
            .filter(DriverAttendance.id == rec.id)
            .first()
        )

    @classmethod
    def get_performance_analytics(cls, db: Session) -> List[DriverPerformanceOut]:
        drivers = db.query(User).filter(User.role == UserRole.DRIVER.value).all()
        output: List[DriverPerformanceOut] = []
        for u in drivers:
            prof = cls._ensure_profile(db, u)
            trips = db.query(Trip).filter(Trip.driver_id == u.id).all()
            completed = [t for t in trips if t.trip_status == TripStatus.COMPLETED.value]
            active = [t for t in trips if t.trip_status in [TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]]
            avg_dur = (
                round(sum(t.estimated_duration_min for t in completed) / len(completed), 1)
                if completed
                else 0.0
            )

            shipments = db.query(Shipment).filter(Shipment.assigned_driver_id == u.id).all()
            delivered = [s for s in shipments if s.status == ShipmentStatus.DELIVERED.value]
            delayed = [s for s in shipments if s.status == ShipmentStatus.DELAYED.value]
            total_s = len(shipments)
            comp_rate = round((len(delivered) / total_s) * 100.0, 1) if total_s > 0 else 0.0
            on_time = len([s for s in delivered])
            on_time_rate = (
                round((on_time / (len(delivered) + len(delayed))) * 100.0, 1)
                if (len(delivered) + len(delayed)) > 0
                else 100.0 if delivered else 0.0
            )
            present_days = (
                db.query(DriverAttendance)
                .filter(
                    DriverAttendance.driver_id == u.id,
                    DriverAttendance.status == AttendanceStatus.PRESENT.value,
                )
                .count()
            )

            output.append(
                DriverPerformanceOut(
                    driver_id=u.id,
                    driver_name=u.full_name,
                    driver_code=prof.driver_code,
                    completed_trips=len(completed),
                    active_trips=len(active),
                    delayed_shipments=len(delayed),
                    delivered_shipments=len(delivered),
                    total_shipments=total_s,
                    delivery_completion_rate_pct=comp_rate,
                    on_time_delivery_rate_pct=on_time_rate,
                    avg_trip_duration_min=avg_dur,
                    attendance_present_days=present_days,
                    formula_note="Completion Rate = Delivered / Total Assigned Shipments × 100; On-Time Rate = Delivered / (Delivered + Delayed) × 100.",
                )
            )
        return output
