from typing import Optional, List
from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.maintenance import MaintenanceVehicleInfo


class FuelRecordCreate(BaseModel):
    vehicle_id: int
    fuel_type: str = Field("Diesel")
    quantity_liters: float = Field(..., gt=0)
    fuel_cost: float = Field(..., gt=0)
    fuel_date: date
    odometer_reading: float = Field(0.0, ge=0)
    fuel_station: str = Field("IndianOil Highway Hub")
    notes: Optional[str] = None
    record_code: Optional[str] = None


class FuelRecordOut(BaseModel):
    id: int
    record_code: str
    vehicle_id: int
    fuel_type: str
    quantity_liters: float
    fuel_cost: float
    fuel_date: date
    odometer_reading: float
    fuel_station: str
    notes: Optional[str] = None
    created_at: datetime
    vehicle: Optional[MaintenanceVehicleInfo] = None

    model_config = ConfigDict(from_attributes=True)


class VehicleFuelSummary(BaseModel):
    vehicle_id: int
    vehicle_code: str
    total_liters: float
    total_cost: float
    records_count: int
    distance_tracked_km: float
    avg_km_per_liter: Optional[float] = None
    cost_per_km: Optional[float] = None


class MonthlyFuelTrend(BaseModel):
    month: str
    total_liters: float
    total_cost: float


class FuelAnalyticsOut(BaseModel):
    total_records: int
    total_quantity_liters: float
    total_expenditure_inr: float
    avg_cost_per_liter: float
    avg_consumption_km_per_liter: Optional[float] = None
    avg_cost_per_km: Optional[float] = None
    vehicle_breakdown: List[VehicleFuelSummary]
    monthly_trend: List[MonthlyFuelTrend]
    calculation_note: str
