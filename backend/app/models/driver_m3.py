import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Date, Text
from sqlalchemy.orm import relationship
from app.database.session import Base


class DriverAvailability(str, enum.Enum):
    AVAILABLE = "Available"
    ON_TRIP = "On Trip"
    ON_LEAVE = "On Leave"
    INACTIVE = "Inactive"


class AttendanceStatus(str, enum.Enum):
    PRESENT = "Present"
    ABSENT = "Absent"
    ON_LEAVE = "On Leave"


class DriverProfile(Base):
    __tablename__ = "driver_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    driver_code = Column(String(50), unique=True, index=True, nullable=False)
    license_number = Column(String(80), unique=True, nullable=False)
    license_expiry_date = Column(Date, nullable=False)
    phone = Column(String(40), nullable=False)
    experience_years = Column(Float, default=1.0, nullable=False)
    availability_status = Column(String(40), default=DriverAvailability.AVAILABLE.value, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", foreign_keys=[user_id])


class DriverAttendance(Base):
    __tablename__ = "driver_attendance"

    id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    attendance_date = Column(Date, nullable=False, index=True)
    status = Column(String(30), default=AttendanceStatus.PRESENT.value, nullable=False)
    check_in_time = Column(String(20), nullable=True)
    check_out_time = Column(String(20), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    driver = relationship("User", foreign_keys=[driver_id])
