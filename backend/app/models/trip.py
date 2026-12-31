import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from app.database.session import Base


class TripStatus(str, enum.Enum):
    SCHEDULED = "Scheduled"
    STARTED = "Started"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


class RouteType(str, enum.Enum):
    SHORTEST = "Shortest Route"
    FASTEST = "Fastest Route"
    FUEL_EFFICIENT = "Fuel Efficient Route"
    TRAFFIC_AVOIDANCE = "Traffic Avoidance"


class TrafficLevel(str, enum.Enum):
    LOW = "Low"
    MODERATE = "Moderate"
    HIGH = "High"


class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    trip_number = Column(String(50), unique=True, index=True, nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    driver_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    origin = Column(String(150), nullable=False)
    destination = Column(String(150), nullable=False)
    origin_lat = Column(Float, nullable=True)
    origin_lng = Column(Float, nullable=True)
    destination_lat = Column(Float, nullable=True)
    destination_lng = Column(Float, nullable=True)
    planned_departure = Column(DateTime, nullable=False)
    actual_departure = Column(DateTime, nullable=True)
    estimated_arrival = Column(DateTime, nullable=True)
    actual_arrival = Column(DateTime, nullable=True)
    distance_km = Column(Float, default=0.0, nullable=False)
    estimated_duration_min = Column(Float, default=0.0, nullable=False)
    trip_status = Column(String(50), default=TripStatus.SCHEDULED.value, nullable=False, index=True)
    route_type = Column(String(50), default=RouteType.FASTEST.value, nullable=False)
    traffic_level = Column(String(30), default=TrafficLevel.MODERATE.value, nullable=False)
    route_waypoints_json = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    vehicle = relationship("Vehicle", back_populates="trips")
    driver = relationship("User", foreign_keys=[driver_id])
    shipments = relationship("Shipment", back_populates="trip")
    tracking_logs = relationship("TrackingLog", back_populates="trip")

    def __repr__(self):
        return f"<Trip {self.trip_number} ({self.origin} -> {self.destination}) - {self.trip_status}>"
