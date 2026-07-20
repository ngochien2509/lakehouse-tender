# -*- coding: utf-8 -*-
# simulate_build_cn.py — mô phỏng ĐỦ TẦNG (Silver→Gold→Public, 15 bảng) theo bộ mã CODE-NEW.
# SONG SONG với simulate_build.py (mã cũ v3.1.0) — ghi vào 3_Ket_qua/mo_phong_codenew/,
# KHÔNG đụng 3_Ket_qua/mo_phong/ cũ. Đọc-only trên mọi nguồn.
#
# Nguồn:
#   - Du_lieu_item_level_sach.csv                (10.458 dòng item)
#   - item_classified_codenew.xlsx               (8.024 dòng có giá — mã + truy vết luật, từ classify_cn.py)
#   - _temp/code_new_draft/boq_codes_cn.csv      (10.458 dòng × 5 mã — từ gan_ma_vao_boq_cn.py, phủ cả dòng không giá)
#   - Du_lieu_project_metadata_sach.xlsx         (s_project)
#   - 1_Codebook/Rulebook_CodeNew_v1.0.xlsx      (sheet 01_vocab → dim_t1/t3/t4/t5; 08_dashboard → luật ô ④)
#
# Gate tích hợp (verify): Σ baseline · fact=priced · cột đúng schema · FK toàn vẹn ·
#   Σ agg = Σ fact theo loại hình · PARITY p_agg_proj_wg vs p_agg_proj_wg_CodeNew.xlsx đã giao.
# FAIL bất kỳ check nào → KHÔNG ghi output, exit 1.
# Chạy: PYTHONUTF8=1 python simulate_build_cn.py   (cwd = dd_dm/)
import csv
import os
import sys

import openpyxl

from schema_def_cn import TABLES_CN, FKS_CN, columns_of_cn, FACETS_CN

_HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(_HERE, "..", ".."))          # ...\2_Phan tich du lieu
SILVER_DIR = os.path.join(BASE, "3_Ket_qua", "silver")
OUT_DIR = os.path.join(BASE, "3_Ket_qua", "mo_phong_codenew")

CSV_ITEM = os.path.join(SILVER_DIR, "Du_lieu_item_level_sach.csv")
XLSX_CLASSIFIED_CN = os.path.join(SILVER_DIR, "item_classified_codenew.xlsx")
XLSX_PROJECT_META = os.path.join(SILVER_DIR, "Du_lieu_project_metadata_sach.xlsx")
CODES_ALL_CSV = os.path.join(BASE, "_temp", "code_new_draft", "boq_codes_cn.csv")
RULEBOOK_XLSX = os.path.join(BASE, "1_Codebook", "Rulebook_CodeNew_v1.0.xlsx")
P_AGG_REF = os.path.join(BASE, "3_Ket_qua", "mo_phong", "public", "p_agg_proj_wg_CodeNew.xlsx")
COMBINED_XLSX = os.path.join(OUT_DIR, "_TONG_HOP_15_bang_CN.xlsx")

PUBLISHED_AT_VALUE = "2026-07-19 00:00:00"      # hằng số — không gọi hàm ngày giờ
RULEBOOK_CN_VERSION = "CN-1.0.0"
BASELINE_SUM = 3487539341531
EXPECT_ROWS, EXPECT_PRICED = 10458, 8024

SOURCE_FILE = {
    "Mizuki CC5": "20250703_Mizuki CC5-BOQ-Main contract.xlsx",
    "Global City CT3": "BOQ GLOBAL CITY CT3_KC.xlsx",
    "Thuan Dao": "BOQ_Thuan Dao.xlsx",
    "Yen Phong ESR": "BOQ_Yen Phong ESR.xlsx",
    "Mapletree BG": "MAPLETREE BAC GIANG-BOQ (Builder works)- TKKT PLOT B_D.xlsx",
}


# ---------------------------------------------------------------- helpers
def _read_xlsx_sheet(path, sheet_name=None):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet_name] if sheet_name else wb.worksheets[0]
    rows = list(ws.iter_rows(values_only=True))
    header = rows[0]
    out = [dict(zip(header, r)) for r in rows[1:]
           if r and any(c is not None and str(c).strip() != "" for c in r)]
    wb.close()
    return out


def _to_float(v):
    if v is None:
        return None
    s = str(v).strip()
    if s == "":
        return None
    try:
        return float(s.replace(",", ""))
    except ValueError:
        return None


def _to_int(v):
    f = _to_float(v)
    return int(f) if f is not None else None


def _s(v):
    if v is None:
        return None
    t = str(v).strip()
    return t if t != "" else None


