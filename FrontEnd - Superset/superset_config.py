import os

# ── Core ──────────────────────────────────────────────────────────────
SECRET_KEY = os.environ["SUPERSET_SECRET_KEY"]

SQLALCHEMY_DATABASE_URI = (
    f"postgresql+psycopg2://{os.environ['DATABASE_USER']}:{os.environ['DATABASE_PASSWORD']}"
    f"@{os.environ.get('DATABASE_HOST', 'superset-db')}:{os.environ.get('DATABASE_PORT', '5432')}"
    f"/{os.environ.get('DATABASE_DB', 'superset')}"
)

ENABLE_PROXY_FIX = True

# ── Embedded dashboards cho HUB (Next.js :3000) ───────────────────────
FEATURE_FLAGS = {"EMBEDDED_SUPERSET": True}
GUEST_ROLE_NAME = "Gamma"
GUEST_TOKEN_JWT_SECRET = os.environ.get("GUEST_TOKEN_JWT_SECRET", SECRET_KEY)
GUEST_TOKEN_JWT_EXP_SECONDS = 300

ENABLE_CORS = True
CORS_OPTIONS = {
    "supports_credentials": True,
    "allow_headers": ["*"],
    "resources": ["*"],
    # HUB mo qua LAN: origin http://<ip>:3000 (regex Flask-CORS ho tro)
    "origins": [
        os.environ.get("FRONTEND_ORIGIN", "http://localhost:3000"),
        r"http://[\w\.\-]+:3000",
    ],
}

# Dev-only: cho phep HUB iframe Superset (Talisman chan frame-ancestors)
TALISMAN_ENABLED = False
HTTP_HEADERS = {}

# Dev-only: anonymous doc theo quyen Gamma -> iframe ?standalone=3 khong can login,
# ne duoc loi "Guest user cannot modify chart payload" cua guest-token SDK
PUBLIC_ROLE_LIKE = "Gamma"

# Logo Newtecons tren header Superset (file mount qua docker-compose)
APP_ICON = "/static/assets/images/newtecons-logo.png"

# LUON LIGHT: may client bat OS dark lam embed toi om — ban 6.1 KHONG co
# THEME_SETTINGS; cach chinh chu (config.py:974): "To force a single theme
# on all users, set THEME_DARK = None" (yeu cau user 2026-07-24)
THEME_DARK = None

# ── CHART-2: Custom ECharts cho MOI chart trong Superset 6.1 ─────────
# Theme token ho tro echartsOptionsOverrides (global) va
# echartsOptionsOverridesByChartType (per viz_type) — merge vao option
# cua tung ECharts chart khi render (watermark + animation elasticOut).
THEME_DEFAULT = {
    "token": {
        "echartsOptionsOverrides": {
            "animationDuration": 900,
            "animationEasing": "elasticOut",
            "graphic": {
                "elements": [
                    {
                        "type": "text",
                        "right": 16,
                        "bottom": 8,
                        "z": 100,
                        "silent": True,
                        "style": {
                            "text": "NEWTECONS",
                            "font": "600 14px 'Space Grotesk', 'Inter', sans-serif",
                            "fill": "rgba(15, 23, 42, 0.10)",
                        },
                    }
                ]
            },
        },
        "echartsOptionsOverridesByChartType": {
            # Bar chart dong bo hieu ung voi HUB BarBreaks.tsx: palette gradient
            # doc (dinh dac -> chan 45%, mau HUB_SERIES) + truc gia tri moc nguyen.
            # LinearGradient dang JSON thuan nen merge vao option OK; label_colors
            # dashboard KHONG duoc set cho series bar (mau solid se de gradient).
            # LESSON 2026-07-23 (da thu — DUNG lap lai):
            # (1) "color" palette top-level KHONG an — Superset gan itemStyle.color
            #     tung series bang JS scheme, de palette.
            # (2) "series": [...] override THAY THE array (khong merge index-wise)
            #     → bar chart TRANG TRON. Gradient per-series trong Superset chi
            #     lam duoc bang custom viz plugin (muc 3).
            # → Mau series dung label_colors dashboard (muc 1, solid).
            # yAxis.minInterval=1 VERIFIED an (chart 3 yAxis category → bo qua).
            "echarts_timeseries_bar": {
                "barMaxWidth": 28,
                "yAxis": {"minInterval": 1},
            },
            # Callout ten tinh + so du an cho ban do VN (chart 5) — vi tri %
            # theo viewport; per-type graphic THAY graphic global nen kem lai
            # watermark. Data doi tinh/so → cap nhat text tai day.
            "country_map": {
                "graphic": {
                    "elements": [
                        {
                            "type": "text", "left": "62%", "top": "10%",
                            "z": 100, "silent": True,
                            "style": {
                                "text": "◄ Bắc Giang · 1 dự án",
                                "font": "600 12px 'Inter', sans-serif",
                                "fill": "#0E1526",
                            },
                        },
                        {
                            "type": "text", "left": "62%", "top": "16%",
                            "z": 100, "silent": True,
                            "style": {
                                "text": "◄ Bắc Ninh · 1 dự án",
                                "font": "600 12px 'Inter', sans-serif",
                                "fill": "#0E1526",
                            },
                        },
                        {
                            "type": "text", "left": "58%", "top": "76%",
                            "z": 100, "silent": True,
                            "style": {
                                "text": "◄ TP. Hồ Chí Minh · 2 dự án",
                                "font": "600 12px 'Inter', sans-serif",
                                "fill": "#0E1526",
                            },
                        },
                        {
                            "type": "text", "left": "58%", "top": "83%",
                            "z": 100, "silent": True,
                            "style": {
                                "text": "◄ Long An · 1 dự án",
                                "font": "600 12px 'Inter', sans-serif",
                                "fill": "#0E1526",
                            },
                        },
                        {
                            "type": "text", "right": 16, "bottom": 8,
                            "z": 100, "silent": True,
                            "style": {
                                "text": "NEWTECONS",
                                "font": "600 14px 'Space Grotesk', 'Inter', sans-serif",
                                "fill": "rgba(15, 23, 42, 0.10)",
                            },
                        },
                    ]
                },
            },
        },
    }
}

