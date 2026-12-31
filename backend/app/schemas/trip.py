from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import DriverOut
from app.schemas.shipment import VehicleSummary


class TripShipmentSummary(BaseModel):
    id: int
    tracking_number: str
    title: str
    status: str
    priority: str
    pickup_location: str
    delivery_location: str

    model_config = ConfigDict(from_attributes=True)


class TripBase(BaseModel):
    origin: str = Field(..., min_length=2, max_length=150)
    destination: str = Field(..., min_length=2, max_length=150)
    origin_lat: Optional[float] = None
    origin_lng: Optional[float] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None
    planned_departure: datetime
    distance_km: float = Field(0.0, ge=0)
    estimated_duration_min: float = Field(0.0, ge=0)
    route_type: str = Field("Fastest Route")
    traffic_level: str = Field("Moderate")
    route_waypoints_json: Optional[str] = None
    notes: Optional[str] = None


class TripCreate(TripBase):
    trip_number: Optional[str] = None
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    shipment_ids: List[int] = []


class TripUpdate(BaseModel):
    origin: Optional[str] = None
    destination: Optional[str] = None
    planned_departure: Optional[datetime] = None
    distance_km: Optional[float] = Field(None, ge=0)
    estimated_duration_min: Optional[float] = Field(None, ge=0)
    route_type: Optional[str] = None
    traffic_level: Optional[str] = None
    route_waypoints_json: Optional[str] = None
    notes: Optional[str] = None


class TripAssignRequest(BaseModel):
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    shipment_ids: Optional[List[int]] = None


class TripStatusUpdate(BaseModel):
    trip_status: str
    notes: Optional[str] = None


class TripOut(TripBase):
    id: int
    trip_number: str
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    actual_departure: Optional[datetime] = None
    estimated_arrival: Optional[datetime] = None
    actual_arrival: Optional[datetime] = None
    trip_status: str
    created_at: datetime
    updated_at: datetime
    vehicle: Optional[VehicleSummary] = None
    driver: Optional[DriverOut] = None
    shipments: List[TripShipmentSummary] = []

    model_config = ConfigDict(from_attributes=True)
