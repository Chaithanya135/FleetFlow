from app.schemas.user import UserBase, UserCreate, UserUpdate, UserOut
from app.schemas.token import Token, TokenPayload, LoginRequest
from app.schemas.vehicle import VehicleBase, VehicleCreate, VehicleUpdate, VehicleOut
from app.schemas.analytics import FleetDashboardMetrics, StatusCount, TypeCount

__all__ = [
    "UserBase",
    "UserCreate",
    "UserUpdate",
    "UserOut",
    "Token",
    "TokenPayload",
    "LoginRequest",
    "VehicleBase",
    "VehicleCreate",
    "VehicleUpdate",
    "VehicleOut",
    "FleetDashboardMetrics",
    "StatusCount",
    "TypeCount",
]
