import json
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.vehicle import Vehicle
from app.models.trip import Trip, TripStatus, RouteType, TrafficLevel
from app.models.shipment import Shipment, ShipmentEvent, ShipmentStatus, ShipmentPriority
from app.models.tracking import TrackingLog
from app.services.route_service import RouteService


def seed_milestone2(db: Session) -> None:
    """
    Idempotently seeds Milestone 2 data:
    - Vehicle starting GPS coordinates
    - 8+ Trips across Scheduled, Started, In Progress, Completed, Cancelled
    - 16 Shipments across all statuses & priorities with historical ShipmentEvents
    - Simulated TrackingLog entries
    """
    now = datetime.now(timezone.utc)

    # 1. Seed starting GPS coordinates for vehicles if missing
    vehicles = db.query(Vehicle).all()
    for v in vehicles:
        if v.current_lat is None or v.current_lng is None:
            lat, lng = RouteService.resolve_coordinates(v.location)
            v.current_lat = lat
            v.current_lng = lng
            v.current_speed = 54.0 if v.current_status == "In Transit" else 0.0
            v.last_tracked_at = now
    db.commit()

    if db.query(Trip).count() > 0 and db.query(Shipment).count() > 0:
        return

    admin = db.query(User).filter(User.email == "admin@fleetflow.io").first()
    dispatcher = db.query(User).filter(User.email == "dispatcher@fleetflow.io").first()
    driver_rajesh = db.query(User).filter(User.email == "driver.rajesh@fleetflow.io").first()
    driver_suresh = db.query(User).filter(User.email == "driver.suresh@fleetflow.io").first()

    trk_101 = db.query(Vehicle).filter(Vehicle.vehicle_id == "TRK-101").first()
    van_202 = db.query(Vehicle).filter(Vehicle.vehicle_id == "VAN-202").first()
    bus_303 = db.query(Vehicle).filter(Vehicle.vehicle_id == "BUS-303").first()
    car_404 = db.query(Vehicle).filter(Vehicle.vehicle_id == "CAR-404").first()
    trk_106 = db.query(Vehicle).filter(Vehicle.vehicle_id == "TRK-106").first()
    van_207 = db.query(Vehicle).filter(Vehicle.vehicle_id == "VAN-207").first()
    cnt_508 = db.query(Vehicle).filter(Vehicle.vehicle_id == "CNT-508").first()

    # 2. Seed 8 Trips across all statuses
    if db.query(Trip).count() == 0:
        trip_specs = [
            ("TRP-2026-101", trk_101, driver_rajesh, "Bengaluru", "Chennai", TripStatus.IN_PROGRESS.value, RouteType.FASTEST.value, TrafficLevel.MODERATE.value, -2, 330, "Primary NH-48 express freight run."),
            ("TRP-2026-102", van_207, driver_suresh, "Hyderabad", "Bengaluru", TripStatus.STARTED.value, RouteType.TRAFFIC_AVOIDANCE.value, TrafficLevel.LOW.value, -1, 570, "Tech corridor medical & electronics shuttle."),
            ("TRP-2026-103", van_202, driver_suresh, "Bengaluru", "Mysuru", TripStatus.SCHEDULED.value, RouteType.FUEL_EFFICIENT.value, TrafficLevel.LOW.value, 3, 145, "EV van morning dispatch to Mysuru hub."),
            ("TRP-2026-104", trk_106, driver_rajesh, "Pune", "Mumbai", TripStatus.SCHEDULED.value, RouteType.FASTEST.value, TrafficLevel.HIGH.value, 6, 150, "Expressway industrial cargo transfer."),
            ("TRP-2026-105", bus_303, None, "Mumbai", "Pune", TripStatus.COMPLETED.value, RouteType.SHORTEST.value, TrafficLevel.MODERATE.value, -24, 150, "Completed overnight port transfer."),
            ("TRP-2026-106", cnt_508, None, "Coimbatore", "Bengaluru", TripStatus.COMPLETED.value, RouteType.FUEL_EFFICIENT.value, TrafficLevel.LOW.value, -48, 365, "Heavy container delivery completed on time."),
            ("TRP-2026-107", car_404, None, "Bengaluru", "Mangaluru", TripStatus.COMPLETED.value, RouteType.SHORTEST.value, TrafficLevel.MODERATE.value, -72, 352, "Priority documents courier completed."),
            ("TRP-2026-108", None, None, "Chennai", "Coimbatore", TripStatus.CANCELLED.value, RouteType.FASTEST.value, TrafficLevel.LOW.value, -12, 505, "Cancelled due to customer reschedule."),
        ]

        for num, veh, drv, orig, dest, st, rtype, traf, dep_offset_h, dist_hint, notes in trip_specs:
            comp = RouteService.compare_routes(orig, dest, preference=rtype, simulated_traffic=traf)
            chosen = comp.routes[0]
            planned_dep = now + timedelta(hours=dep_offset_h)
            actual_dep = planned_dep if st in [TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value, TripStatus.COMPLETED.value] else None
            est_arr = planned_dep + timedelta(minutes=chosen.estimated_duration_min)
            actual_arr = est_arr if st == TripStatus.COMPLETED.value else None

            trip = Trip(
                trip_number=num,
                vehicle_id=veh.id if veh else None,
                driver_id=drv.id if drv else None,
                origin=orig,
                destination=dest,
                origin_lat=chosen.origin_coords.lat,
                origin_lng=chosen.origin_coords.lng,
                destination_lat=chosen.destination_coords.lat,
                destination_lng=chosen.destination_coords.lng,
                planned_departure=planned_dep,
                actual_departure=actual_dep,
                estimated_arrival=est_arr,
                actual_arrival=actual_arr,
                distance_km=chosen.distance_km,
                estimated_duration_min=chosen.estimated_duration_min,
                trip_status=st,
                route_type=rtype,
                traffic_level=traf,
                route_waypoints_json=json.dumps([w.model_dump() for w in chosen.waypoints]),
                notes=notes,
            )
            db.add(trip)
        db.commit()

    trips_by_num = {t.trip_number: t for t in db.query(Trip).all()}

    # 3. Seed 16 Shipments across all statuses & priorities
    if db.query(Shipment).count() == 0:
        shipment_specs = [
            ("FF-SHP-10001", "Server Rack Assemblies", "Infosys Data Center", "+91-98450-11223", "Bengaluru", "Chennai", "Electronics", 1450.0, ShipmentPriority.URGENT.value, ShipmentStatus.IN_TRANSIT.value, trk_101, driver_rajesh, "TRP-2026-101"),
            ("FF-SHP-10002", "Cold-Chain Vaccines Batch #42", "Apollo MedSupply", "+91-98451-22334", "Hyderabad", "Bengaluru", "Pharmaceuticals", 620.0, ShipmentPriority.URGENT.value, ShipmentStatus.IN_TRANSIT.value, van_207, driver_suresh, "TRP-2026-102"),
            ("FF-SHP-10003", "CNC Precision Spares", "TVS Motors Plant", "+91-98452-33445", "Bengaluru", "Chennai", "Industrial", 3200.0, ShipmentPriority.HIGH.value, ShipmentStatus.IN_TRANSIT.value, trk_101, driver_rajesh, "TRP-2026-101"),
            ("FF-SHP-10004", "Organic Produce Crates", "FreshBasket Retail", "+91-98453-44556", "Bengaluru", "Mysuru", "Perishables", 850.0, ShipmentPriority.HIGH.value, ShipmentStatus.ASSIGNED.value, van_202, driver_suresh, "TRP-2026-103"),
            ("FF-SHP-10005", "Automotive Battery Modules", "Tata AutoComp", "+91-98454-55667", "Pune", "Mumbai", "Industrial", 4100.0, ShipmentPriority.HIGH.value, ShipmentStatus.ASSIGNED.value, trk_106, driver_rajesh, "TRP-2026-104"),
            ("FF-SHP-10006", "E-Commerce Apparel Pallets", "Myntra Fulfillment", "+91-98455-66778", "Bengaluru", "Hyderabad", "Retail", 1200.0, ShipmentPriority.MEDIUM.value, ShipmentStatus.DELAYED.value, trk_101, driver_rajesh, None),
            ("FF-SHP-10007", "Solar Inverter Units", "GreenGrid Energy", "+91-98456-77889", "Coimbatore", "Bengaluru", "Electronics", 2400.0, ShipmentPriority.MEDIUM.value, ShipmentStatus.DELAYED.value, van_202, driver_suresh, None),
            ("FF-SHP-10008", "Export Textile Bales", "Raymond Logistics", "+91-98457-88990", "Mumbai", "Pune", "Retail", 5500.0, ShipmentPriority.MEDIUM.value, ShipmentStatus.DELIVERED.value, bus_303, None, "TRP-2026-105"),
            ("FF-SHP-10009", "Heavy Turbine Shafts", "L&T Heavy Engg", "+91-98458-99001", "Coimbatore", "Bengaluru", "Industrial", 12000.0, ShipmentPriority.HIGH.value, ShipmentStatus.DELIVERED.value, cnt_508, None, "TRP-2026-106"),
            ("FF-SHP-10010", "Legal & Customs Dossiers", "Coastal Port Trust", "+91-98459-00112", "Bengaluru", "Mangaluru", "Documents", 35.0, ShipmentPriority.LOW.value, ShipmentStatus.DELIVERED.value, car_404, None, "TRP-2026-107"),
            ("FF-SHP-10011", "Diagnostic Lab Reagents", "Manipal Diagnostics", "+91-98460-11223", "Bengaluru", "Mysuru", "Pharmaceuticals", 310.0, ShipmentPriority.URGENT.value, ShipmentStatus.CREATED.value, None, None, None),
            ("FF-SHP-10012", "Smart Metering Hardware", "BESCOM Procurement", "+91-98461-22334", "Hyderabad", "Chennai", "Electronics", 1850.0, ShipmentPriority.MEDIUM.value, ShipmentStatus.CREATED.value, None, None, None),
            ("FF-SHP-10013", "Packaging Corrugated Rolls", "ITC Paperboards", "+91-98462-33445", "Chennai", "Coimbatore", "General Cargo", 2900.0, ShipmentPriority.LOW.value, ShipmentStatus.CREATED.value, None, None, None),
            ("FF-SHP-10014", "Coffee Bean Export Sacks", "Coorg Roasters", "+91-98463-44556", "Mangaluru", "Bengaluru", "Perishables", 1750.0, ShipmentPriority.MEDIUM.value, ShipmentStatus.ASSIGNED.value, van_202, driver_suresh, None),
            ("FF-SHP-10015", "Biotech Cold Storage", "Biocon Biologics", "+91-98464-55667", "Bengaluru", "Pune", "Pharmaceuticals", 980.0, ShipmentPriority.HIGH.value, ShipmentStatus.DELIVERED.value, trk_106, None, None),
            ("FF-SHP-10016", "Cancelled Event Rigging", "Apex Events India", "+91-98465-66778", "Chennai", "Coimbatore", "General Cargo", 4200.0, ShipmentPriority.LOW.value, ShipmentStatus.CANCELLED.value, None, None, "TRP-2026-108"),
        ]

        updater = dispatcher or admin
        for tnum, title, cust, contact, orig, dest, ptype, weight, prio, st, veh, drv, trip_num in shipment_specs:
            p_lat, p_lng = RouteService.resolve_coordinates(orig)
            d_lat, d_lng = RouteService.resolve_coordinates(dest, 0.4)
            trip_obj = trips_by_num.get(trip_num) if trip_num else None

            exp_dt = now + timedelta(hours=8)
            act_dt = now - timedelta(hours=2) if st == ShipmentStatus.DELIVERED.value else None

            shp = Shipment(
                tracking_number=tnum,
                title=title,
                description=f"{ptype} freight from {orig} to {dest} for {cust}.",
                customer_name=cust,
                customer_contact=contact,
                pickup_location=orig,
                delivery_location=dest,
                pickup_lat=p_lat,
                pickup_lng=p_lng,
                delivery_lat=d_lat,
                delivery_lng=d_lng,
                package_type=ptype,
                weight_kg=weight,
                priority=prio,
                assigned_vehicle_id=veh.id if veh else None,
                assigned_driver_id=drv.id if drv else None,
                trip_id=trip_obj.id if trip_obj else None,
                status=st,
                expected_delivery_at=exp_dt,
                estimated_delivery_at=exp_dt,
                actual_delivery_at=act_dt,
            )
            db.add(shp)
            db.flush()

            # Build realistic historical event timeline
            db.add(ShipmentEvent(
                shipment_id=shp.id,
                previous_status=None,
                new_status=ShipmentStatus.CREATED.value,
                timestamp=now - timedelta(hours=10),
                updated_by_id=updater.id if updater else None,
                updated_by_name=updater.full_name if updater else "System",
                location=orig,
                notes="Shipment registered in FleetFlow.",
            ))
            if st in [ShipmentStatus.ASSIGNED.value, ShipmentStatus.IN_TRANSIT.value, ShipmentStatus.DELAYED.value, ShipmentStatus.DELIVERED.value]:
                db.add(ShipmentEvent(
                    shipment_id=shp.id,
                    previous_status=ShipmentStatus.CREATED.value,
                    new_status=ShipmentStatus.ASSIGNED.value,
                    timestamp=now - timedelta(hours=8),
                    updated_by_id=updater.id if updater else None,
                    updated_by_name=updater.full_name if updater else "System",
                    location=orig,
                    notes=f"Assigned to vehicle {veh.vehicle_id if veh else 'TBD'}.",
                ))
            if st in [ShipmentStatus.IN_TRANSIT.value, ShipmentStatus.DELAYED.value, ShipmentStatus.DELIVERED.value]:
                db.add(ShipmentEvent(
                    shipment_id=shp.id,
                    previous_status=ShipmentStatus.ASSIGNED.value,
                    new_status=ShipmentStatus.IN_TRANSIT.value,
                    timestamp=now - timedelta(hours=5),
                    updated_by_id=drv.id if drv else (updater.id if updater else None),
                    updated_by_name=drv.full_name if drv else (updater.full_name if updater else "System"),
                    location=orig,
                    notes="Dispatched from origin hub.",
                ))
            if st == ShipmentStatus.DELAYED.value:
                db.add(ShipmentEvent(
                    shipment_id=shp.id,
                    previous_status=ShipmentStatus.IN_TRANSIT.value,
                    new_status=ShipmentStatus.DELAYED.value,
                    timestamp=now - timedelta(hours=1),
                    updated_by_id=drv.id if drv else (updater.id if updater else None),
                    updated_by_name=drv.full_name if drv else "System",
                    location=f"Highway En-route ({orig} -> {dest})",
                    notes="Simulated High traffic congestion delay reported.",
                ))
            if st == ShipmentStatus.DELIVERED.value:
                db.add(ShipmentEvent(
                    shipment_id=shp.id,
                    previous_status=ShipmentStatus.IN_TRANSIT.value,
                    new_status=ShipmentStatus.DELIVERED.value,
                    timestamp=now - timedelta(hours=2),
                    updated_by_id=drv.id if drv else (updater.id if updater else None),
                    updated_by_name=drv.full_name if drv else "System",
                    location=dest,
                    notes=f"Delivered and signed by {cust}.",
                ))
            if st == ShipmentStatus.CANCELLED.value:
                db.add(ShipmentEvent(
                    shipment_id=shp.id,
                    previous_status=ShipmentStatus.CREATED.value,
                    new_status=ShipmentStatus.CANCELLED.value,
                    timestamp=now - timedelta(hours=6),
                    updated_by_id=updater.id if updater else None,
                    updated_by_name=updater.full_name if updater else "System",
                    location=orig,
                    notes="Cancelled by customer prior to dispatch.",
                ))
        db.commit()

    # 4. Seed initial simulated TrackingLogs for active vehicles
    if db.query(TrackingLog).count() == 0:
        active_trips = db.query(Trip).filter(Trip.trip_status.in_([TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value])).all()
        for t in active_trips:
            if t.vehicle_id and t.route_waypoints_json:
                pts = json.loads(t.route_waypoints_json)
                mid = pts[len(pts) // 3] if pts else {"lat": t.origin_lat or 12.9716, "lng": t.origin_lng or 77.5946}
                veh = db.query(Vehicle).filter(Vehicle.id == t.vehicle_id).first()
                if veh:
                    veh.current_lat = mid["lat"]
                    veh.current_lng = mid["lng"]
                    veh.current_speed = 61.5
                    veh.last_tracked_at = now
                db.add(TrackingLog(
                    vehicle_id=t.vehicle_id,
                    trip_id=t.id,
                    latitude=mid["lat"],
                    longitude=mid["lng"],
                    speed_kmh=61.5,
                    route_progress_pct=33.0,
                    eta_minutes=round(t.estimated_duration_min * 0.67, 1),
                    traffic_level=t.traffic_level,
                    tracking_status="Simulated In Transit",
                    is_simulated=True,
                    recorded_at=now,
                ))
        db.commit()
