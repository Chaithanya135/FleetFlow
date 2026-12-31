import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from app.database.session import Base


class ShipmentStatus(str, enum.Enum):
    CREATED = "Created"
    ASSIGNED = "Assigned"
    IN_TRANSIT = "In Transit"
    DELAYED = "Delayed"
    DELIVERED = "Delivered"
    CANCELLED = "Cancelled"


class ShipmentPriority(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    URGENT = "Urgent"


class Shipment(Base):
    __tablename__ = "shipments"

    id = Column(Integer, primary_key=True, index=True)
    tracking_number = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    customer_name = Column(String(150), nullable=False)
    customer_contact = Column(String(100), nullable=False)
    pickup_location = Column(String(150), nullable=False)
    delivery_location = Column(String(150), nullable=False)
    pickup_lat = Column(Float, nullable=True)
    pickup_lng = Column(Float, nullable=True)
    delivery_lat = Column(Float, nullable=True)
    delivery_lng = Column(Float, nullable=True)
    package_type = Column(String(80), default="General Cargo", nullable=False)
    weight_kg = Column(Float, default=100.0, nullable=False)
    priority = Column(String(30), default=ShipmentPriority.MEDIUM.value, nullable=False, index=True)

    assigned_vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    assigned_driver_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="SET NULL"), nullable=True)

    status = Column(String(50), default=ShipmentStatus.CREATED.value, nullable=False, index=True)
    expected_delivery_at = Column(DateTime, nullable=True)
    estimated_delivery_at = Column(DateTime, nullable=True)
    actual_delivery_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    vehicle = relationship("Vehicle", back_populates="shipments")
    driver = relationship("User", foreign_keys=[assigned_driver_id])
    trip = relationship("Trip", back_populates="shipments")
    events = relationship(
        "ShipmentEvent",
        back_populates="shipment",
        cascade="all, delete-orphan",
        order_by="ShipmentEvent.timestamp.desc()"
    )

    def __repr__(self):
        return f"<Shipment {self.tracking_number} - {self.status}>"


class ShipmentEvent(Base):
    __tablename__ = "shipment_events"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(Integer, ForeignKey("shipments.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_by_name = Column(String(150), nullable=True)
    location = Column(String(150), nullable=True)
    notes = Column(Text, nullable=True)

    shipment = relationship("Shipment", back_populates="events")
    updated_by = relationship("User", foreign_keys=[updated_by_id])

    def __repr__(self):
        return f"<ShipmentEvent shipment={self.shipment_id} {self.previous_status}->{self.new_status}>"
