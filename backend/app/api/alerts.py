from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

from app.api import deps
from app.database.session import get_db
from app.models.maintenance import Alert
from app.models.user import User, UserRole
from app.schemas.maintenance import AlertOut
from app.services.maintenance_service import MaintenanceService

router = APIRouter()


class GenerateNotificationRequest(BaseModel):
    alert_type: str = Field("Operational Notification", min_length=2, max_length=80)
    severity: str = Field("Medium")
    message: str = Field(..., min_length=3, max_length=500)
    vehicle_id: Optional[int] = None


@router.get("/", response_model=List[AlertOut])
def list_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
    unread_only: bool = False,
    severity: Optional[str] = None,
) -> Any:
    q = db.query(Alert).options(joinedload(Alert.vehicle))
    if unread_only:
        q = q.filter(Alert.is_read == False)
    if severity and severity != "All":
        q = q.filter(Alert.severity == severity)
    return q.order_by(Alert.created_at.desc(), Alert.id.desc()).all()


@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    count = db.query(Alert).filter(Alert.is_read == False).count()
    return {"unread_count": count}


@router.post("/generate", response_model=AlertOut, status_code=status.HTTP_201_CREATED)
def generate_notification(
    payload: GenerateNotificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        deps.require_roles([
            UserRole.DRIVER.value,
            UserRole.DISPATCHER.value,
            UserRole.FLEET_MANAGER.value,
            UserRole.ADMINISTRATOR.value,
        ])
    ),
) -> Any:
    """Allows Driver and Dispatcher (and managers) to generate an operational notification."""
    alert = Alert(
        alert_type=payload.alert_type,
        severity=payload.severity,
        message=f"[{current_user.role}: {current_user.full_name}] {payload.message}",
        vehicle_id=payload.vehicle_id,
        driver_id=current_user.id if current_user.role == UserRole.DRIVER.value else None,
        is_read=False,
    )
    db.add(alert)
    db.commit()
    return db.query(Alert).options(joinedload(Alert.vehicle)).filter(Alert.id == alert.id).first()


@router.patch("/{alert_id}/read", response_model=AlertOut)
def mark_alert_read(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    alert = db.query(Alert).options(joinedload(Alert.vehicle)).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.is_read = True
    db.commit()
    db.refresh(alert)
    return alert


@router.post("/mark-all-read")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    db.query(Alert).filter(Alert.is_read == False).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@router.post("/scan")
def run_alert_scan_job(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([UserRole.FLEET_MANAGER.value, UserRole.ADMINISTRATOR.value])),
) -> Any:
    """Runs the local scheduled maintenance & license expiry alert scanner (managed by Fleet Manager)."""
    return MaintenanceService.scan_and_generate_alerts(db)
