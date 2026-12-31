import csv
import io
from collections import Counter
from datetime import date
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.vehicle import Vehicle, VehicleStatus
from app.models.shipment import Shipment, ShipmentStatus
from app.models.trip import Trip, TripStatus
from app.models.maintenance import MaintenanceRecord, MaintenanceStatus
from app.services.fuel_service import FuelService
from app.services.driver_m3_service import DriverM3Service


class AnalyticsM3Service:
    @staticmethod
    def get_operational_summary(
        db: Session,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> Dict[str, Any]:
        vehicles = db.query(Vehicle).all()
        shipments = db.query(Shipment).all()
        trips = db.query(Trip).all()
        maint_records = db.query(MaintenanceRecord).all()
        fuel = FuelService.get_analytics(db, start_date=start_date, end_date=end_date)
        driver_perf = DriverM3Service.get_performance_analytics(db)

        total_v = len(vehicles)
        available_v = sum(1 for v in vehicles if v.current_status == VehicleStatus.AVAILABLE.value)
        active_v = sum(1 for v in vehicles if v.current_status == VehicleStatus.ACTIVE.value)
        in_transit_v = sum(1 for v in vehicles if v.current_status == VehicleStatus.IN_TRANSIT.value)
        maint_v = sum(1 for v in vehicles if v.current_status == VehicleStatus.UNDER_MAINTENANCE.value)
        utilization_pct = round(((active_v + in_transit_v) / total_v) * 100.0, 1) if total_v > 0 else 0.0

        total_s = len(shipments)
        delivered_s = sum(1 for s in shipments if s.status == ShipmentStatus.DELIVERED.value)
        delayed_s = sum(1 for s in shipments if s.status == ShipmentStatus.DELAYED.value)
        pending_s = sum(
            1 for s in shipments if s.status in [ShipmentStatus.CREATED.value, ShipmentStatus.ASSIGNED.value, ShipmentStatus.IN_TRANSIT.value]
        )
        delivery_completion_pct = round((delivered_s / total_s) * 100.0, 1) if total_s > 0 else 0.0

        active_trips = sum(1 for t in trips if t.trip_status in [TripStatus.STARTED.value, TripStatus.IN_PROGRESS.value])
        completed_trips = sum(1 for t in trips if t.trip_status == TripStatus.COMPLETED.value)

        today = date.today()
        maint_due = sum(
            1 for m in maint_records if m.status in [MaintenanceStatus.SCHEDULED.value, MaintenanceStatus.DUE.value]
        )
        maint_overdue = sum(
            1
            for m in maint_records
            if m.scheduled_date < today and m.status in [MaintenanceStatus.SCHEDULED.value, MaintenanceStatus.DUE.value]
        )
        maint_cost = round(sum((m.actual_cost if m.actual_cost is not None else m.estimated_cost) for m in maint_records if m.status != MaintenanceStatus.CANCELLED.value), 2)

        v_dist = Counter(v.current_status for v in vehicles)
        s_dist = Counter(s.status for s in shipments)
        m_dist = Counter(m.status for m in maint_records)

        return {
            "kpis": {
                "total_vehicles": total_v,
                "available_vehicles": available_v,
                "active_vehicles": active_v,
                "vehicles_on_trip": in_transit_v,
                "vehicles_under_maintenance": maint_v,
                "fleet_utilization_pct": utilization_pct,
                "total_shipments": total_s,
                "delivered_shipments": delivered_s,
                "pending_shipments": pending_s,
                "delayed_shipments": delayed_s,
                "delivery_completion_rate_pct": delivery_completion_pct,
                "active_trips": active_trips,
                "completed_trips": completed_trips,
                "maintenance_due": maint_due,
                "maintenance_overdue": maint_overdue,
                "total_maintenance_cost_inr": maint_cost,
                "total_fuel_cost_inr": fuel.total_expenditure_inr,
                "total_fuel_liters": fuel.total_quantity_liters,
            },
            "charts": {
                "vehicle_status_distribution": [{"name": k, "value": v} for k, v in v_dist.items()],
                "shipment_status_distribution": [{"name": k, "value": v} for k, v in s_dist.items()],
                "maintenance_summary": [{"name": k, "value": v} for k, v in m_dist.items()],
                "fuel_monthly_trend": [p.model_dump() for p in fuel.monthly_trend],
                "driver_performance": [
                    {
                        "name": d.driver_name.split(" (")[0],
                        "completed_trips": d.completed_trips,
                        "completion_rate": d.delivery_completion_rate_pct,
                    }
                    for d in driver_perf
                ],
            },
        }

    @classmethod
    def get_report(
        cls,
        db: Session,
        report_type: str,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> Dict[str, Any]:
        if report_type == "fleet-utilization":
            summary = cls.get_operational_summary(db, start_date, end_date)
            vehicles = db.query(Vehicle).all()
            rows = [
                {
                    "vehicle_id": v.vehicle_id,
                    "registration_number": v.registration_number,
                    "vehicle_type": v.vehicle_type,
                    "fuel_type": v.fuel_type,
                    "status": v.current_status,
                    "location": v.location,
                }
                for v in vehicles
            ]
            return {"title": "Fleet Utilization Report", "summary": summary["kpis"], "rows": rows}

        elif report_type == "vehicle-status":
            vehicles = db.query(Vehicle).all()
            counts = Counter(v.current_status for v in vehicles)
            rows = [{"status": k, "count": v, "percentage": round((v / len(vehicles)) * 100, 1) if vehicles else 0} for k, v in counts.items()]
            return {"title": "Vehicle Status Report", "summary": dict(counts), "rows": rows}

        elif report_type == "driver-performance":
            perf = DriverM3Service.get_performance_analytics(db)
            rows = [p.model_dump() for p in perf]
            return {"title": "Driver Performance Report", "summary": {"total_drivers": len(rows)}, "rows": rows}

        elif report_type == "shipment-delivery":
            shipments = db.query(Shipment).all()
            rows = [
                {
                    "tracking_number": s.tracking_number,
                    "customer": s.customer_name,
                    "origin": s.pickup_location,
                    "destination": s.delivery_location,
                    "priority": s.priority,
                    "status": s.status,
                    "weight_kg": s.weight_kg,
                }
                for s in shipments
            ]
            delivered = sum(1 for s in shipments if s.status == "Delivered")
            return {
                "title": "Shipment Delivery Performance Report",
                "summary": {"total": len(shipments), "delivered": delivered},
                "rows": rows,
            }

        elif report_type == "maintenance":
            recs = db.query(MaintenanceRecord).all()
            rows = [
                {
                    "maintenance_code": m.maintenance_code,
                    "vehicle": m.vehicle.vehicle_id if m.vehicle else f"#{m.vehicle_id}",
                    "category": m.category,
                    "priority": m.priority,
                    "status": m.status,
                    "scheduled_date": str(m.scheduled_date),
                    "estimated_cost_inr": m.estimated_cost,
                    "actual_cost_inr": m.actual_cost if m.actual_cost is not None else 0.0,
                }
                for m in recs
            ]
            return {"title": "Maintenance Report", "summary": {"total_records": len(rows)}, "rows": rows}

        elif report_type == "fuel":
            analytics = FuelService.get_analytics(db, start_date=start_date, end_date=end_date)
            rows = [v.model_dump() for v in analytics.vehicle_breakdown]
            return {
                "title": "Fuel Consumption Report",
                "summary": {
                    "total_liters": analytics.total_quantity_liters,
                    "total_cost_inr": analytics.total_expenditure_inr,
                    "avg_cost_per_liter": analytics.avg_cost_per_liter,
                },
                "rows": rows,
            }

        return {"title": "Unknown Report", "summary": {}, "rows": []}

    @staticmethod
    def rows_to_csv(rows: List[Dict[str, Any]]) -> str:
        if not rows:
            return ""
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
        return buf.getvalue()
