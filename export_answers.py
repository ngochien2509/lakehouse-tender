# -*- coding: utf-8 -*-
"""export_answers.py — Xuat BO DAP AN v1.1 + TINH LAI cot dan xuat cua s_boq_item."""
import csv
import json
import os
import sys

import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = r"D:\OneDrive - newtecons.vn\01_Work\03_Digital_Trans\01_Đề BTL DE\Đề bài gửi học viên\Tender\2_Phan tich du lieu"
SRC_SIM = os.path.join(BASE, "3_Ket_qua", "mo_phong_v11")
BANG_V11 = os.path.join(BASE, "_temp", "v11", "bang_v11.jsonl")
DST = os.path.join(HERE, "answers")

LAYERS = {"silver": ["s_boq_item", "s_project"],
          "gold": ["fact_boq_item", "dim_project", "dim_t1", "dim_t3", "dim_t4",
                   "dim_t5", "dim_work_group", "dim_unit", "dim_price_band",
                   "agg_project", "agg_proj_wg"],
          "public": ["p_agg_project", "p_agg_proj_wg"]}
EXPECT_ROWS, EXPECT_PRICED, EXPECT_SUM = 10458, 8024, 3_487_539_341_531
RB_VERSION = "CN-1.1.0"


def read_xlsx(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = [list(r) for r in wb.worksheets[0].iter_rows(values_only=True)]
    wb.close()
    header = rows[0]
    while header and (header[-1] is None or str(header[-1]).strip() == ""):
        header.pop()
    nc = len(header)
    body = [r[:nc] for r in rows[1:] if any(c is not None for c in r)]
    return header, body


def write_csv(name, header, body):
    with open(os.path.join(DST, f"{name}.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        for r in body:
            w.writerow(["" if c is None else c for c in r])


def load_rule_map():
    m = {}
    with open(BANG_V11, encoding="utf-8") as f:
        for line in f:
            b = json.loads(line)
            k = (str(b["project"]).strip(), str(b["source_sheet"]).strip(),
                 str(int(float(b["excel_row"]))))
            m[k] = {t: (b.get(f"rule_{t}_v11") or "") for t in ("T1", "T3", "T4", "T5")}
    return m


def main():
    hdr, body = read_xlsx(os.path.join(SRC_SIM, "silver", "s_boq_item.xlsx"))
    ix = {c: i for i, c in enumerate(hdr)}

    n = len(body)
    np_ = sum(1 for r in body if r[ix["is_priced"]])
    tong = round(sum(r[ix["amount"]] or 0 for r in body if r[ix["is_priced"]]))
    print(f"[GATE] dong={n} ({EXPECT_ROWS}) · co gia={np_} ({EXPECT_PRICED}) · "
          f"Sigma={tong} ({EXPECT_SUM})")
    if (n, np_, tong) != (EXPECT_ROWS, EXPECT_PRICED, EXPECT_SUM):
        sys.exit("*** GATE BAT BIEN FAIL — KHONG ghi answers/")
    print("[GATE] PASS — bat dau xuat")

    rmap = load_rule_map()
    for r in body:
        priced = bool(r[ix["is_priced"]])
        t1, t2, t3, t4, t5 = (r[ix[c]] for c in ("T1", "T2", "T3", "T4", "T5"))
        r[ix["class_code"]] = "-".join([t1, t2, t3, t4, t5])
        r[ix["class_key"]] = "-".join([t1, t3, t4, t5])
        r[ix["rulebook_cn_version"]] = RB_VERSION
        k = (str(r[ix["project"]]).strip(), str(r[ix["source_sheet"]]).strip(),
             str(int(float(r[ix["excel_row"]]))))
        rl = rmap.get(k, {})
        for t in ("T1", "T3", "T4", "T5"):
            r[ix[f"rule_{t}"]] = (rl.get(t, "") if priced else "")
        if not priced:
            r[ix["wg_l1"]] = r[ix["wg_l2"]] = "NA"

    os.makedirs(DST, exist_ok=True)
    k = 0
    write_csv("s_boq_item", hdr, body)
    k += 1
    print(f"  s_boq_item.csv ({len(body)} dong) [DA TINH LAI cot dan xuat v1.1]")

    for layer, tables in LAYERS.items():
        for t in tables:
            if t == "s_boq_item":
                continue
            h, b = read_xlsx(os.path.join(SRC_SIM, layer, f"{t}.xlsx"))
            write_csv(t, h, b)
            k += 1
            print(f"  {t}.csv ({len(b)} dong)")

    bc_hdr = ["source_file", "source_sheet", "excel_row", "T1", "T2", "T3", "T4", "T5"]
    write_csv("boq_codes_cn", bc_hdr, [[r[ix[c]] for c in bc_hdr] for r in body])
    k += 1
    sr_hdr = ["project", "source_sheet", "excel_row", "amount",
              "T1", "T2", "T3", "T4", "T5", "o4"]
    write_csv("sim_rows", sr_hdr,
              [[r[ix["project"]], r[ix["source_sheet"]], r[ix["excel_row"]], r[ix["amount"]],
                r[ix["T1"]], r[ix["T2"]], r[ix["T3"]], r[ix["T4"]], r[ix["T5"]], r[ix["wg_l2"]]]
               for r in body if r[ix["is_priced"]]])
    k += 1
    print(f"  boq_codes_cn.csv + sim_rows.csv [sinh tu s_boq_item v1.1]")
    print(f"XONG: {k} file trong answers/ (ky vong 17)")


if __name__ == "__main__":
    main()
