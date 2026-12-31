from typing import Any, List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.vehicle import VehicleCreate, VehicleUpdate, VehicleOut
from app.services.vehicle_service import VehicleService

router = APIRouter()


@router.get("/", response_model=List[VehicleOut])
def get_all_vehicles(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    type_filter: Optional[str] = None
) -> Any:
    """
    List fleet vehicles with search, status filter, and type filter.
    """
    # If role is Driver, filter to assigned vehicle or show full fleet
    if current_user.role == UserRole.DRIVER.value:
        pass  # Drivers can view fleet inventory or focus on assigned asset
    return VehicleService.get_vehicles(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        status_filter=status_filter,
        type_filter=type_filter
    )


@router.post("/", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def register_vehicle(
    vehicle_in: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value]))
) -> Any:
    """
    Registers a new vehicle in PostgreSQL.
    Restricted to Administrator and Fleet Manager.
    """
    return VehicleService.register_vehicle(db, vehicle_in)


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(
    vehicle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Retrieves single vehicle details by vehicle ID or database primary key.
    """
    return VehicleService.get_vehicle_by_id(db, vehicle_id)


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: str,
    vehicle_in: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([
        UserRole.ADMINISTRATOR.value,
        UserRole.FLEET_MANAGER.value,
        UserRole.DISPATCHER.value
    ]))
) -> Any:
    """
    Updates vehicle specifications, status, location, or driver assignment.
    """
    return VehicleService.update_vehicle(db, vehicle_id, vehicle_in)


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(
    vehicle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value]))
) -> None:
    """
    Decommissions / deletes a vehicle from the fleet.
    Restricted to Administrator and Fleet Manager.
    """
    VehicleService.delete_vehicle(db, vehicle_id)
    return None
