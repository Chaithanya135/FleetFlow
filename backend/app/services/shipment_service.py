import random
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.shipment import Shipment, ShipmentEvent, ShipmentStatus
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.user import User, UserRole
from app.models.trip import Trip
from app.schemas.shipment import (
    ShipmentCreate,
    ShipmentUpdate,
    ShipmentAssignRequest,
    ShipmentStatusUpdate,
)
from app.services.route_service import RouteService


ALLOWED_SHIPMENT_TRANSITIONS = {
    ShipmentStatus.CREATED.value: [ShipmentStatus.ASSIGNED.value, ShipmentStatus.CANCELLED.value],
    ShipmentStatus.ASSIGNED.value: [
        ShipmentStatus.IN_TRANSIT.value,
        ShipmentStatus.DELAYED.value,
        ShipmentStatus.CANCELLED.value,
    ],
    ShipmentStatus.IN_TRANSIT.value: [
        ShipmentStatus.DELAYED.value,
        ShipmentStatus.DELIVERED.value,
    ],
    ShipmentStatus.DELAYED.value: [
        ShipmentStatus.IN_TRANSIT.value,
        ShipmentStatus.DELIVERED.value,
        ShipmentStatus.CANCELLED.value,
    ],
    ShipmentStatus.DELIVERED.value: [],
    ShipmentStatus.CANCELLED.value: [],
}


