# -*- coding: utf-8 -*-
"""
check_source_gate.py — GATE NGUON (quy trinh Su co 1): doi chieu 10 file data/raw
(tai qua Graph API) voi BAN CHOT 0_Data mau tren OneDrive (co so cua bo dap an).
  Lop 1: SHA256 trung  -> KHOP tuyet doi.
  Lop 2: hash lech     -> so TUNG O openpyxl (re-save/nhan bao mat lam hash doi
                          ma noi dung y nguyen — phai so o moi ket luan duoc).
PASS = du 10 file, moi file hash-khop hoac 0-o-lech. Exit 0/1.
Chay: PYTHONUTF8=1 python check_source_gate.py   (sau MOI lan chay landing)
"""
import hashlib
import itertools
import os
import sys

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
CHOT = r"D:\OneDrive - newtecons.vn\01_Work\03_Digital_Trans\01_Đề BTL DE\Đề bài gửi học viên\Tender\0_Data mẫu"
META = "Thông tin dự án"
PAIRS = [(os.path.join(HERE, "data", "raw", "boq"), CHOT),
         (os.path.join(HERE, "data", "raw", "project_info"), os.path.join(CHOT, META))]


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def cell_diff(p1, p2, limit=5):
    wb1 = openpyxl.load_workbook(p1, read_only=True, data_only=False)
    wb2 = openpyxl.load_workbook(p2, read_only=True, data_only=False)
    diffs = []
    if wb1.sheetnames != wb2.sheetnames:
        return [f"khac danh sach sheet: {wb1.sheetnames} vs {wb2.sheetnames}"]
    for name in wb1.sheetnames:
        rows = itertools.zip_longest(wb1[name].iter_rows(values_only=True),
                                     wb2[name].iter_rows(values_only=True))
        for i, (a, b) in enumerate(rows, 1):
            a, b = a or (), b or ()
            if a != b:
                for j, (x, y) in enumerate(itertools.zip_longest(a, b), 1):
                    if x != y:
                        diffs.append(f"{name}!R{i}C{j}: {x!r} vs {y!r}")
                        if len(diffs) >= limit:
                            wb1.close(); wb2.close()
                            return diffs + ["..."]
    wb1.close(); wb2.close()
    return diffs


def main():
    ok, n = True, 0
    for raw_dir, chot_dir in PAIRS:
        for fn in sorted(os.listdir(raw_dir)):
            if not fn.lower().endswith(".xlsx"):
                continue
            n += 1
            p_raw, p_chot = os.path.join(raw_dir, fn), os.path.join(chot_dir, fn)
            if not os.path.exists(p_chot):
                print(f"[THIEU] {fn} khong co trong ban chot"); ok = False; continue
            if sha256(p_raw) == sha256(p_chot):
                print(f"[HASH KHOP] {fn}")
                continue
            d = cell_diff(p_raw, p_chot)
            if d:
                ok = False
                print(f"[LECH NOI DUNG] {fn} — cac vi tri dau tien:")
                for x in d:
                    print("     ", x)
            else:
                print(f"[O KHOP] {fn} (hash lech chi do re-save/metadata — noi dung y nguyen)")
    print(f"\nTong: {n} file (ky vong 10)")
    print("GATE NGUON:", "PASS" if (ok and n == 10) else "FAIL")
    sys.exit(0 if (ok and n == 10) else 1)


if __name__ == "__main__":
    main()
