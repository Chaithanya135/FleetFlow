from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status
from app.models.vehicle import Vehicle, VehicleStatus, VehicleType, FuelType
from app.models.user import User, UserRole
from app.schemas.vehicle import VehicleCreate, VehicleUpdate


class VehicleService:
    @staticmethod
    def get_vehicles(
        db: Session,
        skip: int = 0,
        limit: int = 100,
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
        type_filter: Optional[str] = None
    ) -> List[Vehicle]:
        query = db.query(Vehicle)

        if status_filter:
            query = query.filter(Vehicle.current_status == status_filter)
        if type_filter:
            query = query.filter(Vehicle.vehicle_type == type_filter)
        if search:
            pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Vehicle.vehicle_id.ilike(pattern),
                    Vehicle.registration_number.ilike(pattern),
                    Vehicle.location.ilike(pattern),
                    Vehicle.vehicle_type.ilike(pattern)
                )
            )
        return query.order_by(Vehicle.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_vehicle_by_id(db: Session, vehicle_id_or_pk: str) -> Vehicle:
        # Support looking up either by primary key or by string vehicle_id (e.g. TRK-101)
        if vehicle_id_or_pk.isdigit():
            vehicle = db.query(Vehicle).filter(
                or_(Vehicle.id == int(vehicle_id_or_pk), Vehicle.vehicle_id == vehicle_id_or_pk)
            ).first()
        else:
            vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_id_or_pk).first()

        if not vehicle:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vehicle '{vehicle_id_or_pk}' not found."
            )
        return vehicle

    @staticmethod
    def register_vehicle(db: Session, vehicle_in: VehicleCreate) -> Vehicle:
        # Check duplicate vehicle_id
        if db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_in.vehicle_id).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Vehicle ID '{vehicle_in.vehicle_id}' is already registered."
            )

        # Check duplicate registration_number
        if db.query(Vehicle).filter(Vehicle.registration_number == vehicle_in.registration_number).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Registration Number '{vehicle_in.registration_number}' is already registered."
            )

        # Verify driver exists if assigned
        if vehicle_in.assigned_driver_id:
            driver = db.query(User).filter(
                User.id == vehicle_in.assigned_driver_id,
                User.role == UserRole.DRIVER.value
            ).first()
            if not driver:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"User ID {vehicle_in.assigned_driver_id} is not an active driver."
                )

        vehicle = Vehicle(**vehicle_in.model_dump())
        db.add(vehicle)
        db.commit()
        db.refresh(vehicle)
        return vehicle

    @staticmethod
    def update_vehicle(db: Session, vehicle_id_or_pk: str, vehicle_in: VehicleUpdate) -> Vehicle:
        vehicle = VehicleService.get_vehicle_by_id(db, vehicle_id_or_pk)
        update_data = vehicle_in.model_dump(exclude_unset=True)

        if "registration_number" in update_data and update_data["registration_number"] != vehicle.registration_number:
            existing = db.query(Vehicle).filter(
                Vehicle.registration_number == update_data["registration_number"]
            ).first()
            if existing and existing.id != vehicle.id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Another vehicle already has this registration number."
                )

        if "assigned_driver_id" in update_data and update_data["assigned_driver_id"] is not None:
            driver = db.query(User).filter(
                User.id == update_data["assigned_driver_id"],
                User.role == UserRole.DRIVER.value
            ).first()
            if not driver:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Assigned user is not a valid driver."
                )

        for key, value in update_data.items():
            setattr(vehicle, key, value)

        db.commit()
        db.refresh(vehicle)
        return vehicle

    @staticmethod
    def delete_vehicle(db: Session, vehicle_id_or_pk: str) -> None:
        vehicle = VehicleService.get_vehicle_by_id(db, vehicle_id_or_pk)
        db.delete(vehicle)
        db.commit()
