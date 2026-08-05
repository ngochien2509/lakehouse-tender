"""Upload + dịch IFC lên APS trong 1 LỆNH: tạo bucket (idempotent) → signed-S3
upload → job SVF2 → poll manifest tới success. Sau đó tab BIM 3D trên HUB tự
load model đầu tiên trong bucket.

Chạy:
    cd backend
    python scripts/aps_upload.py                       # mặc định model CC5 trong 3DMODEL
    python scripts/aps_upload.py <duong-dan-ifc>       # model khác
    python scripts/aps_upload.py <ifc> <object_key>    # đặt tên object khác

Cần backend/.env có APS_CLIENT_ID / APS_CLIENT_SECRET / APS_BUCKET_KEY.
Sau khi xong, chạy tiếp:  python scripts/aps_extract_elements.py <object_key>
"""
import base64
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

CLIENT_ID = os.environ.get("APS_CLIENT_ID", "")
CLIENT_SECRET = os.environ.get("APS_CLIENT_SECRET", "")
BUCKET = os.environ.get("APS_BUCKET_KEY", "ntc-hub-bim-models")
BASE = "https://developer.api.autodesk.com"
DEFAULT_IFC = Path(__file__).resolve().parent.parent.parent / "3DMODEL" / "CC5-SLCC-S-COMBINE.ifc"


def token(scope: str) -> str:
    if not CLIENT_ID or not CLIENT_SECRET:
        raise SystemExit("Thiếu APS_CLIENT_ID / APS_CLIENT_SECRET trong backend/.env")
    r = httpx.post(
        f"{BASE}/authentication/v2/token",
        auth=(CLIENT_ID, CLIENT_SECRET),
        data={"grant_type": "client_credentials", "scope": scope},
        timeout=15.0,
    )
    r.raise_for_status()
    return r.json()["access_token"]


def ensure_bucket(tok: str) -> None:
    r = httpx.post(
        f"{BASE}/oss/v2/buckets",
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"},
        json={"bucketKey": BUCKET, "policyKey": "persistent"},
        timeout=15.0,
    )
    if r.status_code in (200, 409):  # 409 = đã tồn tại
        print(f"bucket   : {BUCKET} ({'đã có' if r.status_code == 409 else 'tạo mới'})")
    else:
        r.raise_for_status()


def upload(tok: str, ifc_path: Path, object_key: str) -> str:
    h = {"Authorization": f"Bearer {tok}"}
    sign = httpx.get(
        f"{BASE}/oss/v2/buckets/{BUCKET}/objects/{object_key}/signeds3upload?parts=1",
        headers=h, timeout=30.0,
    ).json()
    url, upload_key = sign["urls"][0], sign["uploadKey"]
    data = ifc_path.read_bytes()
    put = httpx.put(url, content=data, timeout=300.0)
    put.raise_for_status()
    fin = httpx.post(
        f"{BASE}/oss/v2/buckets/{BUCKET}/objects/{object_key}/signeds3upload",
        headers={**h, "Content-Type": "application/json"},
        json={"uploadKey": upload_key},
        timeout=60.0,
    )
    fin.raise_for_status()
    object_id = fin.json()["objectId"]
    print(f"upload   : {object_key} ({len(data) / 1048576:.1f} MB) OK")
    return object_id


def translate(tok: str, object_id: str) -> str:
    urn = base64.urlsafe_b64encode(object_id.encode()).decode().rstrip("=")
    r = httpx.post(
        f"{BASE}/modelderivative/v2/designdata/job",
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"},
        json={"input": {"urn": urn},
              "output": {"formats": [{"type": "svf2", "views": ["2d", "3d"]}]}},
        timeout=30.0,
    )
    r.raise_for_status()
    print("dịch SVF2: job nhận (0.5 Flex token) — poll manifest…")
    for i in range(40):
        m = httpx.get(
            f"{BASE}/modelderivative/v2/designdata/{urn}/manifest",
            headers={"Authorization": f"Bearer {tok}"}, timeout=30.0,
        ).json()
        st, pr = m.get("status", "?"), m.get("progress", "")
        print(f"  [{i + 1:>2}] {st} {pr}")
        if st == "success":
            return urn
        if st in ("failed", "timeout"):
            raise SystemExit(f"Dịch model LỖI: status={st}")
        time.sleep(15)
    raise SystemExit("Quá thời gian chờ dịch (10 phút) — kiểm tra lại trên APS")


def main() -> None:
    ifc_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_IFC
    object_key = sys.argv[2] if len(sys.argv) > 2 else ifc_path.name
    if not ifc_path.exists():
        raise SystemExit(f"Không thấy file IFC: {ifc_path}")

    tok = token("data:read data:write data:create bucket:create bucket:read")
    ensure_bucket(tok)
    object_id = upload(tok, ifc_path, object_key)
    translate(tok, object_id)
    print(f"\n✅ XONG. Tab BIM 3D trên HUB sẽ load '{object_key}'.")
    print(f"   Trích element + mã NTC: python scripts/aps_extract_elements.py {object_key}")


if __name__ == "__main__":
    main()
