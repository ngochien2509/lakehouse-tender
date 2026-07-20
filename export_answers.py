# -*- coding: utf-8 -*-
"""
export_answers.py — Xuat BO DAP AN DOI SOAT vao answers/ (chay 1 lan khi dung repo).
Nguon (OneDrive, read-only):
  - 3_Ket_qua/mo_phong_codenew/{silver,gold,public}/*.xlsx  -> 15 bang CSV
  - _temp/code_new_draft/boq_codes_cn.csv + sim_rows.csv    -> copy nguyen van
GATE BAT BIEN kiem TRUOC khi ghi: s_boq_item phai dung 10.458 dong / 8.024 co gia /
Sigma amount = 3.487.539.341.531 VND. Lech = KHONG ghi gi ca, exit 1.
Chay: PYTHONUTF8=1 python export_answers.py
"""
import csv
import os
import shutil
import sys

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = r"D:\OneDrive - newtecons.vn\01_Work\03_Digital_Trans\01_Đề BTL DE\Đề bài gửi học viên\Tender\2_Phan tich du lieu"
SRC_SIM = os.path.join(BASE, "3_Ket_qua", "mo_phong_codenew")
SRC_TMP = os.path.join(BASE, "_temp", "code_new_draft")
DST = os.path.join(HERE, "answers")

LAYERS = {"silver": ["s_boq_item", "s_project"],
          "gold": ["fact_boq_item", "dim_project", "dim_t1", "dim_t3", "dim_t4",
                   "dim_t5", "dim_work_group", "dim_unit", "dim_price_band",
                   "agg_project", "agg_proj_wg"],
          "public": ["p_agg_project", "p_agg_proj_wg"]}
COPY_RAW = ["boq_codes_cn.csv", "sim_rows.csv"]
EXPECT_ROWS, EXPECT_PRICED, EXPECT_SUM = 10458, 8024, 3_487_539_341_531


def read_xlsx(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = [list(r) for r in wb.worksheets[0].iter_rows(values_only=True)]
    wb.close()
    header = rows[0]
    body = [r for r in rows[1:] if any(c is not None for c in r)]
    return header, body


def main():
    # GATE bat bien — kiem truoc, ghi sau
    hdr, body = read_xlsx(os.path.join(SRC_SIM, "silver", "s_boq_item.xlsx"))
    i_priced, i_amt = hdr.index("is_priced"), hdr.index("amount")
    n = len(body)
    np_ = sum(1 for r in body if r[i_priced])
    tong = round(sum(r[i_amt] or 0 for r in body if r[i_priced]))
    print(f"[GATE] dong={n} ({EXPECT_ROWS}) · co gia={np_} ({EXPECT_PRICED}) · "
          f"Sigma={tong} ({EXPECT_SUM})")
    if (n, np_, tong) != (EXPECT_ROWS, EXPECT_PRICED, EXPECT_SUM):
        sys.exit("*** GATE BAT BIEN FAIL — KHONG ghi answers/")
    print("[GATE] PASS — bat dau xuat")

    os.makedirs(DST, exist_ok=True)
    k = 0
    for layer, tables in LAYERS.items():
        for t in tables:
            hdr, body = read_xlsx(os.path.join(SRC_SIM, layer, f"{t}.xlsx"))
            with open(os.path.join(DST, f"{t}.csv"), "w", encoding="utf-8-sig", newline="") as f:
                w = csv.writer(f)
                w.writerow(hdr)
                for r in body:
                    w.writerow(["" if c is None else c for c in r])
            k += 1
            print(f"  {t}.csv ({len(body)} dong)")
    for fn in COPY_RAW:
        shutil.copy2(os.path.join(SRC_TMP, fn), os.path.join(DST, fn))
        k += 1
        print(f"  {fn} (copy nguyen van)")
    print(f"XONG: {k} file trong answers/ (ky vong 17)")


if __name__ == "__main__":
    main()
