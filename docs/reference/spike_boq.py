# -*- coding: utf-8 -*-
"""
FEASIBILITY SPIKE (throwaway) — prove we can extract item-level BOQ from the 2 hardest
files with a GENERIC, header-text-driven parser, and reconcile Sum(items) to each
sheet's own TOTAL row (+ row-level amount = qty*rate check), + file-level grand total
for Yen Phong. Reads source files read-only; writes nothing to them.
"""
import openpyxl, re, io, os, sys
import paths

BASE = paths.DATA_SRC
FILES = {
    "Yen Phong ESR": os.path.join(BASE, "BOQ_Yen Phong ESR.xlsx"),
    "Mapletree BG":  os.path.join(BASE, "MAPLETREE BAC GIANG-BOQ (Builder works)- TKKT PLOT B_D.xlsx"),
    "Thuan Dao":     os.path.join(BASE, "BOQ_Thuan Dao.xlsx"),
    "Global City CT3": os.path.join(BASE, "BOQ GLOBAL CITY CT3_KC.xlsx"),
    "Mizuki CC5":    os.path.join(BASE, "20250703_Mizuki CC5-BOQ-Main contract.xlsx"),
}
# known workbook grand totals (excl. VAT) for file-level reconciliation
GRAND_TOTALS = {
    "Yen Phong ESR": 818194243091.0,
    "Thuan Dao":     744666481058.52,
}

# ---------- helpers ----------
def clean(v):
    if v is None: return ""
    return re.sub(r"\s+", " ", str(v).replace("\n", " ")).strip()

def low(v):
    return clean(v).lower()

NOTE_MARKERS = {"note", "notes", "ghi chu", "ghi chú", "ghichu"}
TOTAL_RE = re.compile(r"(tong cong|tổng cộng|grand total|^total\b|/\s*tong)", re.I)
COLL_TOTAL_RE = re.compile(r"total to collection", re.I)

def to_num(v):
    """Parse a numeric value; #REF!/#VALUE!/text/'' -> None."""
    if v is None: return None
    if isinstance(v, (int, float)): return float(v)
    s = str(v).strip()
    if s == "" or s.startswith("#"): return None
    s = s.replace(",", "")
    try: return float(s)
    except ValueError: return None

# ---- collectors + light normalization for the CLEAN EXPORT ----
ITEMS = []   # normalized priced-item rows across all files
RECON = []   # per-sheet reconciliation rows

UNIT_MAP = {"nr": "nos", "no": "nos", "nos": "nos", "nos.": "nos", "cai": "nos",
            "cái": "nos", "piece": "nos", "pcs": "nos", "md": "m", "m": "m",
            "m2": "m2", "m3": "m3", "kg": "kg", "set": "set", "bo": "set",
            "lot": "lot", "ls": "lot", "sum": "sum", "item": "item",
            "points": "point", "point": "point"}

def canon_unit(u):
    u = clean(u).lower()
    if not u:
        return ""
    if " " in u:                     # 'm m2'->'m2', 'm3 kg'->'kg' (real unit = last token)
        u = u.split()[-1]
    return UNIT_MAP.get(u, u)

def split_bilingual(raw):
    """Split an EN/VN description: stacked 'EN\\nVN', slash 'EN / VN', or EN-only."""
    if raw is None:
        return ("", "")
    s = str(raw).strip()
    if "\n" in s:
        parts = [p.strip() for p in s.split("\n") if p.strip()]
        return (parts[0], " ".join(parts[1:])) if parts else ("", "")
    if " / " in s:
        a, b = s.split(" / ", 1)
        return (a.strip(), b.strip())
    return (s, "")

# ---- section hierarchy (v3): stack cha->con thay vi chi section gan nhat ----
SEC_REF_RE = re.compile(r"^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*$")
BANNER_BAD_RE = re.compile(r"^bill\s*\d", re.I)   # banner sai kieu Mizuki B13 "BILL 2.3"

def section_level(ref, desc):
    """Suy level phan cap cua 1 dong section tu ma ref (A / A.1 / 1.1.1) hoac
    ALL-CAPS. Khong doan duoc -> None (giu level hien tai)."""
    ref = clean(ref)
    if ref and SEC_REF_RE.match(ref):
        return ref.count(".") + 1          # "A"->1, "A.1"->2, "1.1.1"->3
    d = clean(desc)
    if d and d == d.upper() and len(d) > 3:
        return 1                            # banner ALL-CAPS = section cap cao nhat
    return None

