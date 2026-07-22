# -*- coding: utf-8 -*-
"""boq_parser.py — PORT tu spike_boq.py (da doi soat 9.390/9.390 dong, nguon cua bo bat bien
10.458 dong / 8.024 co gia / Sigma 3.487.539.341.531 VND).
THAY DOI DUY NHAT so voi ban goc: bo tang I/O (khong doc Excel, khong ghi file) — dau vao
la 'rows' (danh sach tuple theo dong, dung nhu iter_rows(values_only=True) tra ve), dau ra
la danh sach item. MOI LUAT NGHIEP VU GIU NGUYEN — sua luat o day la lech bo doi soat.
"""
import re

# ---------- helpers ----------
def clean(v):
    if v is None:
        return ""
    return re.sub(r"\s+", " ", str(v).replace("\n", " ")).strip()


def low(v):
    return clean(v).lower()


NOTE_MARKERS = {"note", "notes", "ghi chu", "ghi chú", "ghichu"}
TOTAL_RE = re.compile(r"(tong cong|tổng cộng|grand total|^total\b|/\s*tong)", re.I)
COLL_TOTAL_RE = re.compile(r"total to collection", re.I)


def to_num(v):
    """Parse so; #REF!/#VALUE!/text/'' -> None."""
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip()
    if s == "" or s.startswith("#"):
        return None
    s = s.replace(",", "")
    try:
        return float(s)
    except ValueError:
        return None

# ---- Chuan hoa ma category (de bai 6.2.5: "fuzzy normalize... gop typo") ----
# Bang 02_cat cua Rulebook liet ke CA 'M SHEET' lan 'M-SHEET' (cung ra SS/ROF/MROF)
# => luat gan ma khong sai, nhung THONG KE bi tach 2 nhom. Cot canonical gop chung lai.
CATEGORY_MAP = {
    "M SHEET": "M-SHEET",       # ca THAT trong 5 file mau (58 + 2 dong)
    "MEVS": "MVES",             # 3 ca de bai neu dich danh (phong bo du lieu lon hon)
    "INFRA": "INFRAS",
    "ULTILITY": "UTILITY",
}


def canon_category(c):
    """Chuan hoa: bo khoang trang thua + viet hoa + gop typo theo bang tren."""
    c = re.sub(r"\s+", " ", clean(c)).upper()
    if not c:
        return ""
    return CATEGORY_MAP.get(c, c)


UNIT_MAP = {"nr": "nos", "no": "nos", "nos": "nos", "nos.": "nos", "cai": "nos",
            "cái": "nos", "piece": "nos", "pcs": "nos", "md": "m", "m": "m",
            "m2": "m2", "m3": "m3", "kg": "kg", "set": "set", "bo": "set",
            "lot": "lot", "ls": "lot", "sum": "sum", "item": "item",
            "points": "point", "point": "point"}


def canon_unit(u):
    u = clean(u).lower()
    if not u:
        return ""
    if " " in u:                     # 'm m2'->'m2' (don vi that = token cuoi)
        u = u.split()[-1]
    return UNIT_MAP.get(u, u)


def split_bilingual(raw):
    """Tach mo ta EN/VN: xuong dong 'EN\\nVN', gach cheo 'EN / VN', hoac chi EN."""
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


SEC_REF_RE = re.compile(r"^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*$")
BANNER_BAD_RE = re.compile(r"^bill\s*\d", re.I)


def section_level(ref, desc):
    ref = clean(ref)
    if ref and SEC_REF_RE.match(ref):
        return ref.count(".") + 1
    d = clean(desc)
    if d and d == d.upper() and len(d) > 3:
        return 1
    return None


ZONE_HINT_PATS = [
    ("BASEMENT",   ["tầng hầm", "basement", "hầm"]),
    ("FOUNDATION", ["móng", "foundation", "đài cọc", "pile cap"]),
    ("ROOF",       ["mái", "roof", "tầng mái", "rooftop"]),
    ("PODIUM",     ["podium", "khối đế"]),
    ("FLOOR",      ["tầng điển hình", "typical floor", "upper floor"]),
    ("PLANT",      ["phòng kỹ thuật", "plant room", "phòng bơm", "phòng máy",
                    "tầng kỹ thuật", "pump room"]),
    ("PARKING",    ["bãi đỗ", "đỗ xe", "parking", "car park"]),
    ("RAMP",       ["dốc xe", "ramp"]),
    ("CORE",       ["lõi thang", "core wall", "lift shaft", "hố thang máy", "hộp gen"]),
]


def _compile_kw(words):
    return [re.compile(r"(?<!\w)" + re.escape(w) + r"(?!\w)", re.UNICODE) for w in words]


ZONE_HINT_COMPILED = [(tok, _compile_kw(ws)) for tok, ws in ZONE_HINT_PATS]


def zone_hint_of(*texts):
    blob = " ".join(low(t) for t in texts if t)
    found = []
    for tok, pats in ZONE_HINT_COMPILED:
        if any(p.search(blob) for p in pats) and tok not in found:
            found.append(tok)
    return "|".join(found)


