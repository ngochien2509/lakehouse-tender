"""Media Studio (MEDIA-STUDIO-SPEC.md) — build prompt data-driven.

Generate THẬT chạy qua Higgsfield MCP (OAuth nằm trong Claude Code session, backend
không giữ token) — endpoint generate trả 501 kèm hướng dẫn, đúng approval-gate.
"""
from fastapi import APIRouter, HTTPException, Query

from . import kpi_service
from .supabase_client import cache

router = APIRouter(prefix="/api/media", tags=["media"])

IMAGE_TEMPLATE = """Poster dữ liệu phong cách cinematic cho dashboard "Tra cứu Đơn giá Đấu thầu" Newtecons.
Bối cảnh: bản đồ Việt Nam cách điệu bằng ánh sáng trên nền đen trung tính (#0A0C12),
cân bằng hai tông: xanh hoàng gia (#0B4FD9) và hổ phách (#F5B31A), điểm sáng cyan (#41C0F2),
phong cách data-visualization art hiện đại.
Thể hiện trừu tượng: {n_bac} cụm tháp sáng phía Bắc, {n_trung} miền Trung, {n_nam} cụm phía Nam;
dải đơn giá {min_dgm2}–{max_dgm2} triệu/m² thể hiện bằng cột sáng cao thấp.
Không chữ, không logo, không người. Tỷ lệ 16:9, chất lượng cao."""

VIDEO_TEMPLATE = """Video nền ambient một shot liên tục cho hero dashboard: camera bay chậm qua bản đồ Việt Nam
cách điệu bằng hạt sáng trên nền đen trung tính (#0A0C12); {tong} cột sáng mọc lên theo 3 cụm vùng
(Bắc {n_bac}, Trung {n_trung}, Nam {n_nam}), phối xanh #0B4FD9 với amber #F5B31A, điểm sáng cyan #41C0F2,
particle tối giản. Chuyển động chậm, ổn định, loop được, 8–12 giây, 16:9.
Không chữ, không logo, không người, không cắt cảnh."""


def _fill(kind: str) -> dict:
    snap = cache.get()
    k1 = {r["region"]: r["so_du_an"]
          for r in kpi_service.kpi1_projects_by_region(snap.projects)}
    dgm2 = [p["don_gia_m2"] for p in snap.projects if p.get("don_gia_m2") is not None]
    ctx = {
        "n_bac": k1.get("Bắc", 0), "n_trung": k1.get("Trung", 0),
        "n_nam": k1.get("Nam", 0), "tong": sum(k1.values()),
        "min_dgm2": round(min(dgm2), 2) if dgm2 else 0,
        "max_dgm2": round(max(dgm2), 2) if dgm2 else 0,
    }
    template = IMAGE_TEMPLATE if kind == "image" else VIDEO_TEMPLATE
    return {
        "kind": kind,
        "prompt": template.format(**ctx),
        "data_snapshot": ctx,
        "published_at": snap.published_at,
        "data_status": snap.status,
    }


@router.get("/prompt-preview")
def prompt_preview(kind: str = Query("image", pattern="^(image|video)$")):
    return _fill(kind)


@router.post("/generate")
def generate():
    raise HTTPException(
        status_code=501,
        detail="Generate chạy qua Higgsfield MCP trong phiên Claude Code (đã OAuth). "
               "Copy prompt từ /api/media/prompt-preview, yêu cầu Claude generate, "
               "lưu kết quả vào frontend/public/media/.",
    )