def _is_true(v):
    return str(v).strip().lower() in ("true", "1", "yes")


def _key(project, sheet, row):
    return (str(project).strip(), str(sheet).strip(), str(_to_int(row)))


def _cols(name):
    return [c["name"] for c in columns_of_cn(name)]


def _reindex(row, cols):
    return {c: row.get(c) for c in cols}


# ---------------------------------------------------------------- 1. s_boq_item
def build_s_boq_item():
    with open(CSV_ITEM, encoding="utf-8-sig", newline="") as f:
        csv_rows = list(csv.DictReader(f))
    # mã 5 trường cho TOÀN BỘ 10.458 dòng (kể cả không giá) — từ bản đồ gán ngược BOQ
    if not os.path.exists(CODES_ALL_CSV):
        sys.exit("THIEU boq_codes_cn.csv — chay PYTHONUTF8=1 python gan_ma_vao_boq_cn.py truoc")
    file2proj = {v: k for k, v in SOURCE_FILE.items()}
    codes = {}
    with open(CODES_ALL_CSV, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            proj = file2proj[r["source_file"]]
            codes[_key(proj, r["source_sheet"], r["excel_row"])] = tuple(r[x] for x in ["T1", "T2", "T3", "T4", "T5"])
    # truy vết luật + wg cho dòng CÓ GIÁ — từ output chính thức classify_cn
    cls = {_key(r["project"], r["source_sheet"], r["excel_row"]): r
           for r in _read_xlsx_sheet(XLSX_CLASSIFIED_CN)}

    out = []
    for r in csv_rows:
        priced = _is_true(r["is_priced"])
        k = _key(r["project"], r["source_sheet"], r["excel_row"])
        t = codes.get(k)
        if t is None:
            sys.exit(f"*** dong khong co ma trong boq_codes_cn: {k}")
        c = cls.get(k)
        if priced and c is None:
            sys.exit(f"*** dong co gia nhung vang trong item_classified_codenew: {k}")
        if priced and tuple(_s(c.get(x)) for x in ["T1", "T2", "T3", "T4", "T5"]) != t:
            sys.exit(f"*** ma lech giua classified va boq_codes: {k}")
        row = {
            "project": r["project"],
            "source_file": SOURCE_FILE[r["project"].strip()],
            "source_sheet": r["source_sheet"],
            "excel_row": _to_int(r["excel_row"]),
            "bill_code": _s(r["bill_code"]),
            "section_header": _s(r["section_header"]),
            "item_ref": _s(r["item_ref"]),
            "item_code": _s(r["item_code"]),
            "category_raw": _s(r["category_raw"]),
            "description_en": _s(r["description_en"]),
            "description_vi": _s(r["description_vi"]),
            "unit_raw": _s(r["unit_raw"]),
            "unit_canonical": _s(r["unit_canonical"]),
            "quantity": _to_float(r["quantity"]),
            "rate_material": _to_float(r["rate_material"]),
            "rate_labour": _to_float(r["rate_labour"]),
            "rate_total": _to_float(r["rate_total"]),
            "amount": _to_float(r["amount"]) if priced else None,
            "block_zone": _s(r["block_zone"]),
            "remark": _s(r["remark"]),
            "is_priced": priced,
            "section_path": _s(r["section_path"]),
            "zone_hint": _s(r["zone_hint"]),
            "T1": t[0], "T2": t[1], "T3": t[2], "T4": t[3], "T5": t[4],
            "wg_l1": (_s(c.get("wg_l1")) if c else None) or "NA",
            "wg_l2": (_s(c.get("wg_l2")) if c else None) or "NA",
            "class_code": "-".join(t),
            "class_key": "-".join([t[0], t[2], t[3], t[4]]),
            "rule_T1": _s(c.get("rule_T1")) if c else None,
            "rule_T3": _s(c.get("rule_T3")) if c else None,
            "rule_T4": _s(c.get("rule_T4")) if c else None,
            "rule_T5": _s(c.get("rule_T5")) if c else None,
            "rulebook_cn_version": RULEBOOK_CN_VERSION,
            "is_in_scope": priced,
        }
        out.append(row)
    cols = _cols("s_boq_item")
    return [_reindex(r, cols) for r in out]


# ---------------------------------------------------------------- 2-3. project
def build_s_project():
    meta = _read_xlsx_sheet(XLSX_PROJECT_META, sheet_name="s_project (clean)")
    cols = _cols("s_project")
    return [_reindex(r, cols) for r in meta]


def build_dim_project(s_project_rows):
    cols = _cols("dim_project")
    out = []
    for i, r in enumerate(sorted(s_project_rows, key=lambda x: x["project_id"]), 1):
        row = dict(r)
        row["project_key"] = i
        out.append(_reindex(row, cols))
    return out


# ---------------------------------------------------------------- 4. dim facet từ 01_vocab
def build_dim_facet_cn(t, s_boq_item_rows):
    vocab = [r for r in _read_xlsx_sheet(RULEBOOK_XLSX, "01_vocab") if str(r["truong"]).strip() == t]
    n_obs = {}
    for r in s_boq_item_rows:
        if r["is_priced"]:
            n_obs[r[t]] = n_obs.get(r[t], 0) + 1
    cols = _cols(f"dim_{t.lower()}")
    out = []
    for i, vr in enumerate(vocab, 1):
        code = str(vr["ma"]).strip()
        out.append(_reindex({
            f"{t.lower()}_key": i, "code": code,
            "label_vi": _s(vr.get("nhan_vi")) or code,
            "loai": _s(vr.get("loai")) or "THUC",
            "ghi_chu": _s(vr.get("ghi_chu")),
            "n_obs": n_obs.get(code, 0),
            "status": "current",
        }, cols))
    obs_codes = set(n_obs)
    vocab_codes = {r["code"] for r in out}
    missing = obs_codes - vocab_codes
    if missing:
        sys.exit(f"*** {t}: ma quan sat ngoai 01_vocab: {missing}")
    return out


# ---------------------------------------------------------------- 5. dim_work_group (+ luật từ 08_dashboard)
def build_dim_work_group(s_boq_item_rows):
    cols = _cols("dim_work_group")
    dash = _read_xlsx_sheet(RULEBOOK_XLSX, "08_dashboard")
    match = {}
    for r in dash:
        key = (str(r["nhom"]).strip(), str(r["o"]).strip())
        cond = f"T1={r['T1']}" + ("" if str(r["T4"]).strip() == "*" else f" & T4={r['T4']}")
        match.setdefault(key, []).append(cond)
    pairs = sorted({(r["wg_l1"], r["wg_l2"]) for r in s_boq_item_rows if r["is_priced"]})
    out = []
    for i, (l1, l2) in enumerate(pairs, 1):
        conds = match.get((l1, l2))
        out.append(_reindex({
            "work_group_key": i, "group_l1": l1, "group_l2": l2,
            "disc_match": " | ".join(c.split(" & ")[0] for c in conds) if conds else "ngoài ④",
            "comp_match": " | ".join(c.split(" & ")[1] if " & " in c else "*" for c in conds) if conds else "",
        }, cols))
    return out


# ---------------------------------------------------------------- 6-7. dim_unit / dim_price_band
def build_dim_unit(s_boq_item_rows):
    cols = _cols("dim_unit")
    units = sorted({r["unit_canonical"] for r in s_boq_item_rows if r.get("unit_canonical")})
    return [_reindex({"unit_key": i, "unit_canonical": u, "unit_group": ""}, cols)
            for i, u in enumerate(units, 1)]


def build_dim_price_band():
    cols = _cols("dim_price_band")
    return [_reindex({"band_key": k, "band_label": lb, "lo": lo, "hi": hi}, cols)
            for k, lb, lo, hi in [(1, "<5", None, 5), (2, "5–6", 5, 6), (3, "6–7", 6, 7), (4, "≥7", 7, None)]]


# ---------------------------------------------------------------- 8. fact
def build_fact_boq_item(s_rows, dim_project, dims, dim_wg, dim_unit):
    cols = _cols("fact_boq_item")
    pk = {r["project_id"]: r["project_key"] for r in dim_project}
    fk = {t: {r["code"]: r[f"{t.lower()}_key"] for r in dims[t]} for t in FACETS_CN}
    wgk = {(r["group_l1"], r["group_l2"]): r["work_group_key"] for r in dim_wg}
    uk = {r["unit_canonical"]: r["unit_key"] for r in dim_unit}
    out = []
    for r in s_rows:
        if not r["is_priced"]:
            continue
        out.append(_reindex({
            "project_key": pk.get(r["project"]),
            "t1_key": fk["T1"].get(r["T1"]), "t3_key": fk["T3"].get(r["T3"]),
            "t4_key": fk["T4"].get(r["T4"]), "t5_key": fk["T5"].get(r["T5"]),
            "work_group_key": wgk.get((r["wg_l1"], r["wg_l2"])),
            "unit_key": uk.get(r["unit_canonical"]),
            "source_file": r["source_file"], "source_sheet": r["source_sheet"],
            "excel_row": r["excel_row"], "item_ref": r["item_ref"], "T2": r["T2"],
            "quantity": r["quantity"], "rate_material": r["rate_material"],
            "rate_labour": r["rate_labour"], "rate_total": r["rate_total"],
            "amount": r["amount"], "is_in_scope": True,
        }, cols))
    return out


# ---------------------------------------------------------------- 9-11. agg + public
def _band_for(d):
    if d is None:
        return None, None
    if d < 5:
        return 1, "<5"
    if d < 6:
        return 2, "5–6"
    if d < 7:
        return 3, "6–7"
    return 4, "≥7"


def build_agg_project(fact_rows, dim_project):
    cols = _cols("agg_project")
    by = {r["project_key"]: r for r in dim_project}
    sums = {}
    for r in fact_rows:
        if r["is_in_scope"]:
            sums[r["project_key"]] = sums.get(r["project_key"], 0.0) + (r["amount"] or 0.0)
    out = []
    for k in sorted(by):
        p = by[k]
        tong = sums.get(k, 0.0)
        dg = tong / p["cfa_m2"] / 1e6 if p["cfa_m2"] else None
        bk, bl = _band_for(dg)
        out.append(_reindex({
            "project_key": k, "project_id": p["project_id"], "project_name": p["project_name"],
            "building_type": p["building_type"], "region": p["region"], "year": p["year"],
            "tong_amount": tong, "cfa_m2": p["cfa_m2"], "don_gia_m2": dg,
            "band_key": bk, "band_label": bl,
        }, cols))
    return out


def build_agg_proj_wg(fact_rows, dim_project, dim_wg):
    cols = _cols("agg_proj_wg")
    proj = {r["project_key"]: r for r in dim_project}
    wg = {r["work_group_key"]: r for r in dim_wg}
    wgk = {(r["group_l1"], r["group_l2"]): r["work_group_key"] for r in dim_wg}
    cfa_bt, seen = {}, {}
    for p in dim_project:
        seen.setdefault(p["building_type"], set())
        if p["project_id"] not in seen[p["building_type"]]:
            seen[p["building_type"]].add(p["project_id"])
            cfa_bt[p["building_type"]] = cfa_bt.get(p["building_type"], 0.0) + (p["cfa_m2"] or 0.0)
    sums = {}
    for r in fact_rows:
        if not r["is_in_scope"]:
            continue
        g = wg[r["work_group_key"]]
        key = (proj[r["project_key"]]["building_type"], g["group_l1"], g["group_l2"])
        sums[key] = sums.get(key, 0.0) + (r["amount"] or 0.0)
    out = []
    for (bt, l1, l2) in sorted(sums):
        tong = sums[(bt, l1, l2)]
        cfa = cfa_bt.get(bt, 0.0)
        out.append(_reindex({
            "building_type": bt, "work_group_key": wgk.get((l1, l2)),
            "group_l1": l1, "group_l2": l2, "tong_amount": tong,
            "sum_cfa": cfa, "don_gia_m2": tong / cfa / 1e6 if cfa else None,
        }, cols))
    return out


def _publish(rows, name):
    cols = _cols(name)
    out = []
    for r in rows:
        row = dict(r)
        row["published_at"] = PUBLISHED_AT_VALUE
        out.append(_reindex(row, cols))
    return out


# ---------------------------------------------------------------- build_all
def build_all():
    s_boq_item = build_s_boq_item()
    s_project = build_s_project()
    dim_project = build_dim_project(s_project)
    dims = {t: build_dim_facet_cn(t, s_boq_item) for t in FACETS_CN}
    dim_wg = build_dim_work_group(s_boq_item)
    dim_unit = build_dim_unit(s_boq_item)
    fact = build_fact_boq_item(s_boq_item, dim_project, dims, dim_wg, dim_unit)
    agg_project = build_agg_project(fact, dim_project)
    agg_proj_wg = build_agg_proj_wg(fact, dim_project, dim_wg)
    tables = {
        "s_boq_item": s_boq_item, "s_project": s_project, "fact_boq_item": fact,
        "dim_project": dim_project, "dim_t1": dims["T1"], "dim_t3": dims["T3"],
        "dim_t4": dims["T4"], "dim_t5": dims["T5"], "dim_work_group": dim_wg,
        "dim_unit": dim_unit, "dim_price_band": build_dim_price_band(),
        "agg_project": agg_project, "agg_proj_wg": agg_proj_wg,
        "p_agg_project": _publish(agg_project, "p_agg_project"),
        "p_agg_proj_wg": _publish(agg_proj_wg, "p_agg_proj_wg"),
    }
    return {t["name"]: tables[t["name"]] for t in TABLES_CN}


# ---------------------------------------------------------------- verify (gate)
def verify(tables):
    ok = True
    s = tables["s_boq_item"]
    total = int(round(sum(r["amount"] for r in s if r["is_priced"])))
    n_priced = sum(1 for r in s if r["is_priced"])
    print(f"[CHECK 1] dong={len(s)} (ky vong {EXPECT_ROWS}) · priced={n_priced} ({EXPECT_PRICED}) · "
          f"Σ={total} ({BASELINE_SUM})")
    if not (len(s) == EXPECT_ROWS and n_priced == EXPECT_PRICED and total == BASELINE_SUM):
        ok = False; print("  FAIL")
    else:
        print("  PASS")
    print(f"[CHECK 2] fact={len(tables['fact_boq_item'])} == priced: "
          f"{'PASS' if len(tables['fact_boq_item']) == n_priced else 'FAIL'}")
    ok &= len(tables["fact_boq_item"]) == n_priced
    bad_cols = [t["name"] for t in TABLES_CN
                if tables[t["name"]] and list(tables[t["name"]][0].keys()) != _cols(t["name"])]
    print(f"[CHECK 3] cot dung schema 15/15: {'PASS' if not bad_cols else 'FAIL ' + str(bad_cols)}")
    ok &= not bad_cols
    for (ct, c, pt, pc) in FKS_CN:
        if ct != "fact_boq_item":
            continue
        valid = {r[pc] for r in tables[pt]}
        viol = sum(1 for r in tables[ct] if r[c] is None or r[c] not in valid)
        if viol:
            ok = False
            print(f"[CHECK 4] {ct}.{c}->{pt}: VIOLATIONS={viol}")
    print("[CHECK 4] FK toan ven fact->dim: PASS" if ok else "[CHECK 4] xem tren")
    proj = {r["project_key"]: r for r in tables["dim_project"]}
    fbt, wbt = {}, {}
    for r in tables["fact_boq_item"]:
        bt = proj[r["project_key"]]["building_type"]
        fbt[bt] = fbt.get(bt, 0.0) + (r["amount"] or 0.0)
    for r in tables["agg_proj_wg"]:
        wbt[r["building_type"]] = wbt.get(r["building_type"], 0.0) + r["tong_amount"]
    for bt in sorted(fbt):
        d = abs(fbt[bt] - wbt.get(bt, 0.0))
        print(f"[CHECK 5] Σnhom=Σfact ({bt}): delta={d:.4f} {'PASS' if d <= 1 else 'FAIL'}")
        ok &= d <= 1
    # CHECK 6 — parity với p_agg_proj_wg_CodeNew.xlsx đã giao cho chủ đồ án
    ref = {(r["building_type"], r["group_l1"], r["group_l2"]): float(r["tong_amount"])
           for r in _read_xlsx_sheet(P_AGG_REF, "p_agg_proj_wg")}
    now = {(r["building_type"], r["group_l1"], r["group_l2"]): r["tong_amount"]
           for r in tables["p_agg_proj_wg"]}
    mism = [k for k in set(ref) | set(now)
            if abs(ref.get(k, 0.0) - now.get(k, 0.0)) > 1]
    print(f"[CHECK 6] parity p_agg_proj_wg vs ban da giao: "
          f"{'PASS' if not mism else 'FAIL ' + str(mism[:5])}")
    ok &= not mism
    for t in TABLES_CN:
        print(f"  {t['name']:16s} {len(tables[t['name']]):6d} dong")
    return ok


# ---------------------------------------------------------------- ghi output
def write_all(tables):
    os.makedirs(OUT_DIR, exist_ok=True)
    for t in TABLES_CN:
        layer_dir = os.path.join(OUT_DIR, t["layer"])
        os.makedirs(layer_dir, exist_ok=True)
        cols = _cols(t["name"])
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = t["name"][:31]
        ws.append(cols)
        for r in tables[t["name"]]:
            ws.append([r.get(c) for c in cols])
        wb.save(os.path.join(layer_dir, f"{t['name']}.xlsx"))
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    for t in TABLES_CN:
        ws = wb.create_sheet(title=t["name"][:31])
        cols = _cols(t["name"])
        ws.append(cols)
        for r in tables[t["name"]]:
            ws.append([r.get(c) for c in cols])
    wb.save(COMBINED_XLSX)


if __name__ == "__main__":
    tables = build_all()
    if not verify(tables):
        sys.exit("*** GATE FAIL — KHONG ghi output")
    write_all(tables)
    print(f"[done] 15 bang -> {OUT_DIR} (+ _TONG_HOP_15_bang_CN.xlsx)")
