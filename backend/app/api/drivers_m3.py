from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.driver_m3 import (
    AttendanceCreate,
    AttendanceOut,
    DriverDetailOut,
    DriverPerformanceOut,
    DriverProfileCreate,
    DriverProfileUpdate,
)
from app.services.driver_m3_service import DriverM3Service

router = APIRouter()

MANAGER_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value]
DISPATCH_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value, UserRole.DISPATCHER.value]


@router.get("/profiles", response_model=List[DriverDetailOut])
def get_driver_profiles(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return DriverM3Service.list_driver_details(db, current_user)


@router.post("/register", response_model=DriverDetailOut, status_code=status.HTTP_201_CREATED)
def register_driver(
    payload: DriverProfileCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return DriverM3Service.register_driver(db, payload)


@router.put("/profiles/{user_id}", response_model=DriverDetailOut)
def update_driver_profile(
    user_id: int,
    payload: DriverProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(DISPATCH_ROLES)),
) -> Any:
    return DriverM3Service.update_profile(db, user_id, payload)


@router.get("/attendance", response_model=List[AttendanceOut])
def list_attendance(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
    driver_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Any:
    return DriverM3Service.list_attendance(db, current_user, driver_id, status_filter, start_date, end_date)


@router.post("/attendance", response_model=AttendanceOut, status_code=status.HTTP_201_CREATED)
def record_attendance(
    payload: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(DISPATCH_ROLES)),
) -> Any:
    return DriverM3Service.record_attendance(db, payload)


@router.get("/performance", response_model=List[DriverPerformanceOut])
def get_driver_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(DISPATCH_ROLES)),
) -> Any:
    return DriverM3Service.get_performance_analytics(db)
