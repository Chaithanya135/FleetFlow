from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.fuel import FuelAnalyticsOut, FuelRecordCreate, FuelRecordOut
from app.services.fuel_service import FuelService

router = APIRouter()

MANAGER_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value]
VIEW_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value, UserRole.DISPATCHER.value]


@router.get("/", response_model=List[FuelRecordOut])
def list_fuel_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    vehicle_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Any:
    return FuelService.list_records(db, vehicle_id, start_date, end_date)


@router.post("/", response_model=FuelRecordOut, status_code=status.HTTP_201_CREATED)
def add_fuel_record(
    payload: FuelRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return FuelService.create_record(db, payload)


@router.get("/analytics", response_model=FuelAnalyticsOut)
def get_fuel_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    vehicle_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Any:
    return FuelService.get_analytics(db, vehicle_id, start_date, end_date)
