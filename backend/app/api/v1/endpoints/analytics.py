from typing import Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api import deps
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.vehicle import Vehicle, VehicleStatus, VehicleType
from app.schemas.analytics import FleetDashboardMetrics, StatusCount, TypeCount

router = APIRouter()


@router.get("/dashboard", response_model=FleetDashboardMetrics)
def get_fleet_dashboard_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Computes real-time fleet analytics and monitoring metrics for the Executive & Managerial Dashboard.
    """
    total_vehicles = db.query(Vehicle).count()
    
    in_transit_count = db.query(Vehicle).filter(Vehicle.current_status == VehicleStatus.IN_TRANSIT).count()
    available_count = db.query(Vehicle).filter(Vehicle.current_status == VehicleStatus.AVAILABLE).count()
    maintenance_count = db.query(Vehicle).filter(Vehicle.current_status == VehicleStatus.MAINTENANCE).count()
    out_of_service_count = db.query(Vehicle).filter(Vehicle.current_status == VehicleStatus.OUT_OF_SERVICE).count()

    utilization_rate = round((in_transit_count / total_vehicles * 100), 1) if total_vehicles > 0 else 0.0

    # Aggregate metrics
    avg_fuel_result = db.query(func.avg(Vehicle.fuel_level_pct)).scalar() or 0.0
    total_capacity_result = db.query(func.sum(Vehicle.capacity_kg)).scalar() or 0.0
    total_odometer_result = db.query(func.sum(Vehicle.odometer_km)).scalar() or 0.0

    # Active drivers
    active_drivers = db.query(User).filter(User.role == UserRole.DRIVER, User.is_active == True).count()

    # Status breakdown
    status_list = [
        ("Available", available_count),
        ("In Transit", in_transit_count),
        ("Maintenance", maintenance_count),
        ("Out of Service", out_of_service_count),
    ]
    status_breakdown = [
        StatusCount(
            status=name,
            count=cnt,
            percentage=round((cnt / total_vehicles * 100), 1) if total_vehicles > 0 else 0.0
        )
        for name, cnt in status_list
    ]

    # Type breakdown
    type_counts = (
        db.query(Vehicle.vehicle_type, func.count(Vehicle.id))
        .group_by(Vehicle.vehicle_type)
        .all()
    )
    type_breakdown = [
        TypeCount(vehicle_type=vtype.value if hasattr(vtype, 'value') else str(vtype), count=cnt)
        for vtype, cnt in type_counts
    ]

    return FleetDashboardMetrics(
        total_vehicles=total_vehicles,
        active_in_transit=in_transit_count,
        available_idle=available_count,
        in_maintenance=maintenance_count,
        out_of_service=out_of_service_count,
        utilization_rate_pct=utilization_rate,
        avg_fleet_fuel_pct=round(avg_fuel_result, 1),
        total_fleet_capacity_kg=round(total_capacity_result, 1),
        total_odometer_km=round(total_odometer_result, 1),
        active_drivers_count=active_drivers,
        status_breakdown=status_breakdown,
        type_breakdown=type_breakdown
    )
