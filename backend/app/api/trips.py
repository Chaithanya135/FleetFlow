from typing import Any, List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.trip import TripAssignRequest, TripCreate, TripOut, TripStatusUpdate
from app.services.trip_service import TripService

router = APIRouter()

MANAGER_ROLES = [
    UserRole.ADMINISTRATOR.value,
    UserRole.FLEET_MANAGER.value,
    UserRole.DISPATCHER.value,
]


@router.get("/", response_model=List[TripOut])
def list_trips(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
    status_filter: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
) -> Any:
    return TripService.get_trips(db, current_user, status_filter=status_filter, skip=skip, limit=limit)


@router.post("/", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(
    trip_in: TripCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return TripService.create_trip(db, trip_in, current_user)


@router.get("/{trip_id}", response_model=TripOut)
def get_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return TripService.get_trip_by_id(db, trip_id, current_user)


@router.post("/{trip_id}/assign", response_model=TripOut)
def assign_trip_resources(
    trip_id: int,
    assign_in: TripAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return TripService.assign_trip(db, trip_id, assign_in, current_user)


@router.patch("/{trip_id}/status", response_model=TripOut)
def update_trip_status(
    trip_id: int,
    status_in: TripStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return TripService.update_trip_status(db, trip_id, status_in, current_user)
