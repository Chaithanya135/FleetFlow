from typing import Dict, List, Optional
from pydantic import BaseModel
from app.models.vehicle import VehicleStatus, VehicleType


class StatusCount(BaseModel):
    status: str
    count: int
    percentage: float


class TypeCount(BaseModel):
    vehicle_type: str
    count: int


class FleetDashboardMetrics(BaseModel):
    total_vehicles: int
    active_in_transit: int
    available_idle: int
    in_maintenance: int
    out_of_service: int
    utilization_rate_pct: float
    avg_fleet_fuel_pct: float
    total_fleet_capacity_kg: float
    total_odometer_km: float
    active_drivers_count: int
    status_breakdown: List[StatusCount]
    type_breakdown: List[TypeCount]
