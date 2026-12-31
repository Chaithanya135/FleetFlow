from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database.session import Base


class TrackingLog(Base):
    __tablename__ = "tracking_logs"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="SET NULL"), nullable=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    speed_kmh = Column(Float, default=0.0, nullable=False)
    route_progress_pct = Column(Float, default=0.0, nullable=False)
    eta_minutes = Column(Float, nullable=True)
    traffic_level = Column(String(30), default="Moderate", nullable=False)
    tracking_status = Column(String(50), default="Simulated Active", nullable=False)
    is_simulated = Column(Boolean, default=True, nullable=False)
    recorded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    vehicle = relationship("Vehicle", back_populates="tracking_logs")
    trip = relationship("Trip", back_populates="tracking_logs")

    def __repr__(self):
        return f"<TrackingLog vehicle={self.vehicle_id} ({self.latitude:.4f}, {self.longitude:.4f})>"
