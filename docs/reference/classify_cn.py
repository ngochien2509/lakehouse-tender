# -*- coding: utf-8 -*-
"""
classify_cn.py — PIPELINE gán mã 5 trường theo Code-New (engine rulebook_cn CN-1.0.0)
Đọc : 3_Ket_qua/silver/Du_lieu_item_level_sach.csv (+ metadata dự án)
Gọi : rulebook_cn.py (engine đọc Rulebook_CodeNew_v1.0.xlsx)
Ghi : 3_Ket_qua/silver/item_classified_codenew.xlsx
      4_Bao_cao/_auto/Bao_cao_do_phu_CodeNew.md
CHẠY SONG SONG — không đụng item_classified.xlsx của hệ v3.1.0.
Gate G1 (bất biến) kiểm ngay trong pipeline: 10.458 dòng / 8.024 có giá /
Σ 3.487.539.341.531 VND — lệch là DỪNG, không ghi output.
Chạy: PYTHONUTF8=1 python test_rulebook_cn.py && PYTHONUTF8=1 python classify_cn.py
"""
import csv
import os
import sys
import collections

import rulebook_cn as rb
import paths

IN_CSV = os.path.join(paths.SILVER, "Du_lieu_item_level_sach.csv")
OUT_ITEMS = os.path.join(paths.SILVER, "item_classified_codenew.xlsx")
OUT_COV = os.path.join(paths.BAOCAO_AUTO, "Bao_cao_do_phu_CodeNew.md")

EXPECT_ROWS, EXPECT_PRICED, EXPECT_SUM = 10458, 8024, 3_487_539_341_531


def num(v):
    try:
        return float(str(v).replace(",", "").strip() or 0)
    except Exception:
        return 0.0


def test_badge():
    p = os.path.join(paths.TEMP, "_test_result_cn.txt")
    if not os.path.exists(p):
        sys.exit("CHUA CHAY test_rulebook_cn.py (BAT BUOC truoc pipeline)")
    return open(p, encoding="utf-8").read().strip()


def load_rows():
    with open(IN_CSV, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    # parent_desc: dòng cha không giá gần nhất, reset theo sheet (đồng bộ classify.py v3.1.0)
    last_parent, last_sheet = "", None
    for r in rows:
        sh = r.get("source_sheet")
        if sh != last_sheet:
            last_parent, last_sheet = "", sh
        r["parent_desc"] = last_parent
        if (r.get("is_priced") or "").strip().lower() not in ("true", "1", "yes"):
            d = (r.get("description_vi") or "") + " " + (r.get("description_en") or "")
            if len(d.strip()) >= 8:
                last_parent = d.strip()
    return rows


def main():
    badge = test_badge()
    rows = load_rows()
    priced = [r for r in rows
              if (r.get("is_priced") or "").strip().lower() in ("true", "1", "yes")]

    out = []
    total_amt = 0.0
    for r in priced:
        trace = {}
        v = rb.classify_row(r, trace)
        amt = num(r.get("amount"))
        total_amt += amt
        nhom, o = rb.dashboard_cell(v)
        out.append({**r, **v, "class_code": rb.combined_code(v),
                    "wg_l1": nhom, "wg_l2": o,
                    "rule_T1": trace.get("T1", ("", ""))[0],
                    "rule_T3": trace.get("T3", ("", ""))[0],
                    "rule_T4": trace.get("T4", ("", ""))[0],
                    "rule_T5": trace.get("T5", ("", ""))[0],
                    "rulebook_cn_version": rb.RULEBOOK_CN_VERSION, "amt": amt})

    # ---- GATE G1: bất biến — lệch là DỪNG, không ghi gì ----
    g1 = [("tong dong", len(rows), EXPECT_ROWS),
          ("dong co gia", len(priced), EXPECT_PRICED),
          ("sigma amount", round(total_amt), EXPECT_SUM)]
    bad = [(n, a, e) for n, a, e in g1 if a != e]
    if bad:
        for n, a, e in bad:
            print(f"*** G1 LECH: {n} = {a:,} (ky vong {e:,})")
        sys.exit("*** GATE G1 FAIL — doi chieu 00_HANDOFF, KHONG ghi output")

    n = len(out)
    dist = {f: collections.Counter(o[f] for o in out) for f in rb.FIELDS}
    cells = collections.Counter((o["wg_l1"], o["wg_l2"]) for o in out if o["wg_l2"])
    cell_amt = collections.defaultdict(float)
    for o in out:
        if o["wg_l2"]:
            cell_amt[(o["wg_l1"], o["wg_l2"])] += o["amt"]

    # ---- xuất xlsx ----
    import openpyxl
    COLS = ["project", "source_file", "source_sheet", "excel_row", "bill_code",
            "section_header", "item_code", "category_raw", "description_vi",
            "description_en", "unit_canonical", "quantity", "rate_total", "amount",
            "T1", "T2", "T3", "T4", "T5", "class_code", "wg_l1", "wg_l2",
            "rule_T1", "rule_T3", "rule_T4", "rule_T5", "rulebook_cn_version"]
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "item_classified_codenew"
    ws.append(COLS)
    for o in out:
        ws.append([o.get(c, "") for c in COLS])
    wb.save(OUT_ITEMS)

    # ---- báo cáo độ phủ ----
    L = [f"# Báo cáo độ phủ — bộ mã CODE-NEW (engine rulebook_cn **{rb.RULEBOOK_CN_VERSION}**)", "",
         f"Đo trên **{n} item có giá** / {len(rows)} dòng. Σ = **{total_amt:,.0f} VND** (G1 PASS). "
         f"Test vàng `test_rulebook_cn.py`: **{badge}**.", "",
         "## Phân bố 5 trường (KPI ngoài-bộ-mã: T1 `XX` · T4 `OTH` · T5 `OTHR`)", ""]
    for f in rb.FIELDS:
        L += [f"### `{f}`", ""]
        L += [f"- `{k}`: {v} ({100.0*v/n:.1f}%)" for k, v in dist[f].most_common()]
        L += [""]
    L += ["## Ô dashboard ④", "", "| Nhóm | Ô | Item | Tỷ VND |", "|---|---|---|---|"]
    for (g, c), cnt in sorted(cells.items(), key=lambda x: -cell_amt[x[0]]):
        L.append(f"| {g} | {c} | {cnt} | {cell_amt[(g, c)]/1e9:,.1f} |")
    ngoai = n - sum(cells.values())
    L += [f"| (ngoài ④) | | {ngoai} | {(total_amt - sum(cell_amt.values()))/1e9:,.1f} |", ""]
    open(OUT_COV, "w", encoding="utf-8").write("\n".join(L) + "\n")

    print(f"[G1 PASS] {n} item · Σ {total_amt:,.0f} VND · test {badge}")
    print(f"[done] {os.path.basename(OUT_ITEMS)} · {os.path.basename(OUT_COV)}")


if __name__ == "__main__":
    main()
