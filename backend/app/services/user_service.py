from typing import List
from sqlalchemy.orm import Session
from app.models.user import User, UserRole
from app.schemas.user import UserOut, DriverOut


class UserService:
    @staticmethod
    def get_users(db: Session, skip: int = 0, limit: int = 100) -> List[User]:
        return db.query(User).order_by(User.id.asc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_drivers(db: Session) -> List[User]:
        return db.query(User).filter(
            User.role == UserRole.DRIVER.value,
            User.is_active == True
        ).all()
