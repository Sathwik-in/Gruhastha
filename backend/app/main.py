import os
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import engine, Base, SessionLocal
from .seed_data import seed_database
from .routers import (
    auth, households, expenses, bills, budgets,
    subscriptions, assets, documents, analytics, notifications, gmail
)

def _run_sqlite_migrations():
    """Safely add new columns to existing SQLite tables without losing existing records."""
    from sqlalchemy import text
    with engine.connect() as conn:
        user_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()]
        if "has_completed_onboarding" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN has_completed_onboarding BOOLEAN DEFAULT 1"))
            conn.commit()
        hh_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(households)")).fetchall()]
        if "preferences_json" not in hh_cols:
            conn.execute(text("ALTER TABLE households ADD COLUMN preferences_json TEXT DEFAULT '{}'"))
            conn.commit()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create DB tables
    Base.metadata.create_all(bind=engine)
    _run_sqlite_migrations()
    # Seed database with sample Indian household data if empty
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="All-in-One Household Management Web Application designed for Indian Households",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for vault uploads
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router, prefix="/api")
app.include_router(households.router, prefix="/api")
app.include_router(expenses.router, prefix="/api")
app.include_router(bills.router, prefix="/api")
app.include_router(budgets.router, prefix="/api")
app.include_router(subscriptions.router, prefix="/api")
app.include_router(assets.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(gmail.router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "currency": settings.DEFAULT_CURRENCY,
        "timezone": settings.DEFAULT_TIMEZONE
    }

# Static file serving for Frontend SPA
def get_frontend_dist():
    if getattr(sys, 'frozen', False):
        base_dir = getattr(sys, '_MEIPASS', os.path.dirname(sys.executable))
        for cand in [
            os.path.join(base_dir, "frontend", "dist"),
            os.path.join(base_dir, "_internal", "frontend", "dist"),
            os.path.join(os.path.dirname(sys.executable), "_internal", "frontend", "dist"),
            os.path.join(os.path.dirname(sys.executable), "frontend", "dist")
        ]:
            if os.path.exists(cand):
                return cand
    return os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))

frontend_dist = get_frontend_dist()
if os.path.exists(frontend_dist):
    from fastapi.responses import FileResponse

    # Serve assets
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="static_assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(
            os.path.join(frontend_dist, "index.html"),
            headers={"Cache-Control": "no-store, no-cache, must-revalidate", "Pragma": "no-cache"}
        )

