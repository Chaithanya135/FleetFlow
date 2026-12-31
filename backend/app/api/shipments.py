from typing import Any, List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import get_db
from app.models.user import User, UserRole
from app.schemas.shipment import (
    ShipmentAssignRequest,
    ShipmentCreate,
    ShipmentDetailOut,
    ShipmentEventOut,
    ShipmentOut,
    ShipmentStatusUpdate,
    ShipmentUpdate,
)
from app.services.shipment_service import ShipmentService

router = APIRouter()

MANAGER_ROLES = [
    UserRole.ADMINISTRATOR.value,
    UserRole.FLEET_MANAGER.value,
    UserRole.DISPATCHER.value,
]


@router.get("/", response_model=List[ShipmentOut])
def list_shipments(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
) -> Any:
    return ShipmentService.get_shipments(
        db=db,
        current_user=current_user,
        search=search,
        status_filter=status_filter,
        priority_filter=priority_filter,
        skip=skip,
        limit=limit,
    )


@router.post("/", response_model=ShipmentDetailOut, status_code=status.HTTP_201_CREATED)
def create_shipment(
    shipment_in: ShipmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return ShipmentService.create_shipment(db, shipment_in, current_user)


@router.get("/{shipment_id}", response_model=ShipmentDetailOut)
def get_shipment(
    shipment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return ShipmentService.get_shipment_by_id(db, shipment_id, current_user)


@router.put("/{shipment_id}", response_model=ShipmentDetailOut)
def update_shipment(
    shipment_id: int,
    shipment_in: ShipmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return ShipmentService.update_shipment(db, shipment_id, shipment_in, current_user)


@router.post("/{shipment_id}/assign", response_model=ShipmentDetailOut)
def assign_shipment(
    shipment_id: int,
    assign_in: ShipmentAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return ShipmentService.assign_shipment(db, shipment_id, assign_in, current_user)


@router.patch("/{shipment_id}/status", response_model=ShipmentDetailOut)
def update_shipment_status(
    shipment_id: int,
    status_in: ShipmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return ShipmentService.update_status(db, shipment_id, status_in, current_user)


@router.post("/{shipment_id}/cancel", response_model=ShipmentDetailOut)
def cancel_shipment(
    shipment_id: int,
    notes: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_roles(MANAGER_ROLES)),
) -> Any:
    return ShipmentService.cancel_shipment(db, shipment_id, notes, current_user)


@router.get("/{shipment_id}/history", response_model=List[ShipmentEventOut])
def get_shipment_history(
    shipment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    return ShipmentService.get_shipment_history(db, shipment_id, current_user)
