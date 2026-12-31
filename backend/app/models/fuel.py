from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Date, Text
from sqlalchemy.orm import relationship
from app.database.session import Base


class FuelRecord(Base):
    __tablename__ = "fuel_records"

    id = Column(Integer, primary_key=True, index=True)
    record_code = Column(String(50), unique=True, index=True, nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True)
    fuel_type = Column(String(40), default="Diesel", nullable=False)
    quantity_liters = Column(Float, nullable=False)
    fuel_cost = Column(Float, nullable=False)
    fuel_date = Column(Date, nullable=False, index=True)
    odometer_reading = Column(Float, default=0.0, nullable=False)
    fuel_station = Column(String(150), default="IndianOil Highway Hub", nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    vehicle = relationship("Vehicle", foreign_keys=[vehicle_id])
