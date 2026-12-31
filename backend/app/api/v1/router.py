from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, vehicles, analytics

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & RBAC"])
api_router.include_router(users.router, prefix="/users", tags=["Users & Drivers"])
api_router.include_router(vehicles.router, prefix="/vehicles", tags=["Fleet & Vehicles"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Fleet Monitoring & Analytics"])
