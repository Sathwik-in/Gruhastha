import os
import sys
import shutil
from pydantic import BaseModel

def get_data_dir():
    if getattr(sys, 'frozen', False):
        local_app = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
        persistent_dir = os.path.join(local_app, "Gruhastha")
        os.makedirs(persistent_dir, exist_ok=True)
        persistent_db = os.path.join(persistent_dir, "grihastha.db")
        exe_db = os.path.join(os.path.dirname(sys.executable), "grihastha.db")
        # One-time migration from exe folder to persistent AppData directory
        if not os.path.exists(persistent_db) and os.path.exists(exe_db):
            shutil.copy2(exe_db, persistent_db)
        return persistent_dir
    return os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

data_dir = get_data_dir()
default_db_path = os.path.join(data_dir, "grihastha.db").replace("\\", "/")

class Settings(BaseModel):
    APP_NAME: str = "Gruhastha - Household Management Platform"
    APP_VERSION: str = "1.0.1"
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{default_db_path}")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "grihastha-super-secure-jwt-secret-key-2026-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.join(data_dir, "uploads"))
    DEFAULT_CURRENCY: str = "INR"
    DEFAULT_TIMEZONE: str = "Asia/Kolkata"
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI: str = os.getenv("GOOGLE_REDIRECT_URI", "http://127.0.0.1:8000/api/gmail/callback")

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
