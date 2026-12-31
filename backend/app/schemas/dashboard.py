from typing import List, Optional
from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_vehicles: int
    active_vehicles: int
    available_vehicles: int
    vehicles_under_maintenance: int
    total_drivers: int
    fleet_utilization_pct: float


class StatusCountItem(BaseModel):
    status: str
    count: int
    percentage: float


class VehicleStatusResponse(BaseModel):
    total: int
    breakdown: List[StatusCountItem]


class ActivityItem(BaseModel):
    id: int
    title: str
    description: str
    timestamp: str
    activity_type: str
