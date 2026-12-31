import json
import random
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional
from fastapi import WebSocket
from sqlalchemy.orm import Session, joinedload

from app.models.vehicle import Vehicle, VehicleStatus
from app.models.trip import Trip, TripStatus
from app.models.tracking import TrackingLog
from app.schemas.tracking import VehicleTrackingState
from app.services.route_service import RouteService


class TrackingConnectionManager:
    """Manages active WebSocket connections for simulated live vehicle tracking."""

    def __init__(self) -> None:
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict) -> None:
        dead: List[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead.append(connection)
        for conn in dead:
            self.disconnect(conn)


ws_manager = TrackingConnectionManager()


class TrackingService:
    @staticmethod
    def get_all_vehicle_states(db: Session) -> List[VehicleTrackingState]:
        vehicles = db.query(Vehicle).options(joinedload(Vehicle.driver)).all()
        active_trips = (
            db.query(Trip)
            .filter(Trip.trip_status.in_([TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]))
            .all()
        )
        trip_by_vehicle: Dict[int, Trip] = {t.vehicle_id: t for t in active_trips if t.vehicle_id}

        states: List[VehicleTrackingState] = []
        for v in vehicles:
            trip = trip_by_vehicle.get(v.id)
            latest_log = (
                db.query(TrackingLog)
                .filter(TrackingLog.vehicle_id == v.id)
                .order_by(TrackingLog.id.desc())
                .first()
            )

            if v.current_lat is not None and v.current_lng is not None:
                lat, lng = v.current_lat, v.current_lng
            else:
                lat, lng = RouteService.resolve_coordinates(v.location)

            progress = latest_log.route_progress_pct if latest_log else (25.0 if trip else 0.0)
            eta_min = latest_log.eta_minutes if latest_log else (
                round(trip.estimated_duration_min * (1.0 - progress / 100.0), 1) if trip else None
            )
            eta_iso = (
                (datetime.now(timezone.utc) + timedelta(minutes=eta_min)).isoformat()
                if eta_min is not None
                else None
            )
            traffic = latest_log.traffic_level if latest_log else (trip.traffic_level if trip else "Low")
            t_status = (
                latest_log.tracking_status
                if latest_log
                else ("Simulated In Transit" if trip or v.current_status == VehicleStatus.IN_TRANSIT.value else "Simulated Parked")
            )

            states.append(
                VehicleTrackingState(
                    vehicle_id=v.id,
                    vehicle_code=v.vehicle_id,
                    registration_number=v.registration_number,
                    vehicle_type=v.vehicle_type,
                    current_status=v.current_status,
                    driver_name=v.driver.full_name if v.driver else None,
                    trip_id=trip.id if trip else None,
                    trip_number=trip.trip_number if trip else None,
                    origin=trip.origin if trip else v.location,
                    destination=trip.destination if trip else None,
                    latitude=round(lat, 5),
                    longitude=round(lng, 5),
                    speed_kmh=round(v.current_speed, 1),
                    route_progress_pct=round(progress, 1),
                    eta_minutes=eta_min,
                    eta_iso=eta_iso,
                    traffic_level=traffic,
                    tracking_status=t_status,
                    is_simulated=True,
                    last_tracked_at=v.last_tracked_at,
                )
            )
        return states

    @classmethod
    def simulate_step(
        cls,
        db: Session,
        vehicle_id: Optional[int] = None,
        step_progress_pct: float = 10.0,
        traffic_override: Optional[str] = None,
    ) -> List[VehicleTrackingState]:
        """
        Advances simulated GPS position along active trip waypoints (or city corridor)
        for demonstration purposes. Never creates uncontrolled background threads.
        """
        query = db.query(Vehicle).options(joinedload(Vehicle.driver))
        if vehicle_id is not None:
            vehicles = query.filter(Vehicle.id == vehicle_id).all()
        else:
            # Advance all active/in-transit vehicles
            vehicles = query.filter(
                Vehicle.current_status.in_([VehicleStatus.IN_TRANSIT.value, VehicleStatus.ACTIVE.value])
            ).all()

        now = datetime.now(timezone.utc)

        for v in vehicles:
            trip = (
                db.query(Trip)
                .filter(
                    Trip.vehicle_id == v.id,
                    Trip.trip_status.in_([TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value]),
                )
                .first()
            )
            latest_log = (
                db.query(TrackingLog)
                .filter(TrackingLog.vehicle_id == v.id)
                .order_by(TrackingLog.id.desc())
                .first()
            )

            prev_progress = latest_log.route_progress_pct if latest_log else 10.0
            new_progress = prev_progress + step_progress_pct
            if new_progress > 100.0:
                new_progress = 10.0  # Loop smoothly for repeated local demos

            traffic = traffic_override or (trip.traffic_level if trip else "Moderate")
            waypoints: List[dict] = []
            total_dist = 150.0
            avg_speed = 58.0

            if trip and trip.route_waypoints_json:
                try:
                    waypoints = json.loads(trip.route_waypoints_json)
                    total_dist = max(trip.distance_km, 20.0)
                except Exception:
                    waypoints = []
            elif trip:
                o_lat = trip.origin_lat or 12.9716
                o_lng = trip.origin_lng or 77.5946
                d_lat = trip.destination_lat or 12.2958
                d_lng = trip.destination_lng or 76.6394
                waypoints = [
                    w.model_dump() for w in RouteService.generate_waypoints(o_lat, o_lng, d_lat, d_lng)
                ]
                total_dist = max(trip.distance_km, 50.0)
            else:
                # Simulate local hub patrol loop around current location
                base_lat, base_lng = RouteService.resolve_coordinates(v.location)
                waypoints = [
                    w.model_dump()
                    for w in RouteService.generate_waypoints(
                        base_lat, base_lng, base_lat + 0.35, base_lng + 0.40, curve_offset=0.06
                    )
                ]

            if waypoints:
                idx_float = (new_progress / 100.0) * (len(waypoints) - 1)
                idx = min(int(idx_float), len(waypoints) - 1)
                next_idx = min(idx + 1, len(waypoints) - 1)
                frac = idx_float - idx
                lat = waypoints[idx]["lat"] + (waypoints[next_idx]["lat"] - waypoints[idx]["lat"]) * frac
                lng = waypoints[idx]["lng"] + (waypoints[next_idx]["lng"] - waypoints[idx]["lng"]) * frac
            else:
                lat, lng = RouteService.resolve_coordinates(v.location)

            eta_calc = RouteService.calculate_eta(
                total_distance_km=total_dist,
                progress_pct=new_progress,
                average_speed_kmh=avg_speed,
                traffic_level=traffic,
            )

            # Deterministic slight speed variation around effective speed
            speed_jitter = ((int(new_progress) % 7) - 3) * 1.2
            sim_speed = round(max(eta_calc.effective_speed_kmh + speed_jitter, 18.0), 1)

            v.current_lat = round(lat, 5)
            v.current_lng = round(lng, 5)
            v.current_speed = sim_speed
            v.last_tracked_at = now

            log = TrackingLog(
                vehicle_id=v.id,
                trip_id=trip.id if trip else None,
                latitude=v.current_lat,
                longitude=v.current_lng,
                speed_kmh=sim_speed,
                route_progress_pct=round(new_progress, 1),
                eta_minutes=eta_calc.remaining_minutes,
                traffic_level=traffic,
                tracking_status="Simulated In Transit" if new_progress < 100.0 else "Simulated Arrived",
                is_simulated=True,
                recorded_at=now,
            )
            db.add(log)

        db.commit()
        return cls.get_all_vehicle_states(db)
