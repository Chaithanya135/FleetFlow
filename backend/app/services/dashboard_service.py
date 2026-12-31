from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.user import User, UserRole
from app.schemas.dashboard import DashboardStats, VehicleStatusResponse, StatusCountItem, ActivityItem


class DashboardService:
    @staticmethod
    def get_stats(db: Session) -> DashboardStats:
        total_vehicles = db.query(Vehicle).count()
        
        # Count by statuses matching specification: Active, Available, In Transit, Under Maintenance
        active_count = db.query(Vehicle).filter(
            (Vehicle.current_status == VehicleStatus.ACTIVE.value) | (Vehicle.current_status == VehicleStatus.IN_TRANSIT.value)
        ).count()

        available_count = db.query(Vehicle).filter(
            Vehicle.current_status == VehicleStatus.AVAILABLE.value
        ).count()

        maintenance_count = db.query(Vehicle).filter(
            Vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value
        ).count()

        total_drivers = db.query(User).filter(
            User.role == UserRole.DRIVER.value,
            User.is_active == True
        ).count()

        # Utilization calculation
        utilization = round((active_count / total_vehicles * 100), 1) if total_vehicles > 0 else 0.0

        return DashboardStats(
            total_vehicles=total_vehicles,
            active_vehicles=active_count,
            available_vehicles=available_count,
            vehicles_under_maintenance=maintenance_count,
            total_drivers=total_drivers,
            fleet_utilization_pct=utilization
        )

    @staticmethod
    def get_vehicle_status(db: Session) -> VehicleStatusResponse:
        total = db.query(Vehicle).count()
        statuses = [
            VehicleStatus.ACTIVE.value,
            VehicleStatus.AVAILABLE.value,
            VehicleStatus.IN_TRANSIT.value,
            VehicleStatus.UNDER_MAINTENANCE.value,
        ]

        breakdown = []
        for s in statuses:
            cnt = db.query(Vehicle).filter(Vehicle.current_status == s).count()
            pct = round((cnt / total * 100), 1) if total > 0 else 0.0
            breakdown.append(StatusCountItem(status=s, count=cnt, percentage=pct))

        return VehicleStatusResponse(total=total, breakdown=breakdown)

    @staticmethod
    def get_recent_activity(db: Session) -> list[ActivityItem]:
        recent_vehicles = db.query(Vehicle).order_by(Vehicle.updated_at.desc()).limit(5).all()
        activities = []
        for i, v in enumerate(recent_vehicles, start=1):
            if v.current_status == VehicleStatus.IN_TRANSIT.value or v.current_status == VehicleStatus.ACTIVE.value:
                act_type = "dispatch"
                title = f"Vehicle {v.vehicle_id} Dispatched"
                driver_name = v.driver.full_name if v.driver else "Assigned Operator"
                desc = f"Departed {v.location} under driver {driver_name} for freight transit."
            elif v.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                act_type = "maintenance"
                title = f"Maintenance Inspection: {v.vehicle_id}"
                desc = f"Scheduled workshop diagnostic check and service at {v.location} depot."
            else:
                act_type = "available"
                title = f"Vehicle {v.vehicle_id} Ready"
                desc = f"Asset cleared pre-trip inspection at {v.location}. Status: Available."

            activities.append(
                ActivityItem(
                    id=i,
                    title=title,
                    description=desc,
                    timestamp="Just now" if i == 1 else f"{i * 18} mins ago",
                    activity_type=act_type
                )
            )
        return activities
