"""Xác thực HUB — bảng hub_users trên Supabase (RPC hub_login/hub_profile).

Token phiên = HMAC-SHA256 tự ký (không thêm dependency): body b64(json{u,exp})
+ chữ ký. Secret từ env HUB_AUTH_SECRET (backend/.env).
"""
import base64
import hashlib
import hmac
import json
import time

import httpx
from fastapi import HTTPException

from . import config

TOKEN_TTL_SECONDS = 12 * 3600


def _sb_rpc(fn: str, payload: dict) -> list[dict]:
    r = httpx.post(
        f"{config.SUPABASE_URL}/rest/v1/rpc/{fn}",
        headers={
            "apikey": config.SUPABASE_KEY,
            "Authorization": f"Bearer {config.SUPABASE_KEY}",
            "Content-Type": "application/json",
        },
        json=payload,
        timeout=8.0,
    )
    r.raise_for_status()
    return r.json()


def login(username: str, password: str) -> dict:
    """Đăng nhập qua RPC hub_login — bảng khóa RLS, chỉ RPC đọc được hash."""
    try:
        rows = _sb_rpc("hub_login", {"p_username": username, "p_password": password})
    except httpx.HTTPError as e:
        raise HTTPException(503, f"Supabase không phản hồi: {e}") from e
    if not rows:
        raise HTTPException(401, "Sai tài khoản hoặc mật khẩu")
    return rows[0]


def profile(username: str) -> dict | None:
    """Đọc quyền MỚI NHẤT từ Supabase — chỉnh role/chart_ids trên đó ăn ngay
    lần cấp guest token kế tiếp (SDK refresh ~5 phút)."""
    try:
        rows = _sb_rpc("hub_profile", {"p_username": username})
    except httpx.HTTPError as e:
        raise HTTPException(503, f"Supabase không phản hồi: {e}") from e
    return rows[0] if rows else None


def _sign(body: str) -> str:
    return hmac.new(config.HUB_AUTH_SECRET.encode(), body.encode(),
                    hashlib.sha256).hexdigest()


def mint_token(username: str) -> str:
    body = base64.urlsafe_b64encode(
        json.dumps({"u": username, "exp": int(time.time()) + TOKEN_TTL_SECONDS})
        .encode()
    ).decode().rstrip("=")
    return f"{body}.{_sign(body)}"


def verify_token(token: str) -> str:
    try:
        body, sig = token.split(".", 1)
        if not hmac.compare_digest(sig, _sign(body)):
            raise ValueError("chữ ký sai")
        data = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if data["exp"] < time.time():
            raise ValueError("hết hạn")
        return str(data["u"])
    except (ValueError, KeyError, json.JSONDecodeError) as e:
        raise HTTPException(401, "Phiên đăng nhập không hợp lệ — đăng nhập lại") from e
