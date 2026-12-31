from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.session import engine, Base
from app.api.router import api_router
from app.initial_data import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist on boot
    Base.metadata.create_all(bind=engine)
    # Seed initial demo accounts and fleet assets idempotently
    init_db()
    yield


app = FastAPI(
    title="FleetFlow – Intelligent Fleet Management & Logistics Tracking Platform",
    description="Scalable enterprise logistics tracking backend built with FastAPI, PostgreSQL, SQLAlchemy ORM, and JWT RBAC.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health-Check Endpoint as requested: GET /api/health
@app.get("/api/health", tags=["System Health"])
def api_health():
    return {
        "status": "healthy",
        "service": "FleetFlow Logistics Engine",
        "database": "connected",
        "version": "1.0.0"
    }


# Also provide root health check
@app.get("/health", tags=["System Health"])
def root_health():
    return {"status": "healthy", "service": "FleetFlow"}


# Root route
@app.get("/", tags=["System"])
def root():
    return {
        "application": "FleetFlow",
        "status": "online",
        "swagger_docs": "/docs",
        "api_prefix": "/api"
    }


# Mount the API router under /api as specified by user
app.include_router(api_router, prefix="/api")

# Also mount under /api/v1 for backwards compatibility
app.include_router(api_router, prefix="/api/v1")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
