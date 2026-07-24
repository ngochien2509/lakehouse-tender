"""Đổi chart ③ (id=3) table → ECharts bar: cao→thấp, màu theo miền, filter CAO."""
import json
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import config  # noqa: E402

BASE = config.SUPERSET_URL

with httpx.Client(timeout=30.0) as c:
    r = c.post(f"{BASE}/api/v1/security/login", json={
        "username": config.SUPERSET_USERNAME, "password": config.SUPERSET_PASSWORD,
        "provider": "db", "refresh": True})
    r.raise_for_status()
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    r = c.get(f"{BASE}/api/v1/security/csrf_token/", headers=h)
    h["X-CSRFToken"] = r.json()["result"]
    h["Referer"] = BASE

    r = c.get(f"{BASE}/api/v1/chart/", headers=h)
    charts = {row["slice_name"]: row["id"] for row in r.json().get("result", [])}
    print("Charts hiện có:", charts)
    cid = next((i for n, i in charts.items() if "Top dự án" in n), None)
    if cid is None:
        sys.exit("*** Không tìm thấy chart Top dự án")

    params = {
        "x_axis": "project_name",
        "x_axis_sort": "Đơn giá",
        "x_axis_sort_asc": False,
        "metrics": [{"expressionType": "SIMPLE",
                     "column": {"column_name": "don_gia_m2"},
                     "aggregate": "MAX", "label": "Đơn giá"}],
        "groupby": ["region"],
        "adhoc_filters": [{"expressionType": "SQL", "clause": "WHERE",
                           "sqlExpression": "chieu = 'CAO'"}],
        "row_limit": 100,
        "show_value": True,
        "y_axis_title": "triệu VND/m²",
        "y_axis_title_margin": 30,
    }
    r = c.put(f"{BASE}/api/v1/chart/{cid}", headers=h, json={
        "viz_type": "echarts_timeseries_bar",
        "datasource_id": 3, "datasource_type": "table",
        "params": json.dumps(params, ensure_ascii=False),
    })
    r.raise_for_status()
    print("OK — chart 3 -> echarts_timeseries_bar (cao→thấp, màu theo miền)")
