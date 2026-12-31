from typing import Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User, UserRole
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password, create_access_token


class AuthService:
    @staticmethod
    def authenticate_user(db: Session, email_or_username: str, password: str) -> User:
        user = (
            db.query(User)
            .filter(User.email.ilike(email_or_username))
            .first()
        )
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect email or password."
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is deactivated. Contact an administrator."
            )
        return user

    @staticmethod
    def register_user(db: Session, user_in: UserCreate) -> User:
        # Check if email is registered
        if db.query(User).filter(User.email.ilike(user_in.email)).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email address already exists."
            )

        # Validate role
        valid_roles = [r.value for r in UserRole]
        if user_in.role not in valid_roles:
            user_in.role = UserRole.FLEET_MANAGER.value

        user = User(
            full_name=user_in.full_name,
            email=user_in.email.lower().strip(),
            hashed_password=get_password_hash(user_in.password),
            role=user_in.role,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def create_user_token(user: User) -> dict:
        token = create_access_token(subject=user.id, role=user.role)
        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user.role,
            "full_name": user.full_name,
            "email": user.email,
            "user_id": user.id
        }