ZONE_HINT_PATS = [   # (token chuan, [tu khoa word-boundary])
    ("BASEMENT",   ["tầng hầm", "basement", "hầm"]),
    ("FOUNDATION", ["móng", "foundation", "đài cọc", "pile cap"]),
    ("ROOF",       ["mái", "roof", "tầng mái", "rooftop"]),
    ("PODIUM",     ["podium", "khối đế"]),
    ("FLOOR",      ["tầng điển hình", "typical floor", "upper floor"]),
    ("PLANT",      ["phòng kỹ thuật", "plant room", "phòng bơm", "phòng máy",
                    "tầng kỹ thuật", "pump room"]),
    ("PARKING",    ["bãi đỗ", "đỗ xe", "parking", "car park"]),
    ("RAMP",       ["dốc xe", "ramp"]),
    ("CORE",       ["lõi thang", "core wall", "lift shaft", "hố thang máy",
                    "hộp gen"]),
]
def _compile_kw(words):
    """Ranh gioi tu — cung quy uoc voi rulebook.compile_kw (spike khong import rulebook)."""
    return [re.compile(r"(?<!\w)" + re.escape(w) + r"(?!\w)", re.UNICODE)
            for w in words]

ZONE_HINT_COMPILED = [(tok, _compile_kw(ws)) for tok, ws in ZONE_HINT_PATS]

def zone_hint_of(*texts):
    """Trich token vi tri (word-boundary) tu cac chuoi -> 'BASEMENT|ROOF' | ''."""
    blob = " ".join(low(t) for t in texts if t)
    found = []
    for tok, pats in ZONE_HINT_COMPILED:
        if any(p.search(blob) for p in pats) and tok not in found:
            found.append(tok)
    return "|".join(found)

# field -> list of header-text substrings (checked in this priority order)
FIELD_SYNS = [
    # "cost code" = header cua Global City. Truoc day THIEU -> cot bi bo roi hoan toan
    # (item_code = 0% cho Global City) -> 22 rule CODE_DISC trong rulebook chay 0 lan.
    # Cost code cua Global City ma hoa CA 4 FACET, vd:
    #   BT_Cot.Vach.Loi.M500.CS18+-2.Ham -> KC / BT / CV / zone=SUB(.Ham)
    #   Gach_Lat.C2.600x600  vs  Gach_Op.C2.600x600 -> NEN vs HT_TUONG
    # KHONG them "code" tran: qua rong, se cuop cot cua field khac.
    ("code",        ["boq item code", "item code", "item codes", "cost code",
                     "ma hieu", "mã hiệu"]),
    ("category",    ["category"]),
    ("description", ["description", "mo ta", "mô tả", "dien giai", "diễn giải"]),
    ("unit",        ["unit", "đvt", "dvt", "đơn vị", "don vi"]),
    ("qty",         ["q'ty", "qty", "quantity", "khoi luong", "khối lượng"]),
    ("amount",      ["amount", "thanh tien", "thành tiền"]),
    ("rate",        ["rate", "don gia", "đơn giá", "unit rate"]),
    ("block",       ["block", "zone"]),
    ("remark",      ["remark"]),
    ("ref",         ["ref", "item", "stt"]),
]
RATE_SUB_SYNS = {
    "rate_material": ["material", "vat lieu", "vật liệu"],
    "rate_labour":   ["labour", "labor", "nhan cong", "nhân công"],
    "rate_total":    ["total", "tong", "tổng"],
}

def detect_rate_subheader(rows, max_scan=15):
    """FALLBACK for malformed sheets whose main header row was deleted but the
    Material/Labour/Total rate sub-header survives. Returns (row_idx, material_col)."""
    for i in range(min(max_scan, len(rows))):
        texts = [low(c) for c in rows[i]]
        m = l = t = None
        for ci, tx in enumerate(texts):
            if m is None and "material" in tx: m = ci
            elif l is None and ("labour" in tx or "labor" in tx): l = ci
            elif t is None and tx == "total": t = ci
        if m is not None and l is not None and t is not None and l == m + 1 and t == m + 2:
            return i, m
    return None, None

def detect_header(rows, max_scan=15):
    """Return index of the header row: first row with a description synonym AND
    a unit/qty/amount/rate synonym."""
    for i in range(min(max_scan, len(rows))):
        texts = [low(c) for c in rows[i]]
        has_desc = any(any(s in t for s in ["description", "mo ta", "mô tả"]) for t in texts)
        has_measure = any(any(s in t for s in ["unit", "q'ty", "qty", "quantity",
                              "amount", "rate", "khoi luong", "khối lượng"]) for t in texts)
        if has_desc and has_measure:
            return i
    return None

