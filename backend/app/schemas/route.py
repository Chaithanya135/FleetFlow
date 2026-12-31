from typing import List, Optional
from pydantic import BaseModel, Field


class CityCoordinate(BaseModel):
    name: str
    state: str
    lat: float
    lng: float


class RouteCalculateRequest(BaseModel):
    origin: str
    destination: str
    vehicle_id: Optional[int] = None
    preference: str = Field("Fastest Route", description="Shortest Route, Fastest Route, Fuel Efficient Route, Traffic Avoidance")
    simulated_traffic: Optional[str] = Field(None, description="Optional override: Low, Moderate, High")


class RouteWaypoint(BaseModel):
    lat: float
    lng: float


class RouteOptionOut(BaseModel):
    route_type: str
    origin: str
    destination: str
    origin_coords: RouteWaypoint
    destination_coords: RouteWaypoint
    distance_km: float
    estimated_duration_min: float
    estimated_fuel_liters: float
    estimated_fuel_cost_inr: float
    average_speed_kmh: float
    traffic_condition: str
    is_simulated_traffic: bool = True
    traffic_delay_min: float
    optimization_score: float
    eta_iso: str
    explanation: str
    waypoints: List[RouteWaypoint]
    recommended: bool = False


class RouteCompareResponse(BaseModel):
    origin: str
    destination: str
    selected_preference: str
    vehicle_type: Optional[str] = None
    fuel_type: Optional[str] = None
    simulated_traffic_note: str = "Simulated traffic model (Low / Moderate / High) used for local demonstration."
    routes: List[RouteOptionOut]
