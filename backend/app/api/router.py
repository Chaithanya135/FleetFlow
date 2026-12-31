from fastapi import APIRouter
from app.api import (
    auth,
    vehicles,
    dashboard,
    users,
    shipments,
    trips,
    routes,
    tracking,
    maintenance,
    alerts,
    drivers_m3,
    fuel,
    analytics_m3,
)

api_router = APIRouter()

# Milestone 1 Routers
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & RBAC"])
api_router.include_router(vehicles.router, prefix="/vehicles", tags=["Vehicles Management"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Fleet Dashboard & Monitoring"])
api_router.include_router(users.router, prefix="/users", tags=["Users & Drivers"])

# Milestone 2 Routers
api_router.include_router(shipments.router, prefix="/shipments", tags=["Shipments Management"])
api_router.include_router(trips.router, prefix="/trips", tags=["Trip Scheduling"])
api_router.include_router(routes.router, prefix="/routes", tags=["Route Optimization"])
api_router.include_router(tracking.router, prefix="/tracking", tags=["GPS Simulation & Live Tracking"])

# Milestone 3 Routers
api_router.include_router(maintenance.router, prefix="/maintenance", tags=["Maintenance Management"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["Alerts & Notifications"])
api_router.include_router(drivers_m3.router, prefix="/drivers", tags=["Driver Profiles, Attendance & Performance"])
api_router.include_router(fuel.router, prefix="/fuel", tags=["Fuel Monitoring & Analytics"])
api_router.include_router(analytics_m3.router, prefix="/analytics", tags=["Operational Analytics & Reports"])
