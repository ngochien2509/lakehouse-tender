from fastapi import APIRouter, HTTPException, Query, Response

from . import kpi_service
from .supabase_client import cache

router = APIRouter(prefix="/api", tags=["kpi"])


def _snapshot(response: Response):
    snap = cache.get()
    if snap.status != "ok":
        response.headers["X-Data-Status"] = "degraded"
    return snap


@router.get("/kpi/{n}")
def get_kpi(n: int, response: Response,
            building_type: str | None = Query(None),
            region: str | None = Query(None)):
    snap = _snapshot(response)
    if n == 1:
        rows = kpi_service.kpi1_projects_by_region(snap.projects)
    elif n == 2:
        rows = kpi_service.kpi2_band_distribution(snap.projects, building_type, region)
    elif n == 3:
        rows = kpi_service.kpi3_top_projects(snap.projects, building_type)
    elif n == 4:
        rows = kpi_service.kpi4_avg_by_workgroup(snap.projects, snap.workgroups,
                                                 building_type)
    else:
        raise HTTPException(status_code=422, detail="kpi phải là 1..4")
    return {
        "kpi": n,
        "rows": rows,
        "published_at": snap.published_at,
        "data_status": snap.status,
    }


@router.get("/published-at")
def published_at(response: Response):
    snap = _snapshot(response)
    return {"published_at": snap.published_at, "data_status": snap.status}
