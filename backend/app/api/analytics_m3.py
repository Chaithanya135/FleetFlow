from datetime import date
from typing import Any, Optional
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.services.analytics_m3_service import AnalyticsM3Service

router = APIRouter()

VIEW_ROLES = [UserRole.ADMINISTRATOR.value, UserRole.FLEET_MANAGER.value, UserRole.DISPATCHER.value]


@router.get("/summary")
def get_operational_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Any:
    return AnalyticsM3Service.get_operational_summary(db, start_date, end_date)


@router.get("/reports/{report_type}")
def get_report(
    report_type: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Any:
    return AnalyticsM3Service.get_report(db, report_type, start_date, end_date)


@router.get("/reports/{report_type}/export")
def export_report_csv(
    report_type: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(VIEW_ROLES)),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Response:
    report = AnalyticsM3Service.get_report(db, report_type, start_date, end_date)
    csv_text = AnalyticsM3Service.rows_to_csv(report["rows"])
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="fleetflow_{report_type}_report.csv"'},
    )
