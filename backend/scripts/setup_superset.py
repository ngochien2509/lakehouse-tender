"""SS-2 — Dung Superset assets: DB connection -> 4 datasets -> 4 charts -> dashboard
-> embedded UUID. Idempotent theo ten (tim truoc, tao sau).

Chay: python scripts/setup_superset.py   (Superset :8088 phai dang chay)
Sau do: dien UUID in ra vao backend/.env (SUPERSET_DASHBOARD_EMBED_UUID)
va frontend/.env.local (NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID).
"""
import json
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import config  # noqa: E402

BASE = config.SUPERSET_URL
DB_NAME = "Lakehouse Mirror"
SQLALCHEMY_URI = "postgresql+psycopg2://superset:superset@superset-db:5432/lakehouse"
DASHBOARD_TITLE = "Tra cứu đơn giá đấu thầu"
VIEWS = [
    "v_kpi1_projects_by_region",
    "v_kpi2_band_distribution",
    "v_kpi3_top_projects",
    "v_kpi4_avg_by_workgroup",
]


def login(client: httpx.Client) -> dict[str, str]:
    r = client.post(f"{BASE}/api/v1/security/login", json={
        "username": config.SUPERSET_USERNAME, "password": config.SUPERSET_PASSWORD,
        "provider": "db", "refresh": True})
    r.raise_for_status()
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    r2 = client.get(f"{BASE}/api/v1/security/csrf_token/", headers=h)
    r2.raise_for_status()
    h["X-CSRFToken"] = r2.json()["result"]
    h["Referer"] = BASE
    return h


def find(client, h, endpoint: str, key: str, value: str) -> int | None:
    r = client.get(f"{BASE}/api/v1/{endpoint}/",
                   params={"q": '(page_size:100)'}, headers=h)
    r.raise_for_status()
    for row in r.json().get("result", []):
        if row.get(key) == value:
            return row["id"]
    return None


def ensure_database(client, h) -> int:
    db_id = find(client, h, "database", "database_name", DB_NAME)
    if db_id:
        return db_id
    r = client.post(f"{BASE}/api/v1/database/", headers=h, json={
        "database_name": DB_NAME, "sqlalchemy_uri": SQLALCHEMY_URI,
        "expose_in_sqllab": True})
    r.raise_for_status()
    return r.json()["id"]


def ensure_dataset(client, h, db_id: int, view: str) -> int:
    ds_id = find(client, h, "dataset", "table_name", view)
    if ds_id:
        return ds_id
    r = client.post(f"{BASE}/api/v1/dataset/", headers=h, json={
        "database": db_id, "schema": "public", "table_name": view})
    r.raise_for_status()
    return r.json()["id"]


def ensure_dashboard(client, h) -> int:
    d_id = find(client, h, "dashboard", "dashboard_title", DASHBOARD_TITLE)
    if d_id:
        return d_id
    r = client.post(f"{BASE}/api/v1/dashboard/", headers=h, json={
        "dashboard_title": DASHBOARD_TITLE, "published": True})
    r.raise_for_status()
    return r.json()["id"]


def sum_metric(col: str, label: str) -> dict:
    return {"expressionType": "SIMPLE", "column": {"column_name": col},
            "aggregate": "SUM", "label": label}


def chart_specs(ds: dict[str, int]) -> list[dict]:
    return [
        {"slice_name": "① Số dự án theo vùng",
         "viz_type": "pie",
         "datasource_id": ds[VIEWS[0]],
         "params": {"groupby": ["region"],
                    "metric": sum_metric("so_du_an", "Số dự án"),
                    "adhoc_filters": [], "row_limit": 100,
                    "show_labels_threshold": 0, "donut": False,
                    "show_labels": True, "labels_outside": True,
                    "label_line": True, "label_type": "key_value"}},
        {"slice_name": "② Phân bổ khoảng đơn giá/m²",
         "viz_type": "echarts_timeseries_bar",
         "datasource_id": ds[VIEWS[1]],
         "params": {"x_axis": "band_label", "x_axis_sort_asc": True,
                    "groupby": ["building_type"],
                    "metrics": [sum_metric("so_du_an", "Số dự án")],
                    "adhoc_filters": [], "row_limit": 1000}},
        {"slice_name": "③ Top dự án đơn giá cao/thấp",
         "viz_type": "table",
         "datasource_id": ds[VIEWS[2]],
         "params": {"query_mode": "raw",
                    "all_columns": ["project_name", "building_type", "region",
                                    "don_gia_m2", "band_label", "chieu", "hang"],
                    "order_by_cols": [], "adhoc_filters": [], "row_limit": 200}},
        {"slice_name": "④ TB đơn giá/m² theo đầu mục lớn",
         "viz_type": "table",
         "datasource_id": ds[VIEWS[3]],
         "params": {"query_mode": "raw",
                    "all_columns": ["group_l1", "group_l2", "building_type",
                                    "don_gia_m2", "is_required"],
                    "order_by_cols": [], "adhoc_filters": [], "row_limit": 200}},
    ]


def ensure_chart(client, h, spec: dict, dash_id: int) -> int:
    c_id = find(client, h, "chart", "slice_name", spec["slice_name"])
    payload = {
        "slice_name": spec["slice_name"], "viz_type": spec["viz_type"],
        "datasource_id": spec["datasource_id"], "datasource_type": "table",
        "params": json.dumps(spec["params"], ensure_ascii=False),
        "dashboards": [dash_id],
    }
    if c_id:
        r = client.put(f"{BASE}/api/v1/chart/{c_id}", headers=h, json=payload)
        r.raise_for_status()
        return c_id
    r = client.post(f"{BASE}/api/v1/chart/", headers=h, json=payload)
    r.raise_for_status()
    return r.json()["id"]


def ensure_embedded(client, h, dash_id: int) -> str:
    r = client.get(f"{BASE}/api/v1/dashboard/{dash_id}/embedded", headers=h)
    if r.status_code == 200 and r.json().get("result"):
        return r.json()["result"]["uuid"]
    r = client.post(f"{BASE}/api/v1/dashboard/{dash_id}/embedded", headers=h,
                    json={"allowed_domains": []})
    r.raise_for_status()
    return r.json()["result"]["uuid"]


if __name__ == "__main__":
    with httpx.Client(timeout=30.0) as client:
        h = login(client)
        db_id = ensure_database(client, h)
        print(f"database   : {DB_NAME} (id={db_id})")
        ds = {v: ensure_dataset(client, h, db_id, v) for v in VIEWS}
        for v, i in ds.items():
            print(f"dataset    : {v} (id={i})")
        dash_id = ensure_dashboard(client, h)
        print(f"dashboard  : {DASHBOARD_TITLE} (id={dash_id})")
        for spec in chart_specs(ds):
            c = ensure_chart(client, h, spec, dash_id)
            print(f"chart      : {spec['slice_name']} (id={c})")
        uuid = ensure_embedded(client, h, dash_id)
        print(f"\nEMBED UUID : {uuid}")
        print(f"Dashboard  : {BASE}/superset/dashboard/{dash_id}/")
