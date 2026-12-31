"""
Optional Celery Configuration for FleetFlow Milestone 3.

NOTE: For local Windows internship development where Redis/Celery are NOT required,
FleetFlow runs the exact same alert scanner via POST /api/alerts/scan without
needing Redis running. If you install `celery` and `redis` locally, start the worker with:

    celery -A app.celery_app.celery_app worker --loglevel=info
    celery -A app.celery_app.celery_app beat --loglevel=info
"""
try:
    from celery import Celery
    from app.database.session import SessionLocal
    from app.services.maintenance_service import MaintenanceService

    celery_app = Celery(
        "fleetflow",
        broker="redis://localhost:6379/0",
        backend="redis://localhost:6379/0",
    )

    @celery_app.task(name="fleetflow.scan_maintenance_alerts")
    def scan_maintenance_alerts_task():
        db = SessionLocal()
        try:
            return MaintenanceService.scan_and_generate_alerts(db)
        finally:
            db.close()

    celery_app.conf.beat_schedule = {
        "daily-maintenance-alert-scan": {
            "task": "fleetflow.scan_maintenance_alerts",
            "schedule": 3600.0,  # every hour
        }
    }
except ImportError:
    celery_app = None
