import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from app.database.session import Base


class UserRole(str, enum.Enum):
    ADMINISTRATOR = "Administrator"
    FLEET_MANAGER = "Fleet Manager"
    DRIVER = "Driver"
    DISPATCHER = "Dispatcher"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default=UserRole.FLEET_MANAGER.value, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationship to assigned vehicles
    vehicles = relationship("Vehicle", back_populates="driver")

    def __repr__(self):
        return f"<User id={self.id} email={self.email} role={self.role}>"