def map_columns(header_cells, sub_cells):
    """Field-driven mapping: each field claims a column whose header text matches
    one of its synonyms. For qty/amount, when several columns match (tower/zone
    fan-out), take the RIGHTMOST — that is the TOTAL column."""
    texts = [low(c) for c in header_cells]
    taken = set()
    cmap = {}
    LAST_MATCH = {"qty", "amount"}   # fan-out across towers/zones -> rightmost = TOTAL
    for field, syns in FIELD_SYNS:
        matches = [ci for ci, t in enumerate(texts)
                   if ci not in taken and t and any(s in t for s in syns)]
        if not matches:
            continue
        ci = matches[-1] if field in LAST_MATCH else matches[0]
        cmap[field] = ci
        taken.add(ci)
    # rate_total priority 1: an explicit 'total rate' column in the MAIN header
    for ci, t in enumerate(texts):
        if any(s in t for s in ["total rate", "tong don gia", "tổng đơn giá", "total  rate"]):
            cmap["rate_total"] = ci
            break
    # rate sub-columns (Material / Labour / Total) from the sub-header row
    has_sub = False
    if "rate" in cmap and sub_cells is not None:
        sub_texts = [low(c) for c in sub_cells]
        rc = cmap["rate"]
        for field, syns in RATE_SUB_SYNS.items():
            if field == "rate_total" and "rate_total" in cmap:
                continue
            for ci in range(rc, min(rc + 6, len(sub_texts))):
                if any(s in sub_texts[ci] for s in syns):
                    cmap.setdefault(field, ci)
                    has_sub = True
                    break
    if "rate_total" not in cmap and "rate" in cmap:
        cmap["rate_total"] = cmap["rate"]   # single combined rate column
    return cmap, has_sub

def get(row, cmap, field):
    ci = cmap.get(field)
    if ci is None or ci >= len(row): return None
    return row[ci]

