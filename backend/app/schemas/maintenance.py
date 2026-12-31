from typing import Optional
from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict


class MaintenanceVehicleInfo(BaseModel):
    id: int
    vehicle_id: str
    registration_number: str
    vehicle_type: str
    current_status: str

    model_config = ConfigDict(from_attributes=True)


class MaintenanceBase(BaseModel):
    vehicle_id: int
    category: str = Field("General Inspection")
    description: Optional[str] = None
    service_provider: str = Field("FleetFlow Service Center")
    scheduled_date: date
    service_date: Optional[date] = None
    estimated_cost: float = Field(0.0, ge=0)
    odometer_reading: float = Field(0.0, ge=0)
    priority: str = Field("Medium")
    notes: Optional[str] = None


class MaintenanceCreate(MaintenanceBase):
    maintenance_code: Optional[str] = None
    status: str = Field("Scheduled")


class MaintenanceUpdate(BaseModel):
    category: Optional[str] = None
    description: Optional[str] = None
    service_provider: Optional[str] = None
    scheduled_date: Optional[date] = None
    service_date: Optional[date] = None
    completed_date: Optional[date] = None
    estimated_cost: Optional[float] = Field(None, ge=0)
    actual_cost: Optional[float] = Field(None, ge=0)
    odometer_reading: Optional[float] = Field(None, ge=0)
    priority: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class MaintenanceCompleteRequest(BaseModel):
    actual_cost: Optional[float] = Field(None, ge=0)
    completed_date: Optional[date] = None
    odometer_reading: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = None


class MaintenanceOut(MaintenanceBase):
    id: int
    maintenance_code: str
    completed_date: Optional[date] = None
    actual_cost: Optional[float] = None
    status: str
    created_at: datetime
    updated_at: datetime
    vehicle: Optional[MaintenanceVehicleInfo] = None

    model_config = ConfigDict(from_attributes=True)


class AlertOut(BaseModel):
    id: int
    alert_type: str
    vehicle_id: Optional[int] = None
    maintenance_id: Optional[int] = None
    driver_id: Optional[int] = None
    severity: str
    message: str
    is_read: bool
    created_at: datetime
    vehicle: Optional[MaintenanceVehicleInfo] = None

    model_config = ConfigDict(from_attributes=True)
