"""Guest token PER-USER cho @superset-ui/embedded-sdk — phân quyền từng chart
trong 1 dashboard duy nhất (không đổi layout).

- Instance Superset này BỎ QUA JWT Bearer (mọi request Bearer chạy quyền
  Public) → phải login SESSION form + CSRF để gọi /api/v1/security/guest_token/.
- Phase 1: chart KHÔNG được xem → rls {"dataset": <ds>, "clause": "1=0"}
  (mỗi chart đã tách 1 dataset riêng) → chart hiện trống, vị trí giữ nguyên.
- Phase 2: claim user.chart_ids trong JWT để NewteconsSecurityManager
  (superset_config.py) chặn thẳng theo slice_id ở tầng API.
"""
import re

import httpx
from fastapi import APIRouter, Header, HTTPException

from . import config, hub_auth

router = APIRouter(prefix="/api/superset", tags=["superset"])

# slice id -> dataset id. Đã tách dataset chung (2026-07-24):
# chart 3 → v_kpi3_finance (6), chart 7 → v_kpi4_stackline (7)
# để RLS 1=0 chặn đúng TỪNG chart không vạ lây chart cùng nguồn.
CHART_DATASET = {1: 3, 2: 2, 3: 6, 4: 4, 5: 5, 7: 7}
ALL_CHARTS = sorted(CHART_DATASET)


def _session_login(client: httpx.Client) -> dict[str, str]:
    html = client.get(f"{config.SUPERSET_URL}/login/", timeout=8.0).text
    m = re.search(r'name="csrf_token"[^>]*value="([^"]+)"', html)
    if not m:
        raise HTTPException(503, "Trang login Superset không có csrf_token")
    client.post(f"{config.SUPERSET_URL}/login/", data={
        "username": config.SUPERSET_USERNAME,
        "password": config.SUPERSET_PASSWORD,
        "csrf_token": m.group(1),
    }, timeout=8.0)
    csrf = client.get(
        f"{config.SUPERSET_URL}/api/v1/security/csrf_token/",
        headers={"Accept": "application/json"}, timeout=8.0,
    ).json()["result"]
    return {"X-CSRFToken": csrf, "Content-Type": "application/json",
            "Referer": f"{config.SUPERSET_URL}/"}


@router.get("/guest-token")
def guest_token(dashboard_uuid: str | None = None,
                authorization: str | None = Header(default=None)):
    uuid = dashboard_uuid or config.SUPERSET_DASHBOARD_EMBED_UUID
    if not uuid:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình SUPERSET_DASHBOARD_EMBED_UUID — chạy "
                   "backend/scripts/setup_superset.py (SS-2) rồi điền backend/.env",
        )
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Thiếu HUB token — đăng nhập lại")
    username = hub_auth.verify_token(authorization.split(" ", 1)[1])
    prof = hub_auth.profile(username)
    if not prof:
        raise HTTPException(401, "Tài khoản không còn tồn tại")

    if prof["role"] == "admin":
        allowed = ALL_CHARTS
    else:
        granted = set(prof.get("chart_ids") or [])
        allowed = [c for c in ALL_CHARTS if c in granted]
    rls = [{"dataset": CHART_DATASET[c], "clause": "1=0"}
           for c in ALL_CHARTS if c not in allowed]

    try:
        with httpx.Client() as client:
            headers = _session_login(client)
            r = client.post(
                f"{config.SUPERSET_URL}/api/v1/security/guest_token/",
                headers=headers,
                json={
                    "user": {
                        "username": username,
                        "first_name": prof.get("display_name") or username,
                        "last_name": "HUB",
                        # Phase 2 — UserSchema đã patch thêm field này
                        # (superset_config.py) nên claim đi vào JWT
                        "chart_ids": allowed,
                    },
                    "resources": [{"type": "dashboard", "id": uuid}],
                    "rls": rls,
                },
                timeout=8.0,
            )
            r.raise_for_status()
            return {"token": r.json()["token"],
                    "superset_url": config.SUPERSET_URL,
                    "dashboard_uuid": uuid,
                    "allowed_charts": allowed}
    except httpx.HTTPError as e:
        raise HTTPException(status_code=503,
                            detail=f"Superset không phản hồi: {e}") from e
