from typing import Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardStats, VehicleStatusResponse, ActivityItem
from app.services.dashboard_service import DashboardService

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Computes key performance metrics: Total, Active, Available, Maintenance, Drivers, and Utilization %.
    """
    return DashboardService.get_stats(db)


@router.get("/vehicle-status", response_model=VehicleStatusResponse)
def get_vehicle_status_breakdown(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Returns breakdown across Active, Available, In Transit, and Under Maintenance.
    """
    return DashboardService.get_vehicle_status(db)


@router.get("/recent-activity", response_model=List[ActivityItem])
def get_recent_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Returns recent operational activity feed.
    """
    return DashboardService.get_recent_activity(db)
