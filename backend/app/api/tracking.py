from typing import Any, List
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.api import deps
from app.database.session import SessionLocal, get_db
from app.models.user import User
from app.schemas.tracking import (
    ETACalculationRequest,
    ETACalculationResponse,
    SimulationStepRequest,
    VehicleTrackingState,
)
from app.services.route_service import RouteService
from app.services.tracking_service import TrackingService, ws_manager

router = APIRouter()


@router.get("/vehicles", response_model=List[VehicleTrackingState])
def get_live_vehicle_positions(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Returns latest simulated GPS positions, speed, progress, and ETA for all vehicles."""
    return TrackingService.get_all_vehicle_states(db)


@router.post("/simulate-step", response_model=List[VehicleTrackingState])
async def simulate_gps_step(
    req: SimulationStepRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Advances simulated vehicle movement by one deterministic step and broadcasts
    the updated telemetry over WebSocket to all connected clients.
    """
    states = TrackingService.simulate_step(
        db=db,
        vehicle_id=req.vehicle_id,
        step_progress_pct=req.step_progress_pct,
        traffic_override=req.traffic_level,
    )
    payload = {
        "type": "tracking_update",
        "is_simulated": True,
        "vehicles": [s.model_dump(mode="json") for s in states],
    }
    await ws_manager.broadcast(payload)
    return states


@router.post("/eta", response_model=ETACalculationResponse)
def calculate_eta(
    req: ETACalculationRequest,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Explainable ETA calculation using remaining distance, average speed, and simulated traffic."""
    return RouteService.calculate_eta(
        total_distance_km=req.total_distance_km,
        progress_pct=req.progress_pct,
        average_speed_kmh=req.average_speed_kmh,
        traffic_level=req.traffic_level,
        departure_time=req.departure_time,
    )


@router.websocket("/ws")
async def websocket_tracking_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time simulated GPS vehicle tracking.
    Supports:
    - Initial snapshot on connect
    - Client commands: {"action": "step", "vehicle_id": ..., "step_progress_pct": 10} or {"action": "ping"}
    - Broadcast updates whenever /simulate-step is triggered
    """
    await ws_manager.connect(websocket)
    db = SessionLocal()
    try:
        initial_states = TrackingService.get_all_vehicle_states(db)
        await websocket.send_json({
            "type": "tracking_snapshot",
            "is_simulated": True,
            "vehicles": [s.model_dump(mode="json") for s in initial_states],
        })

        while True:
            data = await websocket.receive_json()
            action = data.get("action")
            if action == "ping":
                await websocket.send_json({"type": "pong"})
            elif action == "step":
                states = TrackingService.simulate_step(
                    db=db,
                    vehicle_id=data.get("vehicle_id"),
                    step_progress_pct=float(data.get("step_progress_pct", 10.0)),
                    traffic_override=data.get("traffic_level"),
                )
                await ws_manager.broadcast({
                    "type": "tracking_update",
                    "is_simulated": True,
                    "vehicles": [s.model_dump(mode="json") for s in states],
                })
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
    finally:
        db.close()
