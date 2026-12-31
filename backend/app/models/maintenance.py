import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Date, Text
from sqlalchemy.orm import relationship
from app.database.session import Base


class MaintenanceCategory(str, enum.Enum):
    OIL_CHANGE = "Oil Change"
    TIRE_REPLACEMENT = "Tire Replacement"
    ENGINE_SERVICE = "Engine Service"
    BRAKE_SERVICE = "Brake Service"
    GENERAL_INSPECTION = "General Inspection"


class MaintenanceStatus(str, enum.Enum):
    SCHEDULED = "Scheduled"
    DUE = "Due"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


class MaintenancePriority(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    maintenance_code = Column(String(50), unique=True, index=True, nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(80), default=MaintenanceCategory.GENERAL_INSPECTION.value, nullable=False)
    description = Column(Text, nullable=True)
    service_provider = Column(String(150), default="FleetFlow Service Center", nullable=False)
    scheduled_date = Column(Date, nullable=False)
    service_date = Column(Date, nullable=True)
    completed_date = Column(Date, nullable=True)
    estimated_cost = Column(Float, default=0.0, nullable=False)
    actual_cost = Column(Float, nullable=True)
    odometer_reading = Column(Float, default=0.0, nullable=False)
    priority = Column(String(30), default=MaintenancePriority.MEDIUM.value, nullable=False)
    status = Column(String(40), default=MaintenanceStatus.SCHEDULED.value, nullable=False, index=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    vehicle = relationship("Vehicle", foreign_keys=[vehicle_id])
    alerts = relationship("Alert", back_populates="maintenance_record")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_type = Column(String(80), nullable=False, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    maintenance_id = Column(Integer, ForeignKey("maintenance_records.id", ondelete="SET NULL"), nullable=True)
    driver_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    severity = Column(String(30), default="Medium", nullable=False, index=True)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    vehicle = relationship("Vehicle", foreign_keys=[vehicle_id])
    maintenance_record = relationship("MaintenanceRecord", back_populates="alerts")
    driver = relationship("User", foreign_keys=[driver_id])
