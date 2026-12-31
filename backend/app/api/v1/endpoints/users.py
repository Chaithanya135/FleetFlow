from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api import deps
from app.core.database import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserOut

router = APIRouter()


@router.get("/", response_model=List[UserOut])
def read_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([UserRole.ADMINISTRATOR, UserRole.FLEET_MANAGER]))
) -> Any:
    """
    Retrieve all users. Restricted to Administrator and Fleet Manager.
    """
    users = db.query(User).offset(skip).limit(limit).all()
    return users


@router.get("/drivers", response_model=List[UserOut])
def read_drivers(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve active drivers available for vehicle assignment.
    """
    drivers = db.query(User).filter(
        User.role == UserRole.DRIVER,
        User.is_active == True
    ).all()
    return drivers
