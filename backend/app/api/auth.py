from typing import Any
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserOut
from app.schemas.token import Token, LoginRequest
from app.services.auth_service import AuthService

router = APIRouter()


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreate,
    db: Session = Depends(get_db)
) -> Any:
    """
    Registers a new user account with role-based access assignment.
    """
    user = AuthService.register_user(db, user_in)
    return user


@router.post("/login", response_model=Token)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
) -> Any:
    """
    Authenticates user credentials and issues a signed JWT access token.
    Accepts email or username.
    """
    identifier = login_data.email or login_data.username or ""
    user = AuthService.authenticate_user(db, identifier, login_data.password)
    return AuthService.create_user_token(user)


@router.get("/me", response_model=UserOut)
def get_current_user_profile(
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Retrieves currently authenticated user's profile and active role permissions.
    """
    return current_user
