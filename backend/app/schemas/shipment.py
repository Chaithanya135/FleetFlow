from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import DriverOut


class VehicleSummary(BaseModel):
    id: int
    vehicle_id: str
    registration_number: str
    vehicle_type: str
    current_status: str

    model_config = ConfigDict(from_attributes=True)


class ShipmentEventOut(BaseModel):
    id: int
    shipment_id: int
    previous_status: Optional[str] = None
    new_status: str
    timestamp: datetime
    updated_by_id: Optional[int] = None
    updated_by_name: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ShipmentBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    customer_name: str = Field(..., min_length=2, max_length=150)
    customer_contact: str = Field(..., min_length=3, max_length=100)
    pickup_location: str = Field(..., min_length=2, max_length=150)
    delivery_location: str = Field(..., min_length=2, max_length=150)
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None
    package_type: str = Field("General Cargo")
    weight_kg: float = Field(..., gt=0)
    priority: str = Field("Medium")
    expected_delivery_at: Optional[datetime] = None


class ShipmentCreate(ShipmentBase):
    tracking_number: Optional[str] = None
    assigned_vehicle_id: Optional[int] = None
    assigned_driver_id: Optional[int] = None
    trip_id: Optional[int] = None


class ShipmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    pickup_location: Optional[str] = None
    delivery_location: Optional[str] = None
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None
    package_type: Optional[str] = None
    weight_kg: Optional[float] = Field(None, gt=0)
    priority: Optional[str] = None
    expected_delivery_at: Optional[datetime] = None
    estimated_delivery_at: Optional[datetime] = None


class ShipmentAssignRequest(BaseModel):
    assigned_vehicle_id: Optional[int] = None
    assigned_driver_id: Optional[int] = None
    trip_id: Optional[int] = None
    notes: Optional[str] = None


class ShipmentStatusUpdate(BaseModel):
    status: str
    location: Optional[str] = None
    notes: Optional[str] = None


class ShipmentOut(ShipmentBase):
    id: int
    tracking_number: str
    assigned_vehicle_id: Optional[int] = None
    assigned_driver_id: Optional[int] = None
    trip_id: Optional[int] = None
    status: str
    estimated_delivery_at: Optional[datetime] = None
    actual_delivery_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    vehicle: Optional[VehicleSummary] = None
    driver: Optional[DriverOut] = None

    model_config = ConfigDict(from_attributes=True)


class ShipmentDetailOut(ShipmentOut):
    events: List[ShipmentEventOut] = []