class ShipmentService:
    @staticmethod
    def _generate_tracking_number(db: Session) -> str:
        for _ in range(10):
            candidate = f"FF-SHP-{random.randint(10000, 99999)}"
            if not db.query(Shipment).filter(Shipment.tracking_number == candidate).first():
                return candidate
        return f"FF-SHP-{int(datetime.now(timezone.utc).timestamp())}"

    @staticmethod
    def _record_event(
        db: Session,
        shipment_id: int,
        previous_status: Optional[str],
        new_status: str,
        user: Optional[User] = None,
        location: Optional[str] = None,
        notes: Optional[str] = None,
    ) -> ShipmentEvent:
        event = ShipmentEvent(
            shipment_id=shipment_id,
            previous_status=previous_status,
            new_status=new_status,
            updated_by_id=user.id if user else None,
            updated_by_name=user.full_name if user else "System",
            location=location,
            notes=notes,
        )
        db.add(event)
        return event

    @classmethod
    def get_shipments(
        cls,
        db: Session,
        current_user: User,
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
        priority_filter: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Shipment]:
        query = db.query(Shipment).options(
            joinedload(Shipment.vehicle),
            joinedload(Shipment.driver),
        )

        # Drivers only see shipments assigned to them
        if current_user.role == UserRole.DRIVER.value:
            query = query.filter(Shipment.assigned_driver_id == current_user.id)

        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                (Shipment.tracking_number.ilike(term))
                | (Shipment.title.ilike(term))
                | (Shipment.customer_name.ilike(term))
                | (Shipment.pickup_location.ilike(term))
                | (Shipment.delivery_location.ilike(term))
            )

        if status_filter and status_filter != "All":
            query = query.filter(Shipment.status == status_filter)

        if priority_filter and priority_filter != "All":
            query = query.filter(Shipment.priority == priority_filter)

        return query.order_by(Shipment.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_shipment_by_id(db: Session, shipment_id: int, current_user: User) -> Shipment:
        shipment = (
            db.query(Shipment)
            .options(
                joinedload(Shipment.vehicle),
                joinedload(Shipment.driver),
                joinedload(Shipment.events),
            )
            .filter(Shipment.id == shipment_id)
            .first()
        )
        if not shipment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Shipment ID {shipment_id} not found.",
            )
        if current_user.role == UserRole.DRIVER.value and shipment.assigned_driver_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Drivers can only inspect shipments assigned to them.",
            )
        return shipment

    @classmethod
    def create_shipment(cls, db: Session, data: ShipmentCreate, current_user: User) -> Shipment:
        tracking_num = data.tracking_number or cls._generate_tracking_number(db)
        if db.query(Shipment).filter(Shipment.tracking_number == tracking_num).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Tracking number '{tracking_num}' already exists.",
            )

        p_lat, p_lng = (
            (data.pickup_lat, data.pickup_lng)
            if data.pickup_lat is not None and data.pickup_lng is not None
            else RouteService.resolve_coordinates(data.pickup_location)
        )
        d_lat, d_lng = (
            (data.delivery_lat, data.delivery_lng)
            if data.delivery_lat is not None and data.delivery_lng is not None
            else RouteService.resolve_coordinates(data.delivery_location, fallback_offset=0.5)
        )

        # Validate vehicle if provided
        if data.assigned_vehicle_id:
            vehicle = db.query(Vehicle).filter(Vehicle.id == data.assigned_vehicle_id).first()
            if not vehicle:
                raise HTTPException(status_code=404, detail="Assigned vehicle not found.")
            if vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                raise HTTPException(
                    status_code=400,
                    detail=f"Vehicle {vehicle.vehicle_id} is Under Maintenance and cannot be assigned.",
                )

        if data.assigned_driver_id:
            driver = db.query(User).filter(User.id == data.assigned_driver_id).first()
            if not driver or driver.role != UserRole.DRIVER.value:
                raise HTTPException(status_code=400, detail="Assigned user must be an active Driver.")

        # Estimate delivery time using route calculator
        route_info = RouteService.compare_routes(data.pickup_location, data.delivery_location).routes[0]
        now = datetime.now(timezone.utc)
        estimated_dt = now + timedelta(minutes=route_info.estimated_duration_min)
        expected_dt = data.expected_delivery_at or estimated_dt

        initial_status = (
            ShipmentStatus.ASSIGNED.value
            if (data.assigned_vehicle_id or data.assigned_driver_id or data.trip_id)
            else ShipmentStatus.CREATED.value
        )

        shipment = Shipment(
            tracking_number=tracking_num,
            title=data.title,
            description=data.description,
            customer_name=data.customer_name,
            customer_contact=data.customer_contact,
            pickup_location=data.pickup_location,
            delivery_location=data.delivery_location,
            pickup_lat=p_lat,
            pickup_lng=p_lng,
            delivery_lat=d_lat,
            delivery_lng=d_lng,
            package_type=data.package_type,
            weight_kg=data.weight_kg,
            priority=data.priority,
            assigned_vehicle_id=data.assigned_vehicle_id,
            assigned_driver_id=data.assigned_driver_id,
            trip_id=data.trip_id,
            status=initial_status,
            expected_delivery_at=expected_dt,
            estimated_delivery_at=estimated_dt,
        )
        db.add(shipment)
        db.commit()
        db.refresh(shipment)

        cls._record_event(
            db,
            shipment.id,
            None,
            ShipmentStatus.CREATED.value,
            user=current_user,
            location=shipment.pickup_location,
            notes="Shipment created in FleetFlow.",
        )
        if initial_status == ShipmentStatus.ASSIGNED.value:
            cls._record_event(
                db,
                shipment.id,
                ShipmentStatus.CREATED.value,
                ShipmentStatus.ASSIGNED.value,
                user=current_user,
                location=shipment.pickup_location,
                notes="Vehicle/driver assigned upon creation.",
            )
        db.commit()
        return cls.get_shipment_by_id(db, shipment.id, current_user)

    @classmethod
    def update_shipment(
        cls, db: Session, shipment_id: int, data: ShipmentUpdate, current_user: User
    ) -> Shipment:
        shipment = cls.get_shipment_by_id(db, shipment_id, current_user)
        if shipment.status in [ShipmentStatus.DELIVERED.value, ShipmentStatus.CANCELLED.value]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot edit a shipment that is already {shipment.status}.",
            )

        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(shipment, field, value)

        if "pickup_location" in update_data and "pickup_lat" not in update_data:
            shipment.pickup_lat, shipment.pickup_lng = RouteService.resolve_coordinates(shipment.pickup_location)
        if "delivery_location" in update_data and "delivery_lat" not in update_data:
            shipment.delivery_lat, shipment.delivery_lng = RouteService.resolve_coordinates(shipment.delivery_location, 0.5)

        db.commit()
        db.refresh(shipment)
        return cls.get_shipment_by_id(db, shipment.id, current_user)

    @classmethod
    def assign_shipment(
        cls, db: Session, shipment_id: int, req: ShipmentAssignRequest, current_user: User
    ) -> Shipment:
        shipment = cls.get_shipment_by_id(db, shipment_id, current_user)
        if shipment.status in [ShipmentStatus.DELIVERED.value, ShipmentStatus.CANCELLED.value]:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot assign resources to a {shipment.status} shipment.",
            )

        if req.assigned_vehicle_id is not None:
            vehicle = db.query(Vehicle).filter(Vehicle.id == req.assigned_vehicle_id).first()
            if not vehicle:
                raise HTTPException(status_code=404, detail="Vehicle not found.")
            if vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                raise HTTPException(
                    status_code=400,
                    detail=f"Vehicle {vehicle.vehicle_id} is Under Maintenance and cannot be assigned.",
                )
            shipment.assigned_vehicle_id = req.assigned_vehicle_id

        if req.assigned_driver_id is not None:
            driver = db.query(User).filter(User.id == req.assigned_driver_id).first()
            if not driver or driver.role != UserRole.DRIVER.value:
                raise HTTPException(status_code=400, detail="Assigned user must be a Driver.")
            shipment.assigned_driver_id = req.assigned_driver_id

        if req.trip_id is not None:
            trip = db.query(Trip).filter(Trip.id == req.trip_id).first()
            if not trip:
                raise HTTPException(status_code=404, detail="Trip not found.")
            shipment.trip_id = req.trip_id

        prev_status = shipment.status
        if prev_status == ShipmentStatus.CREATED.value and (
            shipment.assigned_vehicle_id or shipment.assigned_driver_id or shipment.trip_id
        ):
            shipment.status = ShipmentStatus.ASSIGNED.value
            cls._record_event(
                db,
                shipment.id,
                prev_status,
                ShipmentStatus.ASSIGNED.value,
                user=current_user,
                location=shipment.pickup_location,
                notes=req.notes or "Vehicle/driver assigned to shipment.",
            )
        else:
            cls._record_event(
                db,
                shipment.id,
                prev_status,
                prev_status,
                user=current_user,
                location=shipment.pickup_location,
                notes=req.notes or "Assignment details updated.",
            )

        db.commit()
        return cls.get_shipment_by_id(db, shipment.id, current_user)

    @classmethod
    def update_status(
        cls, db: Session, shipment_id: int, req: ShipmentStatusUpdate, current_user: User
    ) -> Shipment:
        shipment = cls.get_shipment_by_id(db, shipment_id, current_user)
        current_status = shipment.status
        new_status = req.status

        if current_user.role == UserRole.DRIVER.value:
            if new_status not in [
                ShipmentStatus.IN_TRANSIT.value,
                ShipmentStatus.DELAYED.value,
                ShipmentStatus.DELIVERED.value,
            ]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Drivers cannot change shipment status to '{new_status}'.",
                )

        if current_status == new_status:
            raise HTTPException(
                status_code=400,
                detail=f"Shipment is already in '{current_status}' status.",
            )

        allowed = ALLOWED_SHIPMENT_TRANSITIONS.get(current_status, [])
        if new_status not in allowed:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status transition from '{current_status}' to '{new_status}'. Allowed: {allowed}",
            )

        if new_status == ShipmentStatus.ASSIGNED.value and not (
            shipment.assigned_vehicle_id or shipment.assigned_driver_id
        ):
            raise HTTPException(
                status_code=400,
                detail="Cannot transition to Assigned without a vehicle or driver.",
            )

        shipment.status = new_status
        if new_status == ShipmentStatus.DELIVERED.value:
            shipment.actual_delivery_at = datetime.now(timezone.utc)

        cls._record_event(
            db,
            shipment.id,
            current_status,
            new_status,
            user=current_user,
            location=req.location or (shipment.delivery_location if new_status == ShipmentStatus.DELIVERED.value else shipment.pickup_location),
            notes=req.notes or f"Status updated to {new_status}.",
        )
        db.commit()
        return cls.get_shipment_by_id(db, shipment.id, current_user)

    @classmethod
    def cancel_shipment(cls, db: Session, shipment_id: int, notes: Optional[str], current_user: User) -> Shipment:
        return cls.update_status(
            db,
            shipment_id,
            ShipmentStatusUpdate(
                status=ShipmentStatus.CANCELLED.value,
                notes=notes or "Shipment cancelled.",
            ),
            current_user,
        )

    @staticmethod
    def get_shipment_history(db: Session, shipment_id: int, current_user: User) -> List[ShipmentEvent]:
        shipment = ShipmentService.get_shipment_by_id(db, shipment_id, current_user)
        return shipment.events
