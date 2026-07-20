# -*- coding: utf-8 -*-
"""
fetch_source_graph.py — Landing CHINH THUC: tai 10 file nguon tu SharePoint lop
qua Microsoft Graph API (client-credentials do IT cap) -> data/raw/{boq,project_info}.

Cach dung (chay tu goc repo, secrets nam trong .env — KHONG commit):
  A. Lay toa do thu muc (lam 1 lan duy nhat):
     python fetch_source_graph.py --from-link '<sharing-link toi thu muc 0_Data mau>'
        -> in SP_DRIVE_ID + SP_FOLDER, dien vao .env
  B. Tai du lieu (moi lan can lam moi nguon):
     python fetch_source_graph.py
        -> tai 5 BOQ + 5 metadata ve data/raw, ky vong "XONG: 10 file"

  Cac che do chan doan (chi dung khi can dieu tra):
     --find-site [tukhoa]   tim site theo search (mac dinh "MINDX")
     --resolve <webUrl>     doi webUrl site -> SITE_ID chinh tac (khong qua search)
     --find-folder          liet ke tan mat cac drive + con o goc (can SP_SITE_ID)
"""
import base64
import os
import sys

import msal
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
GRAPH = "https://graph.microsoft.com/v1.0"
DST_BOQ = os.path.join(HERE, "data", "raw", "boq")
DST_META = os.path.join(HERE, "data", "raw", "project_info")
META_SUBFOLDER = "Thông tin dự án"          # ten thu muc con tren SharePoint


def load_env():
    env = {}
    with open(os.path.join(HERE, ".env"), encoding="utf-8-sig") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, _, v = line.partition("=")
                env[k.strip()] = v.strip()
    return env


def get_token(env):
    app = msal.ConfidentialClientApplication(
        env["GRAPH_CLIENT_ID"],
        authority="https://login.microsoftonline.com/" + env["GRAPH_TENANT_ID"],
        client_credential=env["GRAPH_CLIENT_SECRET"])
    r = app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])
    if "access_token" not in r:
        sys.exit(f"*** KHONG lay duoc token: {r.get('error')}: {r.get('error_description')}")
    return r["access_token"]


def gget(tok, url, **kw):
    r = requests.get(url, headers={"Authorization": "Bearer " + tok}, timeout=60, **kw)
    if r.status_code in (401, 403):
        sys.exit(f"*** {r.status_code} BI CHAN QUYEN tai {url}\n{r.text[:300]}\n"
                 "-> xin IT: Sites.Selected grant cho site lop, "
                 "hoac Sites.Read.All/Files.Read.All + admin consent")
    r.raise_for_status()
    return r


# ---------------------------------------------------------------- kham pha
def find_site(tok, q):
    data = gget(tok, GRAPH + "/sites", params={"search": q}).json().get("value", [])
    if not data:
        print(f"Khong site nao khop '{q}' — thu: python fetch_source_graph.py --find-site <tukhoa-khac>")
    for s in data:
        print(f"- {s.get('displayName')}\n    webUrl : {s.get('webUrl')}\n    SITE_ID: {s.get('id')}")


def resolve_site(tok, url):
    u = url.replace("https://", "").rstrip("/")
    host, _, path = u.partition("/")
    s = gget(tok, f"{GRAPH}/sites/{host}:/{path}").json()
    print(f"[site] {s.get('displayName')}  webUrl={s.get('webUrl')}")
    print(f"  SITE_ID: {s.get('id')}")


def from_link(tok, url):
    b = base64.urlsafe_b64encode(url.encode()).decode().rstrip("=")
    it = gget(tok, f"{GRAPH}/shares/u!{b}/driveItem").json()
    pr = it.get("parentReference", {})
    path = (pr.get("path", "") + "/" + it["name"]).split("root:/")[-1].lstrip("/")
    print(f"[item] {it['name']}  ({'folder' if 'folder' in it else 'file'})")
    print(f"  SP_DRIVE_ID = {pr.get('driveId')}")
    print(f"  SP_FOLDER   = {path}")


def find_folder(tok, env):
    sid = env.get("SP_SITE_ID")
    if not sid:
        sys.exit("*** .env chua dien SP_SITE_ID")
    site = gget(tok, f"{GRAPH}/sites/{sid}").json()
    print(f"[site] {site.get('displayName')}  webUrl={site.get('webUrl')}")
    for d in gget(tok, f"{GRAPH}/sites/{sid}/drives").json().get("value", []):
        print(f"[drive] {d['name']}  DRIVE_ID={d['id']}")
        kids = gget(tok, f"{GRAPH}/drives/{d['id']}/root/children").json().get("value", [])
        for k in kids:
            kind = "folder" if "folder" in k else "file"
            print(f"    [{kind}] {k['name']}")


# ---------------------------------------------------------------- tai file
def download(tok, env):
    did, folder = env.get("SP_DRIVE_ID"), env.get("SP_FOLDER")
    if not (did and folder):
        sys.exit("*** .env chua dien SP_DRIVE_ID / SP_FOLDER — chay --from-link truoc")
    os.makedirs(DST_BOQ, exist_ok=True)
    os.makedirs(DST_META, exist_ok=True)
    n = 0
    for src, dst in [(folder, DST_BOQ), (folder + "/" + META_SUBFOLDER, DST_META)]:
        items = gget(tok, f"{GRAPH}/drives/{did}/root:/{src}:/children").json().get("value", [])
        for it in items:
            if "file" not in it or not it["name"].lower().endswith(".xlsx"):
                continue
            data = gget(tok, f"{GRAPH}/drives/{did}/items/{it['id']}/content").content
            with open(os.path.join(dst, it["name"]), "wb") as f:
                f.write(data)
            n += 1
            print(f"  tai {it['name']} ({len(data):,} byte) -> {os.path.basename(dst)}")
    print(f"XONG: {n} file (ky vong 10)")


if __name__ == "__main__":
    e = load_env()
    t = get_token(e)
    print("[OK] Lay token thanh cong")
    if "--find-site" in sys.argv:
        find_site(t, sys.argv[-1] if sys.argv[-1] != "--find-site" else "MINDX")
    elif "--resolve" in sys.argv:
        resolve_site(t, sys.argv[-1])
    elif "--from-link" in sys.argv:
        from_link(t, sys.argv[-1])
    elif "--find-folder" in sys.argv:
        find_folder(t, e)
    else:
        download(t, e)
