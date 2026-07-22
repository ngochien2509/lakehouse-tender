# -*- coding: utf-8 -*-
"""check_trino.py — Tham do Trino cua lop: co nhung catalog / schema gi.
Noi qua HTTPS (chung chi tu ky => bo qua kiem tra), xac thuc Basic.
Chay:  docker compose exec spark python3 /opt/jobs/check_trino.py
       docker compose exec spark python3 /opt/jobs/check_trino.py "SHOW SCHEMAS FROM iceberg" """
import base64
import json
import os
import ssl
import sys
import time
import urllib.request

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE


def _hdr():
    u, p = os.environ.get("TRINO_USER", ""), os.environ.get("TRINO_PASSWORD", "")
    if not u:
        sys.exit("*** .env chua dien TRINO_USER / TRINO_PASSWORD")
    return {"X-Trino-User": u, "X-Trino-Source": "lakehouse-tender",
            "Authorization": "Basic " + base64.b64encode(f"{u}:{p}".encode()).decode()}


def truy_van(sql):
    h = _hdr()
    host = os.environ.get("TRINO_HOST", "192.168.26.3")
    port = os.environ.get("TRINO_PORT", "8443")
    req = urllib.request.Request(f"https://{host}:{port}/v1/statement",
                                 data=sql.encode("utf-8"), headers=h)
    j = json.loads(urllib.request.urlopen(req, timeout=30, context=CTX).read().decode())
    cols, rows = None, []
    while True:
        if j.get("error"):
            raise RuntimeError(j["error"].get("message"))
        if cols is None and j.get("columns"):
            cols = [c["name"] for c in j["columns"]]
        rows.extend(j.get("data") or [])
        nxt = j.get("nextUri")
        if not nxt:
            return cols, rows
        time.sleep(0.2)
        j = json.loads(urllib.request.urlopen(
            urllib.request.Request(nxt, headers=h), timeout=30, context=CTX).read().decode())


if __name__ == "__main__":
    if len(sys.argv) > 1:
        c, r = truy_van(" ".join(sys.argv[1:]))
        print(c)
        for x in r[:60]:
            print(" ", x)
    else:
        _, cats = truy_van("SHOW CATALOGS")
        ds = [c[0] for c in cats]
        print("CATALOG co san:", ds, "\n")
        for c in ds:
            try:
                _, sch = truy_van(f'SHOW SCHEMAS FROM "{c}"')
                print(f'  {c:16s} -> {[s[0] for s in sch]}')
            except Exception as ex:                       # noqa: BLE001
                print(f'  {c:16s} -> LOI: {str(ex)[:90]}')
