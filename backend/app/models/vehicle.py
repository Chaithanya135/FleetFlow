import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database.session import Base


class VehicleType(str, enum.Enum):
    TRUCK = "Truck"
    VAN = "Van"
    BUS = "Bus"
    CAR = "Car"
    CONTAINER_VEHICLE = "Container Vehicle"


class FuelType(str, enum.Enum):
    PETROL = "Petrol"
    DIESEL = "Diesel"
    ELECTRIC = "Electric"
    CNG = "CNG"
    HYBRID = "Hybrid"


class VehicleStatus(str, enum.Enum):
    ACTIVE = "Active"
    AVAILABLE = "Available"
    IN_TRANSIT = "In Transit"
    UNDER_MAINTENANCE = "Under Maintenance"


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(String(50), unique=True, index=True, nullable=False)
    registration_number = Column(String(50), unique=True, index=True, nullable=False)
    vehicle_type = Column(String(50), default=VehicleType.TRUCK.value, nullable=False)
    capacity = Column(Float, nullable=False)  # in kg or tonnes
    fuel_type = Column(String(50), default=FuelType.DIESEL.value, nullable=False)
    assigned_driver_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    current_status = Column(String(50), default=VehicleStatus.AVAILABLE.value, nullable=False, index=True)
    location = Column(String(150), default="Bangalore Central Hub", nullable=False)
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    current_speed = Column(Float, default=0.0, nullable=False)
    last_tracked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    # Relationships
    driver = relationship("User", back_populates="vehicles")
    trips = relationship("Trip", back_populates="vehicle")
    shipments = relationship("Shipment", back_populates="vehicle")
    tracking_logs = relationship("TrackingLog", back_populates="vehicle", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Vehicle {self.vehicle_id} ({self.registration_number}) - {self.current_status}>"