# ── Per-chart auth cho embedded HUB (Phase 2, 2026-07-24) ─────────────
# Backend HUB nhet claim user.chart_ids (allowlist slice id) vao payload
# guest token. UserSchema (PermissiveSchema unknown=EXCLUDE) strip field
# la khi load → dung GUEST_TOKEN_VALIDATOR_HOOK (hook chinh chu, nhan
# body SAU schema-load va mutate duoc) nhet lai tu request.json →
# claims["user"]["chart_ids"] nam trong JWT (GuestUser.guest_token giu
# nguyen claims — superset/security/guest_token.py:84).
def GUEST_TOKEN_VALIDATOR_HOOK(body):  # noqa: N802
    from flask import request

    try:
        raw = request.get_json(silent=True) or {}
        ids = (raw.get("user") or {}).get("chart_ids")
        if isinstance(ids, list):
            body["user"]["chart_ids"] = [int(i) for i in ids]
    except (TypeError, ValueError):
        pass
    return True


# Enforce server-side theo TUNG slice: guest chi query duoc chart trong
# allowlist — chan ca khi goi thang data API chu khong chi tren UI.
# RLS 1=0 per-dataset (backend HUB phat) van la lop data-level ben duoi.
from superset.security import SupersetSecurityManager  # noqa: E402


class NewteconsSecurityManager(SupersetSecurityManager):
    def raise_for_access(self, **kwargs):
        super().raise_for_access(**kwargs)
        query_context = kwargs.get("query_context")
        viz = kwargs.get("viz")
        if not (query_context or viz) or not self.is_guest_user():
            return
        from flask import g

        from superset.errors import ErrorLevel, SupersetError, SupersetErrorType
        from superset.exceptions import SupersetSecurityException

        form_data = (
            (query_context.form_data if query_context else viz.form_data) or {}
        )
        slice_id = form_data.get("slice_id") or form_data.get("parent_slice_id")
        token = getattr(g.user, "guest_token", None) or {}
        allowed = (token.get("user") or {}).get("chart_ids")
        if allowed is None or slice_id is None:
            # token khong mang claim (flow cu) / native filter → theo check goc
            return
        if slice_id not in allowed:
            raise SupersetSecurityException(
                SupersetError(
                    error_type=SupersetErrorType.DASHBOARD_SECURITY_ACCESS_ERROR,
                    message="Giới hạn quyền — Vui lòng liên hệ Admin "
                            "để cấp quyền xem chart này",
                    level=ErrorLevel.WARNING,
                )
            )


CUSTOM_SECURITY_MANAGER = NewteconsSecurityManager

# ── MCP service (built-in tu Superset 6.1) ────────────────────────────
# MCP_DEV_USERNAME bat buoc — service map request vao user nay
MCP_DEV_USERNAME = os.environ.get("MCP_DEV_USERNAME", "admin")
SUPERSET_WEBSERVER_ADDRESS = os.environ.get(
    "SUPERSET_WEBSERVER_ADDRESS", "http://superset:8088"
)
WEBDRIVER_BASEURL = SUPERSET_WEBSERVER_ADDRESS.rstrip("/") + "/"
