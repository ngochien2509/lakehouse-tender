import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

SUPABASE_URL: str = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY: str = os.environ["SUPABASE_PUBLISHABLE_KEY"]

SUPERSET_URL: str = os.environ.get("SUPERSET_URL", "http://localhost:8088").rstrip("/")
SUPERSET_USERNAME: str = os.environ.get("SUPERSET_USERNAME", "admin")
SUPERSET_PASSWORD: str = os.environ.get("SUPERSET_PASSWORD", "admin")
SUPERSET_DASHBOARD_EMBED_UUID: str = os.environ.get("SUPERSET_DASHBOARD_EMBED_UUID", "")

FRONTEND_ORIGIN: str = os.environ.get("FRONTEND_ORIGIN", "http://localhost:3000")
CACHE_TTL_SECONDS: int = int(os.environ.get("CACHE_TTL_SECONDS", "60"))

# Ký token phiên HUB (hub_auth.py) — đặt chuỗi ngẫu nhiên trong backend/.env
HUB_AUTH_SECRET: str = os.environ.get("HUB_AUTH_SECRET", "hub-dev-secret-doi-toi")

# APS (Autodesk Platform Services) — BIM Viewer tab 3D
APS_CLIENT_ID: str = os.environ.get("APS_CLIENT_ID", "")
APS_CLIENT_SECRET: str = os.environ.get("APS_CLIENT_SECRET", "")
APS_BUCKET_KEY: str = os.environ.get("APS_BUCKET_KEY", "ntc-hub-bim-models")
