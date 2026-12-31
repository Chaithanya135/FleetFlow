from typing import Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.route import CityCoordinate, RouteCalculateRequest, RouteCompareResponse, RouteOptionOut
from app.services.route_service import RouteService

router = APIRouter()


@router.get("/cities", response_model=List[CityCoordinate])
def get_supported_cities(
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return RouteService.list_cities()


@router.post("/compare", response_model=RouteCompareResponse)
def compare_routes(
    req: RouteCalculateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    v_type = None
    f_type = None
    if req.vehicle_id:
        vehicle = db.query(Vehicle).filter(Vehicle.id == req.vehicle_id).first()
        if vehicle:
            v_type = vehicle.vehicle_type
            f_type = vehicle.fuel_type

    return RouteService.compare_routes(
        origin=req.origin,
        destination=req.destination,
        preference=req.preference,
        vehicle_type=v_type,
        fuel_type=f_type,
        simulated_traffic=req.simulated_traffic,
    )


@router.post("/calculate", response_model=RouteOptionOut)
def calculate_single_route(
    req: RouteCalculateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    comparison = compare_routes(req=req, db=db, current_user=current_user)
    return comparison.routes[0]
