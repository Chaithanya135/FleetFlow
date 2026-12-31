from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import DriverOut


class VehicleBase(BaseModel):
    vehicle_id: str = Field(..., description="Unique Vehicle Identifier", json_schema_extra={"example": "TRK-101"})
    registration_number: str = Field(..., description="Official License Plate Number", json_schema_extra={"example": "KA-01-AB-1234"})
    vehicle_type: str = Field(..., description="Type: Truck, Van, Bus, Car, Container Vehicle", json_schema_extra={"example": "Truck"})
    capacity: float = Field(..., gt=0, description="Payload capacity in kg", json_schema_extra={"example": 15000.0})
    fuel_type: str = Field(..., description="Fuel: Petrol, Diesel, Electric, CNG, Hybrid", json_schema_extra={"example": "Diesel"})
    assigned_driver_id: Optional[int] = Field(None, description="Assigned Driver User ID")
    current_status: str = Field("Available", description="Status: Active, Available, In Transit, Under Maintenance")
    location: str = Field("Bangalore Central Hub", description="Current Depot or City Location")


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    registration_number: Optional[str] = None
    vehicle_type: Optional[str] = None
    capacity: Optional[float] = None
    fuel_type: Optional[str] = None
    assigned_driver_id: Optional[int] = None
    current_status: Optional[str] = None
    location: Optional[str] = None


class VehicleOut(VehicleBase):
    id: int
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None
    current_speed: float = 0.0
    last_tracked_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    driver: Optional[DriverOut] = None

    model_config = ConfigDict(from_attributes=True)
