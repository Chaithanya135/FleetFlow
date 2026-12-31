from app.database.session import Base
from app.models.user import User, UserRole
from app.models.vehicle import Vehicle, VehicleType, FuelType, VehicleStatus
from app.models.trip import Trip, TripStatus, RouteType, TrafficLevel
from app.models.shipment import Shipment, ShipmentEvent, ShipmentStatus, ShipmentPriority
from app.models.tracking import TrackingLog
from app.models.maintenance import (
    MaintenanceRecord,
    MaintenanceCategory,
    MaintenanceStatus,
    MaintenancePriority,
    Alert,
)
from app.models.driver_m3 import DriverProfile, DriverAttendance, DriverAvailability, AttendanceStatus
from app.models.fuel import FuelRecord

__all__ = [
    "Base",
    "User",
    "UserRole",
    "Vehicle",
    "VehicleType",
    "FuelType",
    "VehicleStatus",
    "Trip",
    "TripStatus",
    "RouteType",
    "TrafficLevel",
    "Shipment",
    "ShipmentEvent",
    "ShipmentStatus",
    "ShipmentPriority",
    "TrackingLog",
    "MaintenanceRecord",
    "MaintenanceCategory",
    "MaintenanceStatus",
    "MaintenancePriority",
    "Alert",
    "DriverProfile",
    "DriverAttendance",
    "DriverAvailability",
    "AttendanceStatus",
    "FuelRecord",
]