FIELD_SYNS = [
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
    for i in range(min(max_scan, len(rows))):
        texts = [low(c) for c in rows[i]]
        m = l = t = None
        for ci, tx in enumerate(texts):
            if m is None and "material" in tx:
                m = ci
            elif l is None and ("labour" in tx or "labor" in tx):
                l = ci
            elif t is None and tx == "total":
                t = ci
        if m is not None and l is not None and t is not None and l == m + 1 and t == m + 2:
            return i, m
    return None, None


def detect_header(rows, max_scan=15):
    for i in range(min(max_scan, len(rows))):
        texts = [low(c) for c in rows[i]]
        has_desc = any(any(s in t for s in ["description", "mo ta", "mô tả"]) for t in texts)
        has_measure = any(any(s in t for s in ["unit", "q'ty", "qty", "quantity",
                              "amount", "rate", "khoi luong", "khối lượng"]) for t in texts)
        if has_desc and has_measure:
            return i
    return None


def map_columns(header_cells, sub_cells):
    texts = [low(c) for c in header_cells]
    taken, cmap = set(), {}
    LAST_MATCH = {"qty", "amount"}      # fan-out theo thap/zone -> phai nhat = TOTAL
    for field, syns in FIELD_SYNS:
        matches = [ci for ci, t in enumerate(texts)
                   if ci not in taken and t and any(s in t for s in syns)]
        if not matches:
            continue
        ci = matches[-1] if field in LAST_MATCH else matches[0]
        cmap[field] = ci
        taken.add(ci)
    for ci, t in enumerate(texts):
        if any(s in t for s in ["total rate", "tong don gia", "tổng đơn giá", "total  rate"]):
            cmap["rate_total"] = ci
            break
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
        cmap["rate_total"] = cmap["rate"]
    return cmap, has_sub


def get(row, cmap, field):
    ci = cmap.get(field)
    if ci is None or ci >= len(row):
        return None
    return row[ci]


# ---------- parse 1 sheet ----------
def parse_sheet(label, name, rows):
    """Tra ve (items, stats). PORT: ban goc append vao bien toan cuc ITEMS."""
    items = []
    res = {"sheet": name, "status": "", "header_row": None, "n_data": 0, "n_items": 0,
           "sum_items": 0.0, "sheet_total": None, "row_checked": 0, "row_ok": 0,
           "n_notes": 0, "n_sections": 0}
    hi = detect_header(rows)
    if hi is None:
        k, m = detect_rate_subheader(rows)
        if m is None:
            res["status"] = "NO HEADER (skip)"
            return items, res
        cmap = {"ref": m - 4, "description": m - 3, "unit": m - 2, "qty": m - 1,
                "rate_material": m, "rate_labour": m + 1, "rate_total": m + 2,
                "amount": m + 3}
        res["header_row"] = "pos*"
        data_start = k + 1
    else:
        header = rows[hi]
        sub = rows[hi + 1] if hi + 1 < len(rows) else None
        cmap, has_sub = map_columns(header, sub)
        if "unit" not in cmap:
            res["status"] = "NO UNIT COL -> collection/prelims (skip items)"
            res["header_row"] = hi + 1
            return items, res
        res["header_row"] = hi + 1
        data_start = hi + (2 if has_sub else 1)

    total_candidates = []
    current_section = ""
    sec_stack, cur_level = [], 0
    for r in range(data_start, len(rows)):
        row = rows[r]
        res["n_data"] += 1
        desc = clean(get(row, cmap, "description"))
        unit = clean(get(row, cmap, "unit"))
        amt = to_num(get(row, cmap, "amount"))
        qty = to_num(get(row, cmap, "qty"))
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
        is_item = (unit != "" and ul not in NOTE_MARKERS and (qty is not None or amt is not None))
        if not is_item:
            if desc and unit == "":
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
                    current_section = desc
            continue
        res["n_items"] += 1
        line_amt = amt if amt is not None else ((qty or 0) * (rate_tot or 0))
        res["sum_items"] += line_amt
        en, vi = split_bilingual(get(row, cmap, "description"))
        spath = " > ".join(t for _, t in sec_stack[-3:])
        items.append({
            "project": label, "source_sheet": name, "excel_row": r + 1,
            "bill_code": name, "section_header": current_section,
            "item_ref": clean(get(row, cmap, "ref")),
            "item_code": clean(get(row, cmap, "code")),
            "category_raw": clean(get(row, cmap, "category")),
            "category_canonical": canon_category(get(row, cmap, "category")),
            "description_en": en, "description_vi": vi,
            "unit_raw": unit, "unit_canonical": canon_unit(unit),
            "quantity": qty,
            "rate_material": to_num(get(row, cmap, "rate_material")),
            "rate_labour": to_num(get(row, cmap, "rate_labour")),
            "rate_total": rate_tot, "amount": line_amt,
            "block_zone": clean(get(row, cmap, "block")),
            "remark": clean(get(row, cmap, "remark")),
            "section_path": spath,
            "zone_hint": zone_hint_of(spath, en, vi),
            "is_priced": bool(line_amt),
            "level": cur_level,
        })
        if qty is not None and rate_tot is not None and amt is not None:
            res["row_checked"] += 1
            if abs(qty * rate_tot - amt) <= max(1.0, abs(amt) * 0.005):
                res["row_ok"] += 1

    res["sheet_total"] = max(total_candidates) if total_candidates else None
    res["status"] = "OK"
    return items, res
