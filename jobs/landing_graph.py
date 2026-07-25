# -*- coding: utf-8 -*-
"""landing_graph.py — LANDING: keo BOQ + metadata moi nhat tu SharePoint lop qua Microsoft
Graph API -> RAW_DIR/{boq,project_info}. Chay dau DAG, TRUOC Bronze.

Chi dung 'requests' (client-credentials = 1 POST, khong can 'msal').
Creds doc tu file GRAPH_ENV_FILE (KEY=VALUE, khong nam trong repo) hoac tu os.environ:
  GRAPH_CLIENT_ID, GRAPH_CLIENT_SECRET, GRAPH_TENANT_ID, SP_DRIVE_ID, SP_FOLDER
Ghi vao RAW_DIR (mac dinh /opt/data/raw).

THEM DU AN MOI: IT bo BOQ vao SP_FOLDER + metadata vao subfolder 'Thong tin du an' tren
SharePoint -> landing TU tai ve. (Van phai dang ky 1 dong trong jobs/projects.py de Silver gan nhan.)"""
import os
import sys

import requests

GRAPH = "https://graph.microsoft.com/v1.0"
META_SUBFOLDER = "Thông tin dự án"          # ten thu muc con tren SharePoint
KEYS = ("GRAPH_CLIENT_ID", "GRAPH_CLIENT_SECRET", "GRAPH_TENANT_ID", "SP_DRIVE_ID", "SP_FOLDER")


def load_creds():
    """Uu tien file GRAPH_ENV_FILE (python parse => gia tri co the co dau cach),
    bo sung tu os.environ neu thieu."""
    creds = {}
    f = os.environ.get("GRAPH_ENV_FILE")
    if f and os.path.exists(f):
        with open(f, encoding="utf-8-sig") as fh:
            for line in fh:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, _, v = line.partition("=")
                    creds[k.strip()] = v.strip()
    for k in KEYS:
        creds.setdefault(k, os.environ.get(k, ""))
    thieu = [k for k in KEYS if not creds.get(k)]
    if thieu:
        sys.exit(f"*** thieu creds: {thieu} (kiem GRAPH_ENV_FILE / env)")
    return creds


def get_token(c):
    url = f"https://login.microsoftonline.com/{c['GRAPH_TENANT_ID']}/oauth2/v2.0/token"
    r = requests.post(url, data={
        "client_id": c["GRAPH_CLIENT_ID"],
        "client_secret": c["GRAPH_CLIENT_SECRET"],
        "scope": "https://graph.microsoft.com/.default",
        "grant_type": "client_credentials"}, timeout=60)
    r.raise_for_status()
    tok = r.json().get("access_token")
    if not tok:
        sys.exit("*** khong lay duoc token: " + r.text[:300])
    return tok


def gget(tok, url):
    r = requests.get(url, headers={"Authorization": "Bearer " + tok}, timeout=120)
    if r.status_code in (401, 403):
        sys.exit(f"*** {r.status_code} BI CHAN QUYEN tai {url}\n{r.text[:300]}")
    r.raise_for_status()
    return r


def main():
    c = load_creds()
    raw = os.environ.get("RAW_DIR", "/opt/data/raw")
    dst_boq = os.path.join(raw, "boq")
    dst_meta = os.path.join(raw, "project_info")
    os.makedirs(dst_boq, exist_ok=True)
    os.makedirs(dst_meta, exist_ok=True)
    did, folder = c["SP_DRIVE_ID"], c["SP_FOLDER"]
    tok = get_token(c)
    print("[OK] Lay token Graph thanh cong")
    n = 0
    for src, dst in [(folder, dst_boq), (folder + "/" + META_SUBFOLDER, dst_meta)]:
        items = gget(tok, f"{GRAPH}/drives/{did}/root:/{src}:/children").json().get("value", [])
        sp_names = set()
        for it in items:
            if "file" not in it or not it["name"].lower().endswith(".xlsx"):
                continue
            sp_names.add(it["name"])
            data = gget(tok, f"{GRAPH}/drives/{did}/items/{it['id']}/content").content
            with open(os.path.join(dst, it["name"]), "wb") as fh:
                fh.write(data)
            n += 1
            print(f"  tai {it['name']} ({len(data):,} byte) -> {os.path.basename(dst)}")
        # MIRROR: xoa file .xlsx cu trong dst khong con tren SharePoint
        # => bo file khoi SharePoint -> data/raw tu bot -> Bronze thay dung so du an
        for old in os.listdir(dst):
            if old.lower().endswith(".xlsx") and old not in sp_names:
                os.remove(os.path.join(dst, old))
                print(f"  [xoa] {old} (khong con tren SharePoint) <- {os.path.basename(dst)}")
    print(f"XONG LANDING: {n} file tu SharePoint -> {raw}")
    if n == 0:
        sys.exit("*** 0 file tai ve — kiem SP_FOLDER / quyen Graph")


if __name__ == "__main__":
    main()
