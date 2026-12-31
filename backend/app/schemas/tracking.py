from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field


class VehicleTrackingState(BaseModel):
    vehicle_id: int
    vehicle_code: str
    registration_number: str
    vehicle_type: str
    current_status: str
    driver_name: Optional[str] = None
    trip_id: Optional[int] = None
    trip_number: Optional[str] = None
    origin: Optional[str] = None
    destination: Optional[str] = None
    latitude: float
    longitude: float
    speed_kmh: float
    route_progress_pct: float
    eta_minutes: Optional[float] = None
    eta_iso: Optional[str] = None
    traffic_level: str = "Moderate"
    tracking_status: str = "Simulated Active"
    is_simulated: bool = True
    last_tracked_at: Optional[datetime] = None


class SimulationStepRequest(BaseModel):
    vehicle_id: Optional[int] = None
    step_progress_pct: float = Field(10.0, gt=0, le=100)
    traffic_level: Optional[str] = None


class ETACalculationRequest(BaseModel):
    total_distance_km: float = Field(..., gt=0)
    progress_pct: float = Field(0.0, ge=0, le=100)
    average_speed_kmh: float = Field(55.0, gt=5, le=120)
    traffic_level: str = Field("Moderate")
    departure_time: Optional[datetime] = None


class ETACalculationResponse(BaseModel):
    total_distance_km: float
    distance_remaining_km: float
    progress_pct: float
    base_speed_kmh: float
    traffic_level: str
    traffic_speed_multiplier: float
    effective_speed_kmh: float
    initial_eta_minutes: float
    remaining_minutes: float
    initial_eta_iso: str
    updated_eta_iso: str
    is_simulated_traffic: bool = True
    formula_explanation: str
