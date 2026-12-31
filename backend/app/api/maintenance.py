from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.maintenance import (
    MaintenanceCompleteRequest,
    MaintenanceCreate,
    MaintenanceOut,
    MaintenanceUpdate,
)
from app.services.maintenance_service import MaintenanceService

router = APIRouter()

MANAGER_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value]
VIEW_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value, UserRole.DISPATCHER.value]


@router.get("/", response_model=List[MaintenanceOut])
def list_maintenance(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    vehicle_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    category_filter: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    filter_mode: Optional[str] = Query(None, description="overdue or upcoming"),
) -> Any:
    return MaintenanceService.list_records(
        db=db,
        vehicle_id=vehicle_id,
        status_filter=status_filter,
        category_filter=category_filter,
        start_date=start_date,
        end_date=end_date,
        filter_mode=filter_mode,
    )


@router.post("/", response_model=MaintenanceOut, status_code=status.HTTP_201_CREATED)
def create_maintenance(
    payload: MaintenanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return MaintenanceService.create_record(db, payload)


@router.get("/{record_id}", response_model=MaintenanceOut)
def get_maintenance(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
) -> Any:
    return MaintenanceService.get_record(db, record_id)


@router.put("/{record_id}", response_model=MaintenanceOut)
def update_maintenance(
    record_id: int,
    payload: MaintenanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return MaintenanceService.update_record(db, record_id, payload)


@router.post("/{record_id}/start", response_model=MaintenanceOut)
def start_maintenance(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return MaintenanceService.start_maintenance(db, record_id)


@router.post("/{record_id}/complete", response_model=MaintenanceOut)
def complete_maintenance(
    record_id: int,
    payload: MaintenanceCompleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return MaintenanceService.complete_maintenance(db, record_id, payload)


@router.post("/{record_id}/cancel", response_model=MaintenanceOut)
def cancel_maintenance(
    record_id: int,
    notes: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return MaintenanceService.cancel_maintenance(db, record_id, notes)
