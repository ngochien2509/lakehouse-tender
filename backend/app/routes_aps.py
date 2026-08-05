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

# Mạng ra developer.api.autodesk.com hay rớt gói SYN ĐẦU TIÊN (đo được: lần
# cold ~7-12s hoặc timeout hẳn, các lần sau ~0.05s). Timeout 10s + không retry
# làm mọi lần gọi nguội trả 503. Retry ở tầng transport (httpcore tự thử lại
# khi lỗi lúc DỰNG kết nối) + nới connect timeout.
_TIMEOUT = httpx.Timeout(30.0, connect=15.0)


def _client() -> httpx.Client:
    return httpx.Client(transport=httpx.HTTPTransport(retries=3), timeout=_TIMEOUT)


# scope -> (token, epoch hết hạn). Token APS sống ~1h, cache lại đỡ round-trip.
_token_cache: dict[str, tuple[str, float]] = {}

# Danh sách object trong bucket chỉ đổi khi có người chạy scripts/aps_upload.py,
# nên cache 10 phút: trên mạng chập chờn, MỘT lần gọi lọt là viewer dùng được
# cả buổi thay vì bốc thăm lại mỗi lần mở tab BIM.
_MODELS_TTL = 600.0
_models_cache: tuple[dict, float] | None = None


def aps_token(scope: str) -> str:
    cached = _token_cache.get(scope)
    if cached and cached[1] > time.time() + 60:
        return cached[0]
    if not config.APS_CLIENT_ID or not config.APS_CLIENT_SECRET:
        raise HTTPException(503, "Chưa cấu hình APS_CLIENT_ID/SECRET trong backend/.env")
    try:
        with _client() as c:
            r = c.post(
                AUTH_URL,
                auth=(config.APS_CLIENT_ID, config.APS_CLIENT_SECRET),
                data={"grant_type": "client_credentials", "scope": scope},
            )
        r.raise_for_status()
    except httpx.HTTPError as e:
        # Mạng rớt giữa chừng: token cũ chưa hết hạn thật vẫn dùng được
        # (nhánh trên chỉ bỏ qua nó vì còn dưới 60s dự phòng).
        if cached and cached[1] > time.time():
            return cached[0]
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
    global _models_cache
    _require_hub_user(authorization)
    if _models_cache and _models_cache[1] > time.time():
        return _models_cache[0]
    token = aps_token("bucket:read data:read")
    try:
        with _client() as c:
            r = c.get(
                f"{OSS_URL}/buckets/{config.APS_BUCKET_KEY}/objects",
                headers={"Authorization": f"Bearer {token}"},
            )
        r.raise_for_status()
    except httpx.HTTPError as e:
        # Mạng rớt nhưng đã từng lấy được: trả bản cũ còn hơn chặn viewer.
        if _models_cache:
            return _models_cache[0]
        raise HTTPException(503, f"APS OSS không phản hồi: {e}") from e
    items = [
        {
            "name": o["objectKey"],
            "size": o.get("size"),
            "urn": base64.urlsafe_b64encode(o["objectId"].encode()).decode().rstrip("="),
        }
        for o in r.json().get("items", [])
    ]
    payload = {"bucket": config.APS_BUCKET_KEY, "models": items}
    _models_cache = (payload, time.time() + _MODELS_TTL)
    return payload
