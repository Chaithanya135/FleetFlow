from datetime import datetime
from sqlalchemy import Column, DateTime, Integer
from app.core.database import Base


class TimestampMixin:
    """Provides created_at and updated_at timestamp columns."""
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )
