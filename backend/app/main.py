import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config, kpi_service
from .routes_aps import router as aps_router
from .routes_auth import router as auth_router
from .routes_kpi import router as kpi_router
from .routes_media import router as media_router
from .routes_superset import router as superset_router
from .supabase_client import cache

app = FastAPI(title="HUB Tra cứu Đơn giá — Engine", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[config.FRONTEND_ORIGIN],
    # HUB mo qua LAN: origin la http://<ip-may-chu>:3000 (moi may 1 hostname)
    allow_origin_regex=r"http://[A-Za-z0-9\.\-]+:3000",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(kpi_router)
app.include_router(superset_router)
app.include_router(media_router)
app.include_router(aps_router)


@app.get("/api/health")
def health():
    snap = cache.get()
    gate = kpi_service.gate(snap.projects, snap.workgroups)

    superset_status = "down"
    try:
        r = httpx.get(f"{config.SUPERSET_URL}/health", timeout=3.0)
        superset_status = "ok" if r.status_code == 200 else "degraded"
    except httpx.HTTPError:
        pass

    passed = sum(1 for g in gate if g["passed"])
    return {
        "status": "ok" if snap.status == "ok" and passed == len(gate) else "degraded",
        "supabase": snap.status,
        "superset": superset_status,
        "published_at": snap.published_at,
        "gate": gate,
        "gate_summary": f"{passed}/{len(gate)} PASS",
    }


@app.get("/api/mirror")
def mirror():
    """Trang thai mirror tang publish Supabase — nguon cho tab
    'Mirror du lieu Supabase' duoi Pipeline du lieu tren HUB."""
    snap = cache.get()
    return {
        "source": "Supabase publish layer — REST, RLS anon read-only",
        "published_at": snap.published_at,
        "status": snap.status,
        "sync_mode": "Spark JDBC overwrite + verify tung o + re-grant RLS "
                     "(sync_supabase.py)",
        "tables": [
            {"table": "p_agg_project", "rows": len(snap.projects),
             "desc": "Tổng hợp theo dự án — nguồn KPI ①③ + bản đồ"},
            {"table": "p_agg_proj_wg", "rows": len(snap.workgroups),
             "desc": "Dự án × đầu mục — nguồn KPI ②④ + stack line"},
        ],
    }
