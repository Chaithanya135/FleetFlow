from typing import Optional
from datetime import date, datetime
from pydantic import BaseModel, Field, EmailStr, ConfigDict


class DriverProfileCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field("driver123", min_length=6)
    driver_code: Optional[str] = None
    license_number: str = Field(..., min_length=4, max_length=80)
    license_expiry_date: date
    phone: str = Field(..., min_length=6, max_length=40)
    experience_years: float = Field(1.0, ge=0)
    availability_status: str = Field("Available")
    notes: Optional[str] = None


class DriverProfileUpdate(BaseModel):
    license_number: Optional[str] = None
    license_expiry_date: Optional[date] = None
    phone: Optional[str] = None
    experience_years: Optional[float] = Field(None, ge=0)
    availability_status: Optional[str] = None
    notes: Optional[str] = None


class DriverDetailOut(BaseModel):
    user_id: int
    full_name: str
    email: str
    is_active: bool
    driver_code: str
    license_number: str
    license_expiry_date: date
    license_expiring_soon: bool = False
    license_expired: bool = False
    phone: str
    experience_years: float
    availability_status: str
    assigned_vehicles: list[str] = []
    active_trips: int = 0
    completed_trips: int = 0
    notes: Optional[str] = None


class AttendanceCreate(BaseModel):
    driver_id: int
    attendance_date: date
    status: str = Field("Present")
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceDriverInfo(BaseModel):
    id: int
    full_name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class AttendanceOut(BaseModel):
    id: int
    driver_id: int
    attendance_date: date
    status: str
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    driver: Optional[AttendanceDriverInfo] = None

    model_config = ConfigDict(from_attributes=True)


class DriverPerformanceOut(BaseModel):
    driver_id: int
    driver_name: str
    driver_code: str
    completed_trips: int
    active_trips: int
    delayed_shipments: int
    delivered_shipments: int
    total_shipments: int
    delivery_completion_rate_pct: float
    on_time_delivery_rate_pct: float
    avg_trip_duration_min: float
    attendance_present_days: int
    formula_note: str
