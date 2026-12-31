from typing import Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserOut, DriverOut
from app.services.user_service import UserService

router = APIRouter()


@router.get("/", response_model=List[UserOut])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles([UserRole.ADMINISTRATOR.value]))
) -> Any:
    """
    List all platform users. Restricted to Administrator only.
    """
    return UserService.get_users(db)


@router.get("/drivers", response_model=List[DriverOut])
def get_active_drivers(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    List active drivers available for vehicle assignment.
    """
    return UserService.get_drivers(db)
