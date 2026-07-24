# -*- coding: utf-8 -*-
"""Tạo chart viz_type newtecons_barbreaks (plugin mức 3) trên dataset
v_kpi2_band_distribution và thêm vào dashboard 1 — idempotent theo slice_name."""
import json
import re

import requests

BASE = "http://localhost:8088"
SLICE_NAME = "② Phân bổ đơn giá — Newtecons BarBreaks"
X_SQL = "band_key || '. ' || band_label"

s = requests.Session()
html = s.get(f"{BASE}/login/").text
m = re.search(r'name="csrf_token"[^>]*value="([^"]+)"', html)
s.post(f"{BASE}/login/", data={"username": "admin", "password": "admin",
                               "csrf_token": m.group(1) if m else ""})
csrf = s.get(f"{BASE}/api/v1/security/csrf_token/",
             headers={"Accept": "application/json"}).json().get("result")
H = {"X-CSRFToken": csrf, "Content-Type": "application/json",
     "Referer": f"{BASE}/"}

# dataset v_kpi2_band_distribution
q = json.dumps({"filters": [{"col": "table_name", "opr": "eq",
                             "value": "v_kpi2_band_distribution"}]})
ds = s.get(f"{BASE}/api/v1/dataset/?q={q}", headers=H).json()["result"]
if not ds:
    raise SystemExit("FAIL: không thấy dataset v_kpi2_band_distribution")
ds_id = ds[0]["id"]

metric = {"expressionType": "SIMPLE", "column": {"column_name": "so_du_an"},
          "aggregate": "SUM", "label": "Số dự án"}
x_col = {"expressionType": "SQL", "label": "Khoảng giá (tr/m²)",
         "sqlExpression": X_SQL}
params = {
    "viz_type": "newtecons_barbreaks",
    "groupby": [x_col, "building_type"],
    "metrics": [metric],
    "adhoc_filters": [],
    "row_limit": 1000,
    "gradient": True,
    "auto_breaks": True,
    "show_values": True,
    "bar_max_width": 28,
}

q = json.dumps({"filters": [{"col": "slice_name", "opr": "eq", "value": SLICE_NAME}]})
found = s.get(f"{BASE}/api/v1/chart/?q={q}", headers=H).json().get("result", [])
payload = {
    "slice_name": SLICE_NAME,
    "viz_type": "newtecons_barbreaks",
    "datasource_id": ds_id,
    "datasource_type": "table",
    "params": json.dumps(params, ensure_ascii=False),
    "dashboards": [1],
}
if found:
    cid = found[0]["id"]
    r = s.put(f"{BASE}/api/v1/chart/{cid}", headers=H, json=payload)
else:
    r = s.post(f"{BASE}/api/v1/chart/", headers=H, json=payload)
    cid = r.json().get("id")
print("chart:", cid, r.status_code, r.text[:200] if r.status_code >= 400 else "OK")
print(f"Explore: {BASE}/explore/?slice_id={cid}")
