from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api import deps
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.vehicle import Vehicle, VehicleStatus, VehicleType, FuelType
from app.schemas.vehicle import VehicleCreate, VehicleUpdate, VehicleOut

router = APIRouter()


@router.get("/", response_model=List[VehicleOut])
def list_vehicles(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    status_filter: Optional[VehicleStatus] = None,
    type_filter: Optional[VehicleType] = None,
    fuel_filter: Optional[FuelType] = None,
    search: Optional[str] = None
) -> Any:
    """
    List vehicles with real-time operational filters (Status, Type, Fuel, Search query).
    """
    query = db.query(Vehicle)

    if status_filter:
        query = query.filter(Vehicle.current_status == status_filter)
    if type_filter:
        query = query.filter(Vehicle.vehicle_type == type_filter)
    if fuel_filter:
        query = query.filter(Vehicle.fuel_type == fuel_filter)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Vehicle.vehicle_id.ilike(search_pattern),
                Vehicle.registration_number.ilike(search_pattern),
                Vehicle.make.ilike(search_pattern),
                Vehicle.model.ilike(search_pattern),
                Vehicle.current_city.ilike(search_pattern),
            )
        )

    # If the user is a Driver, they can prioritize or see their assigned vehicles
    if current_user.role == UserRole.DRIVER:
        # Drivers see full fleet or can focus on theirs
        pass

    vehicles = query.order_by(Vehicle.id.desc()).offset(skip).limit(limit).all()
    return vehicles


@router.post("/", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def register_vehicle(
    vehicle_in: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        deps.require_roles([UserRole.ADMINISTRATOR, UserRole.FLEET_MANAGER, UserRole.DISPATCHER])
    )
) -> Any:
    """
    Vehicle Registration Workflow:
    Enrolls a new vehicle into the fleet database with unique vehicle_id and registration_number validation.
    Restricted to Administrator, Fleet Manager, and Dispatcher.
    """
    # Check duplicate Vehicle ID
    if db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_in.vehicle_id).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vehicle with Fleet ID '{vehicle_in.vehicle_id}' already registered."
        )

    # Check duplicate Registration Number
    if db.query(Vehicle).filter(Vehicle.registration_number == vehicle_in.registration_number).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vehicle with Registration Number '{vehicle_in.registration_number}' already registered."
        )

    # If driver is assigned, verify driver exists
    if vehicle_in.assigned_driver_id:
        driver = db.query(User).filter(
            User.id == vehicle_in.assigned_driver_id,
            User.role == UserRole.DRIVER
        ).first()
        if not driver:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Assigned driver ID '{vehicle_in.assigned_driver_id}' does not exist or is not a driver."
            )

    vehicle = Vehicle(**vehicle_in.model_dump())
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle_by_id(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve single vehicle details and telemetry by primary key ID.
    """
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vehicle with ID {vehicle_id} not found."
        )
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    vehicle_in: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        deps.require_roles([UserRole.ADMINISTRATOR, UserRole.FLEET_MANAGER, UserRole.DISPATCHER])
    )
) -> Any:
    """
    Update vehicle information, telemetry, status, or driver assignment.
    """
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vehicle with ID {vehicle_id} not found."
        )

    update_data = vehicle_in.model_dump(exclude_unset=True)

    # Check unique registration number if updated
    if "registration_number" in update_data and update_data["registration_number"] != vehicle.registration_number:
        existing = db.query(Vehicle).filter(Vehicle.registration_number == update_data["registration_number"]).first()
        if existing and existing.id != vehicle.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Another vehicle already has this registration number."
            )

    # Check driver assignment validity
    if "assigned_driver_id" in update_data and update_data["assigned_driver_id"] is not None:
        driver = db.query(User).filter(
            User.id == update_data["assigned_driver_id"],
            User.role == UserRole.DRIVER
        ).first()
        if not driver:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Assigned user is not a valid Driver."
            )

    for field, value in update_data.items():
        setattr(vehicle, field, value)

    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.patch("/{vehicle_id}/status", response_model=VehicleOut)
def update_vehicle_status(
    vehicle_id: int,
    new_status: VehicleStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Quick status transition workflow (e.g., driver marking In Transit or Maintenance).
    """
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vehicle with ID {vehicle_id} not found."
        )

    # Drivers can only update their own assigned vehicle
    if current_user.role == UserRole.DRIVER and vehicle.assigned_driver_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Drivers can only update status for their assigned vehicle."
        )

    vehicle.current_status = new_status
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        deps.require_roles([UserRole.ADMINISTRATOR, UserRole.FLEET_MANAGER])
    )
) -> None:
    """
    Decommission / delete a vehicle from the fleet.
    Restricted to Administrator and Fleet Manager.
    """
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vehicle with ID {vehicle_id} not found."
        )
    db.delete(vehicle)
    db.commit()
    return None
