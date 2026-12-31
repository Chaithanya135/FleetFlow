import json
import random
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.trip import Trip, TripStatus
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.user import User, UserRole
from app.models.shipment import Shipment, ShipmentStatus
from app.schemas.trip import TripCreate, TripUpdate, TripAssignRequest, TripStatusUpdate
from app.services.route_service import RouteService
from app.services.shipment_service import ShipmentService


ACTIVE_TRIP_STATUSES = [TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]


class TripService:
    @staticmethod
    def _generate_trip_number(db: Session) -> str:
        for _ in range(10):
            candidate = f"TRP-2026-{random.randint(100, 999)}"
            if not db.query(Trip).filter(Trip.trip_number == candidate).first():
                return candidate
        return f"TRP-2026-{int(datetime.now(timezone.utc).timestamp())}"

    @staticmethod
    def _validate_vehicle_and_driver(
        db: Session,
        vehicle_id: Optional[int],
        driver_id: Optional[int],
        exclude_trip_id: Optional[int] = None,
    ) -> None:
        if vehicle_id is not None:
            vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
            if not vehicle:
                raise HTTPException(status_code=404, detail=f"Vehicle ID {vehicle_id} not found.")
            if vehicle.current_status == VehicleStatus.UNDER_MAINTENANCE.value:
                raise HTTPException(
                    status_code=400,
                    detail=f"Vehicle '{vehicle.vehicle_id}' is Under Maintenance and cannot be assigned to a trip.",
                )
            conflict_q = db.query(Trip).filter(
                Trip.vehicle_id == vehicle_id,
                Trip.trip_status.in_(ACTIVE_TRIP_STATUSES + [TripStatus.SCHEDULED.value]),
            )
            if exclude_trip_id:
                conflict_q = conflict_q.filter(Trip.id != exclude_trip_id)
            conflict_trip = conflict_q.first()
            if conflict_trip:
                raise HTTPException(
                    status_code=400,
                    detail=f"Vehicle '{vehicle.vehicle_id}' is already assigned to active/scheduled trip {conflict_trip.trip_number}.",
                )

        if driver_id is not None:
            driver = db.query(User).filter(User.id == driver_id).first()
            if not driver:
                raise HTTPException(status_code=404, detail=f"Driver ID {driver_id} not found.")
            if driver.role != UserRole.DRIVER.value or not driver.is_active:
                raise HTTPException(status_code=400, detail="Assigned user must be an active Driver.")
            conflict_q = db.query(Trip).filter(
                Trip.driver_id == driver_id,
                Trip.trip_status.in_(ACTIVE_TRIP_STATUSES + [TripStatus.SCHEDULED.value]),
            )
            if exclude_trip_id:
                conflict_q = conflict_q.filter(Trip.id != exclude_trip_id)
            conflict_trip = conflict_q.first()
            if conflict_trip:
                raise HTTPException(
                    status_code=400,
                    detail=f"Driver '{driver.full_name}' is already assigned to active/scheduled trip {conflict_trip.trip_number}.",
                )

    @staticmethod
    def get_trips(
        db: Session,
        current_user: User,
        status_filter: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Trip]:
        query = db.query(Trip).options(
            joinedload(Trip.vehicle),
            joinedload(Trip.driver),
            joinedload(Trip.shipments),
        )
        if current_user.role == UserRole.DRIVER.value:
            query = query.filter(Trip.driver_id == current_user.id)

        if status_filter and status_filter != "All":
            query = query.filter(Trip.trip_status == status_filter)

        return query.order_by(Trip.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_trip_by_id(db: Session, trip_id: int, current_user: User) -> Trip:
        trip = (
            db.query(Trip)
            .options(
                joinedload(Trip.vehicle),
                joinedload(Trip.driver),
                joinedload(Trip.shipments),
            )
            .filter(Trip.id == trip_id)
            .first()
        )
        if not trip:
            raise HTTPException(status_code=404, detail=f"Trip ID {trip_id} not found.")
        if current_user.role == UserRole.DRIVER.value and trip.driver_id != current_user.id:
            raise HTTPException(status_code=403, detail="Drivers can only view their own assigned trips.")
        return trip

    @classmethod
    def create_trip(cls, db: Session, data: TripCreate, current_user: User) -> Trip:
        trip_number = data.trip_number or cls._generate_trip_number(db)
        if db.query(Trip).filter(Trip.trip_number == trip_number).first():
            raise HTTPException(status_code=400, detail=f"Trip number '{trip_number}' already exists.")

        cls._validate_vehicle_and_driver(db, data.vehicle_id, data.driver_id)

        o_lat, o_lng = (
            (data.origin_lat, data.origin_lng)
            if data.origin_lat is not None and data.origin_lng is not None
            else RouteService.resolve_coordinates(data.origin)
        )
        d_lat, d_lng = (
            (data.destination_lat, data.destination_lng)
            if data.destination_lat is not None and data.destination_lng is not None
            else RouteService.resolve_coordinates(data.destination, 0.5)
        )

        distance_km = data.distance_km
        duration_min = data.estimated_duration_min
        waypoints_json = data.route_waypoints_json
        traffic_level = data.traffic_level

        if distance_km <= 0 or not waypoints_json:
            comparison = RouteService.compare_routes(data.origin, data.destination, preference=data.route_type)
            chosen = next((r for r in comparison.routes if r.route_type == data.route_type), comparison.routes[0])
            distance_km = distance_km or chosen.distance_km
            duration_min = duration_min or chosen.estimated_duration_min
            traffic_level = chosen.traffic_condition
            waypoints_json = json.dumps([w.model_dump() for w in chosen.waypoints])

        est_arrival = data.planned_departure + timedelta(minutes=duration_min)

        trip = Trip(
            trip_number=trip_number,
            vehicle_id=data.vehicle_id,
            driver_id=data.driver_id,
            origin=data.origin,
            destination=data.destination,
            origin_lat=o_lat,
            origin_lng=o_lng,
            destination_lat=d_lat,
            destination_lng=d_lng,
            planned_departure=data.planned_departure,
            estimated_arrival=est_arrival,
            distance_km=distance_km,
            estimated_duration_min=duration_min,
            trip_status=TripStatus.SCHEDULED.value,
            route_type=data.route_type,
            traffic_level=traffic_level,
            route_waypoints_json=waypoints_json,
            notes=data.notes,
        )
        db.add(trip)
        db.commit()
        db.refresh(trip)

        # Link shipments if provided
        if data.shipment_ids:
            cls._link_shipments(db, trip, data.shipment_ids, current_user)

        return cls.get_trip_by_id(db, trip.id, current_user)

    @staticmethod
    def _link_shipments(db: Session, trip: Trip, shipment_ids: List[int], current_user: User) -> None:
        shipments = db.query(Shipment).filter(Shipment.id.in_(shipment_ids)).all()
        for shp in shipments:
            if shp.status in [ShipmentStatus.DELIVERED.value, ShipmentStatus.CANCELLED.value]:
                continue
            shp.trip_id = trip.id
            if trip.vehicle_id:
                shp.assigned_vehicle_id = trip.vehicle_id
            if trip.driver_id:
                shp.assigned_driver_id = trip.driver_id
            if shp.status == ShipmentStatus.CREATED.value:
                shp.status = ShipmentStatus.ASSIGNED.value
                ShipmentService._record_event(
                    db,
                    shp.id,
                    ShipmentStatus.CREATED.value,
                    ShipmentStatus.ASSIGNED.value,
                    user=current_user,
                    location=shp.pickup_location,
                    notes=f"Linked to Trip {trip.trip_number}.",
                )
        db.commit()

    @classmethod
    def assign_trip(cls, db: Session, trip_id: int, req: TripAssignRequest, current_user: User) -> Trip:
        trip = cls.get_trip_by_id(db, trip_id, current_user)
        if trip.trip_status in [TripStatus.COMPLETED.value, TripStatus.CANCELLED.value]:
            raise HTTPException(status_code=400, detail=f"Cannot modify a {trip.trip_status} trip.")

        cls._validate_vehicle_and_driver(db, req.vehicle_id, req.driver_id, exclude_trip_id=trip.id)

        if req.vehicle_id is not None:
            trip.vehicle_id = req.vehicle_id
        if req.driver_id is not None:
            trip.driver_id = req.driver_id
        db.commit()

        if req.shipment_ids is not None:
            cls._link_shipments(db, trip, req.shipment_ids, current_user)

        return cls.get_trip_by_id(db, trip.id, current_user)

    @classmethod
    def update_trip_status(cls, db: Session, trip_id: int, req: TripStatusUpdate, current_user: User) -> Trip:
        trip = cls.get_trip_by_id(db, trip_id, current_user)
        new_status = req.trip_status
        cur_status = trip.trip_status

        if cur_status in [TripStatus.COMPLETED.value, TripStatus.CANCELLED.value]:
            raise HTTPException(status_code=400, detail=f"Trip is already {cur_status} and cannot transition.")

        now = datetime.now(timezone.utc)

        if new_status in [TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]:
            if not trip.vehicle_id or not trip.driver_id:
                raise HTTPException(
                    status_code=400,
                    detail="Trip must have both an assigned vehicle and driver before starting.",
                )
            if not trip.actual_departure:
                trip.actual_departure = now
            trip.trip_status = new_status

            # Update vehicle status & starting coordinates
            vehicle = db.query(Vehicle).filter(Vehicle.id == trip.vehicle_id).first()
            if vehicle:
                vehicle.current_status = VehicleStatus.IN_TRANSIT.value
                vehicle.location = trip.origin
                if vehicle.current_lat is None:
                    vehicle.current_lat = trip.origin_lat
                    vehicle.current_lng = trip.origin_lng
                vehicle.current_speed = 58.0
                vehicle.last_tracked_at = now

            # Move assigned shipments to In Transit
            for shp in trip.shipments:
                if shp.status in [ShipmentStatus.CREATED.value, ShipmentStatus.ASSIGNED.value]:
                    prev = shp.status
                    shp.status = ShipmentStatus.IN_TRANSIT.value
                    ShipmentService._record_event(
                        db,
                        shp.id,
                        prev,
                        ShipmentStatus.IN_TRANSIT.value,
                        user=current_user,
                        location=trip.origin,
                        notes=f"Trip {trip.trip_number} departed.",
                    )

        elif new_status == TripStatus.COMPLETED.value:
            trip.trip_status = TripStatus.COMPLETED.value
            trip.actual_arrival = now

            if trip.vehicle_id:
                vehicle = db.query(Vehicle).filter(Vehicle.id == trip.vehicle_id).first()
                if vehicle:
                    vehicle.current_status = VehicleStatus.AVAILABLE.value
                    vehicle.location = trip.destination
                    vehicle.current_lat = trip.destination_lat
                    vehicle.current_lng = trip.destination_lng
                    vehicle.current_speed = 0.0
                    vehicle.last_tracked_at = now

            for shp in trip.shipments:
                if shp.status in [ShipmentStatus.IN_TRANSIT.value, ShipmentStatus.DELAYED.value, ShipmentStatus.ASSIGNED.value]:
                    prev = shp.status
                    shp.status = ShipmentStatus.DELIVERED.value
                    shp.actual_delivery_at = now
                    ShipmentService._record_event(
                        db,
                        shp.id,
                        prev,
                        ShipmentStatus.DELIVERED.value,
                        user=current_user,
                        location=trip.destination,
                        notes=f"Trip {trip.trip_number} completed at {trip.destination}.",
                    )

        elif new_status == TripStatus.CANCELLED.value:
            trip.trip_status = TripStatus.CANCELLED.value
            if trip.vehicle_id:
                vehicle = db.query(Vehicle).filter(Vehicle.id == trip.vehicle_id).first()
                if vehicle and vehicle.current_status == VehicleStatus.IN_TRANSIT.value:
                    vehicle.current_status = VehicleStatus.AVAILABLE.value
                    vehicle.current_speed = 0.0
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported trip status '{new_status}'.")

        if req.notes:
            trip.notes = req.notes

        db.commit()
        return cls.get_trip_by_id(db, trip.id, current_user)
