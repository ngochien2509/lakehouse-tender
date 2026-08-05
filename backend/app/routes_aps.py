"""APS (Autodesk Platform Services) — BIM Viewer 3D trong HUB.

- /api/aps/token  : access token scope 'viewables:read' cho Autodesk Viewer JS
  phía trình duyệt (guard bằng HUB token như /api/superset/guest-token).
- /api/aps/models : danh sách model trong bucket + URN base64url để LoadDocument.

Upload IFC mới + dịch SVF2: backend/scripts/aps_upload.py.
Trích element + mã NTC vào Supabase: backend/scripts/aps_extract_elements.py.
"""
import base64
import time

import httpx
from fastapi import APIRouter, Header, HTTPException

from . import config, hub_auth

router = APIRouter(prefix="/api/aps", tags=["aps"])

AUTH_URL = "https://developer.api.autodesk.com/authentication/v2/token"
OSS_URL = "https://developer.api.autodesk.com/oss/v2"

# scope -> (token, epoch hết hạn). Token APS sống ~1h, cache lại đỡ round-trip.
_token_cache: dict[str, tuple[str, float]] = {}


def aps_token(scope: str) -> str:
    cached = _token_cache.get(scope)
    if cached and cached[1] > time.time() + 60:
        return cached[0]
    if not config.APS_CLIENT_ID or not config.APS_CLIENT_SECRET:
        raise HTTPException(503, "Chưa cấu hình APS_CLIENT_ID/SECRET trong backend/.env")
    try:
        r = httpx.post(
            AUTH_URL,
            auth=(config.APS_CLIENT_ID, config.APS_CLIENT_SECRET),
            data={"grant_type": "client_credentials", "scope": scope},
            timeout=10.0,
        )
        r.raise_for_status()
    except httpx.HTTPError as e:
        raise HTTPException(503, f"APS auth không phản hồi: {e}") from e
    body = r.json()
    _token_cache[scope] = (body["access_token"], time.time() + body["expires_in"])
    return body["access_token"]


def _require_hub_user(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Thiếu HUB token — đăng nhập lại")
    username = hub_auth.verify_token(authorization.split(" ", 1)[1])
    if not hub_auth.profile(username):
        raise HTTPException(401, "Tài khoản không còn tồn tại")
    return username


@router.get("/token")
def viewer_token(authorization: str | None = Header(default=None)):
    """Token CHỈ-ĐỌC cho Autodesk Viewer — không bao giờ trả secret về client."""
    _require_hub_user(authorization)
    token = aps_token("viewables:read")
    expires_in = int(_token_cache["viewables:read"][1] - time.time())
    return {"access_token": token, "expires_in": expires_in}


@router.get("/models")
def models(authorization: str | None = Header(default=None)):
    """Model trong bucket + URN base64url (Viewer.Document.load cần 'urn:<urn>')."""
    _require_hub_user(authorization)
    token = aps_token("bucket:read data:read")
    try:
        r = httpx.get(
            f"{OSS_URL}/buckets/{config.APS_BUCKET_KEY}/objects",
            headers={"Authorization": f"Bearer {token}"},
            timeout=10.0,
        )
        r.raise_for_status()
    except httpx.HTTPError as e:
        raise HTTPException(503, f"APS OSS không phản hồi: {e}") from e
    items = [
        {
            "name": o["objectKey"],
            "size": o.get("size"),
            "urn": base64.urlsafe_b64encode(o["objectId"].encode()).decode().rstrip("="),
        }
        for o in r.json().get("items", [])
    ]
    return {"bucket": config.APS_BUCKET_KEY, "models": items}
