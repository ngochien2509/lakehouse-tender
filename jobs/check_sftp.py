# -*- coding: utf-8 -*-
"""check_sftp.py — Xac thuc SFTP Airflow lop + xem thu muc dat DAG (CHI DOC, khong ghi).
Chay: docker compose exec spark python3 /opt/jobs/check_sftp.py"""
import os
import sys

import paramiko

HOST = os.environ.get("AF_SFTP_HOST")
PORT = int(os.environ.get("AF_SFTP_PORT", "2222"))
USER = os.environ.get("AF_SFTP_USER")
PW = os.environ.get("AF_SFTP_PASSWORD")
if not all([HOST, USER, PW]):
    sys.exit("*** .env chua dien AF_SFTP_HOST / AF_SFTP_USER / AF_SFTP_PASSWORD")

t = paramiko.Transport((HOST, PORT))
t.connect(username=USER, password=PW)
sftp = paramiko.SFTPClient.from_transport(t)
print(f"[OK] Dang nhap SFTP {USER}@{HOST}:{PORT}\n")

print("Thu muc goc khi dang nhap:", sftp.getcwd() or "(mac dinh = home cua user)")
print("\n--- Noi dung thu muc home ---")
for f in sorted(sftp.listdir_attr("."), key=lambda x: x.filename):
    kind = "d" if (f.st_mode & 0o40000) else "-"
    print(f"  {kind} {f.filename}")

# thu tim thu muc 'dags' (noi Airflow doc DAG)
for path in (".", "dags", "/opt/airflow/dags", "/dags", "airflow/dags"):
    try:
        items = sftp.listdir(path)
        pys = [x for x in items if x.endswith(".py")]
        if pys or path != ".":
            print(f"\n--- {path} ({len(items)} muc, {len(pys)} file .py) ---")
            for x in sorted(items)[:30]:
                print("   ", x)
    except IOError:
        pass

sftp.close()
t.close()
print("\n[done] — day chinh la noi nap DAG cua lop")