# ---------- per-sheet parse ----------
def parse_sheet(label, name, rows):
    res = {"sheet": name, "status": "", "header_row": None, "ref_col": None,
           "n_data": 0, "n_items": 0, "sum_items": 0.0, "sheet_total": None,
           "row_checked": 0, "row_ok": 0, "n_notes": 0, "n_sections": 0}
    hi = detect_header(rows)
    if hi is None:
        # fallback: main header deleted but rate sub-header survives -> positional map
        k, m = detect_rate_subheader(rows)
        if m is None:
            res["status"] = "NO HEADER (skip)"
            return res
        cmap = {"ref": m - 4, "description": m - 3, "unit": m - 2, "qty": m - 1,
                "rate_material": m, "rate_labour": m + 1, "rate_total": m + 2,
                "amount": m + 3}
        res["header_row"] = "pos*"
        res["ref_col"] = cmap["ref"]
        res["has_sub_rate"] = True
        data_start = k + 1
    else:
        header = rows[hi]
        sub = rows[hi + 1] if hi + 1 < len(rows) else None
        cmap, has_sub = map_columns(header, sub)
        if "unit" not in cmap:
            res["status"] = "NO UNIT COL -> collection/prelims (skip items)"
            res["header_row"] = hi + 1
            return res
        res["header_row"] = hi + 1
        res["ref_col"] = cmap.get("ref")
        res["has_sub_rate"] = has_sub
        data_start = hi + (2 if has_sub else 1)

    total_candidates = []
    current_section = ""     # giu nguyen cho cot section_header (tuong thich nguoc)
    sec_stack = []           # [(level, text)] — v3: phan cap cha->con
    cur_level = 0
    for r in range(data_start, len(rows)):
        row = rows[r]
        res["n_data"] += 1
        desc = clean(get(row, cmap, "description"))
        unit = clean(get(row, cmap, "unit"))
        amt  = to_num(get(row, cmap, "amount"))
        qty  = to_num(get(row, cmap, "qty"))
        rate_tot = to_num(get(row, cmap, "rate_total"))

        if desc and TOTAL_RE.search(desc) and not COLL_TOTAL_RE.search(desc):
            if amt is not None:
                total_candidates.append(amt)
            continue
        if desc and COLL_TOTAL_RE.search(desc):
            continue
        ul = unit.lower()
        if ul in NOTE_MARKERS:
            res["n_notes"] += 1
            continue
        # priced item = has a real unit + (a numeric qty or amount)
        is_item = (unit != "" and ul not in NOTE_MARKERS and (qty is not None or amt is not None))
        if not is_item:
            if desc and unit == "":   # section / sub-group header
                res["n_sections"] += 1
                if len(desc) > 3 and not desc.isdigit() and not BANNER_BAD_RE.match(desc):
                    en_s, vi_s = split_bilingual(get(row, cmap, "description"))
                    sec_txt = (en_s + " " + vi_s).strip() or desc
                    lvl = section_level(get(row, cmap, "ref"), desc)
                    if lvl is None:
                        lvl = (cur_level or 1)
                    sec_stack[:] = [(l, t) for l, t in sec_stack if l < lvl]
                    sec_stack.append((lvl, sec_txt))
                    cur_level = lvl
                    current_section = desc      # hanh vi cu giu nguyen
            continue
        res["n_items"] += 1
        line_amt = amt if amt is not None else ((qty or 0) * (rate_tot or 0))
        res["sum_items"] += line_amt
        # ---- collect the normalized (clean) item for export ----
        en, vi = split_bilingual(get(row, cmap, "description"))
        ITEMS.append({
            "project": label, "source_sheet": name, "excel_row": r + 1,
            "bill_code": name, "section_header": current_section,
            "item_ref": clean(get(row, cmap, "ref")),
            "item_code": clean(get(row, cmap, "code")),
            "category_raw": clean(get(row, cmap, "category")),
            "description_en": en, "description_vi": vi,
            "unit_raw": unit, "unit_canonical": canon_unit(unit),
            "quantity": qty,
            "rate_material": to_num(get(row, cmap, "rate_material")),
            "rate_labour": to_num(get(row, cmap, "rate_labour")),
            "rate_total": rate_tot, "amount": line_amt,
            "block_zone": clean(get(row, cmap, "block")),
            "remark": clean(get(row, cmap, "remark")),
            "section_path": " > ".join(t for _, t in sec_stack[-3:]),
            "zone_hint": zone_hint_of(" > ".join(t for _, t in sec_stack[-3:]),
                                      en, vi),
            # v4 (5 dong Mizuki CC5, spec S2.2): is_priced phai phan anh 'amount'
            # THAT SU duoc ghi cho dong (line_amt), khong chi cot Amount tho (amt).
            # 5 dong B2.1!54-55, B3.2!979, B7.1!57, B8!1164 co unit+qty+rate_total
            # day du (item doc lap, tu mo ta rieng, KHONG phai dong tran/tiep noi)
            # nhung o Amount tho bi trong (loi #REF! lan trong file nguon) -> line_amt
            # da fallback qty*rate_total (>0) trong khi is_priced cu van doc thang
            # amt tho -> False, mau thuan voi 'amount' da hien thi. Sua tong quat:
            # dung line_amt (gia tri thuc te da ghi) cho MOI du an, khong hardcode
            # vi tri. Voi >99% dong (amt hien dien), line_amt == amt nen ket qua
            # khong doi; chi 5 dong Mizuki nay lat False -> True (da kiem chung).
            "is_priced": bool(line_amt),
        })
        # row-level reconciliation
        if qty is not None and rate_tot is not None and amt is not None:
            res["row_checked"] += 1
            if abs(qty * rate_tot - amt) <= max(1.0, abs(amt) * 0.005):
                res["row_ok"] += 1

    res["sheet_total"] = max(total_candidates) if total_candidates else None
    res["status"] = "OK"
    return res

