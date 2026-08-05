"""Trích element + mã NTC từ model đã dịch trên APS → JSON để nạp Supabase.

Đọc properties qua Model Derivative (KHÔNG cần ifcopenshell) — externalId
trùng 100% với GlobalId mà Autodesk Viewer trả khi click cấu kiện, nên
join viewer ↔ Supabase không lệch.

Chạy:  python scripts/aps_extract_elements.py [objectKey]
Ra:    scripts/out/bim_elements.json  (list dict: guid, name, category,
       ntc_bomon…ntc_vatlieu, ntc_code)
"""
import base64
import json
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
import os  # noqa: E402  (sau load_dotenv cho gọn script CLI)

CLIENT_ID = os.environ["APS_CLIENT_ID"]
CLIENT_SECRET = os.environ["APS_CLIENT_SECRET"]
BUCKET = os.environ.get("APS_BUCKET_KEY", "ntc-hub-bim-models")
BASE = "https://developer.api.autodesk.com"

# tên shared param trong IFC -> cột Supabase
NTC_MAP = {
    "NTC_BoMon": "ntc_bomon",
    "NTC_Khoi": "ntc_khoi",
    "NTC_ViTri": "ntc_vitri",
    "NTC_CauKien": "ntc_caukien",
    "NTC_VatLieu/CongTac": "ntc_vatlieu",
    "NTC_VatLieu": "ntc_vatlieu",
}
CODE_ORDER = ["ntc_bomon", "ntc_khoi", "ntc_vitri", "ntc_caukien", "ntc_vatlieu"]


def token() -> str:
    r = httpx.post(
        f"{BASE}/authentication/v2/token",
        auth=(CLIENT_ID, CLIENT_SECRET),
        data={"grant_type": "client_credentials", "scope": "data:read"},
        timeout=15.0,
    )
    r.raise_for_status()
    return r.json()["access_token"]


def main() -> None:
    object_key = sys.argv[1] if len(sys.argv) > 1 else "CC5-SLCC-S-COMBINE.ifc"
    object_id = f"urn:adsk.objects:os.object:{BUCKET}/{object_key}"
    urn = base64.urlsafe_b64encode(object_id.encode()).decode().rstrip("=")
    tok = token()
    headers = {"Authorization": f"Bearer {tok}"}

    meta = httpx.get(
        f"{BASE}/modelderivative/v2/designdata/{urn}/metadata",
        headers=headers, timeout=30.0,
    ).json()
    guids = [m["guid"] for m in meta["data"]["metadata"] if m.get("role") == "3d"]
    if not guids:
        raise SystemExit("Model chưa có view 3d trong metadata — kiểm tra manifest")

    # properties có thể trả 202 (đang build cache) → retry tới khi 200
    props_url = (
        f"{BASE}/modelderivative/v2/designdata/{urn}/metadata/{guids[0]}"
        "/properties?forceget=true"
    )
    for attempt in range(20):
        r = httpx.get(props_url, headers=headers, timeout=120.0)
        if r.status_code == 200:
            break
        print(f"  properties {r.status_code} — chờ build cache ({attempt + 1})…")
        time.sleep(6)
    r.raise_for_status()
    collection = r.json()["data"]["collection"]

    rows = []
    for obj in collection:
        guid = obj.get("externalId")
        if not guid:
            continue
        flat: dict[str, str] = {}
        category = ""
        for cat_name, props in (obj.get("properties") or {}).items():
            for k, v in props.items():
                if k in NTC_MAP and v not in (None, ""):
                    flat[NTC_MAP[k]] = str(v)
                if k == "Category" and v:
                    category = str(v)
        if not flat:
            continue  # node cấu trúc cây (storey/space…) không có mã NTC
        code = ("-".join(flat.get(c, "") for c in CODE_ORDER)
                if all(flat.get(c) for c in CODE_ORDER) else None)
        rows.append({
            "model_key": object_key,
            "ifc_guid": guid,
            "name": obj.get("name", ""),
            "category": category,
            **{c: flat.get(c) for c in CODE_ORDER},
            "ntc_code": code,
        })

    out = Path(__file__).resolve().parent / "out"
    out.mkdir(exist_ok=True)
    dest = out / "bim_elements.json"
    dest.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")

    codes = {r["ntc_code"] for r in rows if r["ntc_code"]}
    print(f"objects trong view: {len(collection)}")
    print(f"element có mã NTC : {len(rows)}")
    print(f"NTC_Code duy nhất : {len(codes)}")
    for c in sorted(codes)[:10]:
        print("  ", c)
    print(f"-> {dest}")


if __name__ == "__main__":
    main()
