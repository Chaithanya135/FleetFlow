import random
from collections import defaultdict
from datetime import date, datetime, timezone
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app.models.fuel import FuelRecord
from app.models.vehicle import Vehicle
from app.schemas.fuel import (
    FuelRecordCreate,
    FuelAnalyticsOut,
    VehicleFuelSummary,
    MonthlyFuelTrend,
)


class FuelService:
    @staticmethod
    def _generate_code(db: Session) -> str:
        for _ in range(10):
            code = f"FUL-2026-{random.randint(100, 999)}"
            if not db.query(FuelRecord).filter(FuelRecord.record_code == code).first():
                return code
        return f"FUL-2026-{int(datetime.now(timezone.utc).timestamp())}"

    @staticmethod
    def list_records(
        db: Session,
        vehicle_id: Optional[int] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> List[FuelRecord]:
        q = db.query(FuelRecord).options(joinedload(FuelRecord.vehicle))
        if vehicle_id:
            q = q.filter(FuelRecord.vehicle_id == vehicle_id)
        if start_date:
            q = q.filter(FuelRecord.fuel_date >= start_date)
        if end_date:
            q = q.filter(FuelRecord.fuel_date <= end_date)
        return q.order_by(FuelRecord.fuel_date.desc(), FuelRecord.id.desc()).all()

    @classmethod
    def create_record(cls, db: Session, data: FuelRecordCreate) -> FuelRecord:
        vehicle = db.query(Vehicle).filter(Vehicle.id == data.vehicle_id).first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found.")
        code = data.record_code or cls._generate_code(db)
        rec = FuelRecord(
            record_code=code,
            vehicle_id=data.vehicle_id,
            fuel_type=data.fuel_type,
            quantity_liters=data.quantity_liters,
            fuel_cost=data.fuel_cost,
            fuel_date=data.fuel_date,
            odometer_reading=data.odometer_reading,
            fuel_station=data.fuel_station,
            notes=data.notes,
        )
        db.add(rec)
        db.commit()
        return (
            db.query(FuelRecord)
            .options(joinedload(FuelRecord.vehicle))
            .filter(FuelRecord.id == rec.id)
            .first()
        )

    @classmethod
    def get_analytics(
        cls,
        db: Session,
        vehicle_id: Optional[int] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> FuelAnalyticsOut:
        records = cls.list_records(db, vehicle_id, start_date, end_date)
        total_qty = round(sum(r.quantity_liters for r in records), 2)
        total_cost = round(sum(r.fuel_cost for r in records), 2)
        avg_cpl = round(total_cost / total_qty, 2) if total_qty > 0 else 0.0

        by_vehicle: dict[int, List[FuelRecord]] = defaultdict(list)
        by_month: dict[str, dict[str, float]] = defaultdict(lambda: {"liters": 0.0, "cost": 0.0})

        for r in records:
            by_vehicle[r.vehicle_id].append(r)
            m_key = r.fuel_date.strftime("%Y-%m")
            by_month[m_key]["liters"] += r.quantity_liters
            by_month[m_key]["cost"] += r.fuel_cost

        vehicle_breakdown: List[VehicleFuelSummary] = []
        total_tracked_km = 0.0
        for vid, v_recs in by_vehicle.items():
            v_code = v_recs[0].vehicle.vehicle_id if v_recs[0].vehicle else f"#{vid}"
            v_liters = round(sum(r.quantity_liters for r in v_recs), 2)
            v_cost = round(sum(r.fuel_cost for r in v_recs), 2)
            odos = sorted(r.odometer_reading for r in v_recs if r.odometer_reading > 0)
            dist_km = round(odos[-1] - odos[0], 1) if len(odos) >= 2 and odos[-1] > odos[0] else 0.0
            total_tracked_km += dist_km
            avg_kmpl = round(dist_km / v_liters, 2) if dist_km > 0 and v_liters > 0 else None
            cost_pkm = round(v_cost / dist_km, 2) if dist_km > 0 else None

            vehicle_breakdown.append(
                VehicleFuelSummary(
                    vehicle_id=vid,
                    vehicle_code=v_code,
                    total_liters=v_liters,
                    total_cost=v_cost,
                    records_count=len(v_recs),
                    distance_tracked_km=dist_km,
                    avg_km_per_liter=avg_kmpl,
                    cost_per_km=cost_pkm,
                )
            )

        monthly_trend = [
            MonthlyFuelTrend(
                month=m,
                total_liters=round(vals["liters"], 2),
                total_cost=round(vals["cost"], 2),
            )
            for m, vals in sorted(by_month.items())
        ]

        overall_kmpl = round(total_tracked_km / total_qty, 2) if total_tracked_km > 0 and total_qty > 0 else None
        overall_cpk = round(total_cost / total_tracked_km, 2) if total_tracked_km > 0 else None

        return FuelAnalyticsOut(
            total_records=len(records),
            total_quantity_liters=total_qty,
            total_expenditure_inr=total_cost,
            avg_cost_per_liter=avg_cpl,
            avg_consumption_km_per_liter=overall_kmpl,
            avg_cost_per_km=overall_cpk,
            vehicle_breakdown=sorted(vehicle_breakdown, key=lambda x: -x.total_cost),
            monthly_trend=monthly_trend,
            calculation_note="Distance tracked uses (max odometer - min odometer) per vehicle where >=2 readings exist; Cost/km = Total Fuel Cost / Distance Tracked.",
        )