def load_rows(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    out = {}
    for ws in wb.worksheets:
        rows = []
        for row in ws.iter_rows(values_only=True):
            rows.append(row if row else ())
        out[ws.title] = rows
    wb.close()
    return out

# ---------- run ----------
report = io.open(os.path.join(paths.BAOCAO_AUTO, "_spike_report.md"),
                 "w", encoding="utf-8")
def emit(s=""):
    report.write(s + "\n")
    try: print(s)
    except Exception: print(s.encode("ascii", "replace").decode())

for label, path in FILES.items():
    emit("\n" + "=" * 78)
    emit(f"# {label}")
    emit("=" * 78)
    sheets = load_rows(path)
    file_item_sum = 0.0
    rows_checked = rows_ok = 0
    emit(f"{'sheet':22} {'hdr':>4} {'ref':>4} {'items':>6} {'sumItems(bn)':>13} "
         f"{'sheetTot(bn)':>13} {'delta%':>8} {'rowChk':>7} {'row%':>6}")
    emit("-" * 100)
    per_sheet = []
    for name, rows in sheets.items():
        r = parse_sheet(label, name, rows)
        per_sheet.append(r)
        RECON.append({"project": label, "sheet": name, "status": r["status"],
                      "n_items": r["n_items"],
                      "sum_items_bn": round(r["sum_items"] / 1e9, 4),
                      "sheet_total_bn": round(r["sheet_total"] / 1e9, 4) if r["sheet_total"] else None,
                      "row_checked": r["row_checked"], "row_ok": r["row_ok"]})
        if r["status"] != "OK":
            emit(f"{name[:22]:22} {'-':>4} {'-':>4} {'-':>6}  {r['status']}")
            continue
        si = r["sum_items"] / 1e9
        st = (r["sheet_total"] / 1e9) if r["sheet_total"] else None
        delta = ""
        if r["sheet_total"]:
            d = (r["sum_items"] - r["sheet_total"]) / r["sheet_total"] * 100
            delta = f"{d:+.3f}"
        rowpct = (r["row_ok"] / r["row_checked"] * 100) if r["row_checked"] else 0
        emit(f"{name[:22]:22} {r['header_row']:>4} "
             f"{(r['ref_col']+1) if r['ref_col'] is not None else '-':>4} "
             f"{r['n_items']:>6} {si:>13.3f} "
             f"{(f'{st:.3f}' if st is not None else 'n/a'):>13} {delta:>8} "
             f"{r['row_checked']:>7} {rowpct:>5.1f}%")
        file_item_sum += r["sum_items"]
        rows_checked += r["row_checked"]; rows_ok += r["row_ok"]

    emit("-" * 100)
    emit(f"TOTAL items captured across sheets: sum = {file_item_sum/1e9:.3f} bn VND")
    emit(f"Row-level amount=qty*rate check: {rows_ok}/{rows_checked} "
         f"({(rows_ok/rows_checked*100) if rows_checked else 0:.2f}%) match")
    if label in GRAND_TOTALS:
        gt = GRAND_TOTALS[label]
        d = (file_item_sum - gt) / gt * 100
        emit(f"FILE-LEVEL: Sum(all item sheets) = {file_item_sum/1e9:.3f} bn  vs  "
             f"grand total {gt/1e9:.3f} bn  ->  delta {d:+.4f}%")

report.close()

# ================== WRITE CLEAN OUTPUT (Excel + CSV) ==================
import csv
from openpyxl import Workbook

OUTDIR = paths.SILVER
os.makedirs(OUTDIR, exist_ok=True)

COLS = ["project", "source_sheet", "excel_row", "bill_code", "section_header",
        "item_ref", "item_code", "category_raw",
        "description_en", "description_vi", "unit_raw", "unit_canonical",
        "quantity", "rate_material", "rate_labour", "rate_total", "amount",
        "block_zone", "remark", "is_priced", "section_path", "zone_hint"]

# --- CSV (utf-8-sig so Excel opens Vietnamese correctly) ---
csv_path = os.path.join(OUTDIR, "Du_lieu_item_level_sach.csv")
with io.open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=COLS)
    w.writeheader()
    for it in ITEMS:
        w.writerow(it)

# --- Excel: Items sheet + Reconciliation sheet + Project summary ---
wbout = Workbook()
ws = wbout.active
ws.title = "Items (clean)"
ws.append(COLS)
for it in ITEMS:
    ws.append([it.get(c) for c in COLS])
ws.freeze_panes = "A2"

wr = wbout.create_sheet("Reconciliation")
wr.append(["project", "sheet", "status", "n_items", "sum_items_bn",
           "sheet_total_bn", "delta_%", "row_checked", "row_ok", "row_%"])
for rc in RECON:
    delta = ""
    if rc["sheet_total_bn"]:
        delta = round((rc["sum_items_bn"] - rc["sheet_total_bn"]) / rc["sheet_total_bn"] * 100, 3)
    rowpct = round(rc["row_ok"] / rc["row_checked"] * 100, 1) if rc["row_checked"] else ""
    wr.append([rc["project"], rc["sheet"], rc["status"], rc["n_items"],
               rc["sum_items_bn"], rc["sheet_total_bn"], delta,
               rc["row_checked"], rc["row_ok"], rowpct])
wr.freeze_panes = "A2"

wp = wbout.create_sheet("Projects")
wp.append(["project", "n_items", "n_priced", "sum_amount_bn"])
for label in FILES:
    its = [it for it in ITEMS if it["project"] == label]
    priced = [it for it in its if it["is_priced"]]
    wp.append([label, len(its), len(priced),
               round(sum(it["amount"] or 0 for it in priced) / 1e9, 3)])

xlsx_path = os.path.join(OUTDIR, "Du_lieu_item_level_sach.xlsx")
wbout.save(xlsx_path)

print(f"\n[done] report -> _spike_report.md")
print(f"[export] {len(ITEMS)} item rows -> \n  {xlsx_path}\n  {csv_path}")

