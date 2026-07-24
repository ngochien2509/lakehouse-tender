"""Đăng nhập HUB — xác thực bảng hub_users trên Supabase.

Quyền per-chart chỉnh TRỰC TIẾP trên Supabase (cột role + chart_ids):
role=admin thấy hết; chuyen_vien chỉ thấy slice id trong chart_ids.
"""
from fastapi import APIRouter
from pydantic import BaseModel

from . import hub_auth

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginBody(BaseModel):
    username: str
    password: str


@router.post("/login")
def login(body: LoginBody):
    prof = hub_auth.login(body.username.strip(), body.password)
    return {"token": hub_auth.mint_token(prof["username"]), "user": prof}
