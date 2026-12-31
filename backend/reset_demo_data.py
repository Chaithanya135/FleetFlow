"""
FleetFlow Demo Data Reset & Reseed Utility.
Safely drops and recreates schema via SQLAlchemy/Alembic metadata and runs
idempotent seeding for Milestones 1, 2, and 3.
"""
from app.database.session import engine, Base
from app.initial_data import init_db
import app.models  # noqa: F401


def reset_and_reseed() -> None:
    print("Resetting FleetFlow database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("Seeding Milestones 1, 2, and 3 demo data...")
    init_db()
    print("Demo database reset and reseed complete!")


if __name__ == "__main__":
    reset_and_reseed()
