# -*- coding: utf-8 -*-
"""
METADATA SPIKE (throwaway) — extract a clean s_project table from the 5 project-info
Excel files (Mapletree is now Excel, no PDF/OCR needed). Reports which fields are
found vs missing per project. Handles: DỰ ÁN/ĐỊA ĐIỂM/NGÀY NỘP prefix cells, area
labels with values stored as TEXT ('161,729 m2'), hidden foreign-project sheets,
and Mapletree's table layout (CFA = sum of 'Tổng cộng/Total' rows).
"""
import openpyxl, os, re, io
import paths

FOLDER = paths.META_SRC
FILES = {
    "Mizuki CC5":      "CC5- TH THONGTIN.xlsx",
    "Global City CT3": "Global City_CT3_Tong hop thong tin_20260326.xlsx",
    "Yen Phong ESR":   "TH THÔNG TIN DA_BWID ESR.xlsx",
    "Thuan Dao":       "TH THÔNG TIN DA_BWID THUAN DAO.xlsx",
    "Mapletree BG":    "TH THÔNG TIN DA_MAPLETREE.xlsx",
}
YEAR_FROM_FILENAME = {"Global City CT3": 2026}   # 20260326 token; no in-cell date

NORTH = ["bắc ninh", "bắc giang", "hà nội", "ha noi", "hải phòng", "hưng yên",
         "vĩnh phúc", "quảng ninh", "thái nguyên", "nam định", "hải dương"]
CENTRAL = ["đà nẵng", "quảng nam", "bình định", "quy nhơn", "khánh hòa", "nghệ an",
           "thừa thiên", "huế", "quảng ngãi"]
SOUTH = ["hồ chí minh", "hcm", "long an", "bình dương", "đồng nai", "bà rịa",
         "vũng tàu", "cần thơ", "tiền giang", "tây ninh", "bình chánh", "thủ đức",
         "bình trưng"]

def norm(v):
    return "" if v is None else re.sub(r"\s+", " ", str(v).replace("\n", " ")).strip()

def parse_area(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return round(float(v), 2)
    s = str(v).lower()
    for u in ("m²", "m2", "m 2"):
        s = s.replace(u, "")
    s = s.strip().replace(" ", "")
    if not s:
        return None
    if "," in s and "." in s:          # 165,858.2 -> , thousands . decimal
        s = s.replace(",", "")
    elif "," in s:                     # 161,729 -> , thousands
        s = s.replace(",", "")
    elif s.count(".") == 1:            # 3.897 -> . thousands ; 165858.2 -> decimal
        i, f = s.split(".")
        if len(f) == 3 and len(i) <= 3:
            s = i + f
    try:
        return round(float(s), 2)
    except ValueError:
        return None

def region_of(location):
    loc = location.lower()
    for p in NORTH:
        if p in loc:
            return "Bắc", p
    for p in CENTRAL:
        if p in loc:
            return "Trung", p
    for p in SOUTH:
        if p in loc:
            return "Nam", p
    return "?", "?"

def year_from_date(s):
    m = re.search(r"(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})", s or "")
    return int(m.group(3)) if m else None

def load_cells(path):
    """Return (grid{(r,c):value}, cells[(r,c,val)]) for the first VISIBLE sheet."""
    wb = openpyxl.load_workbook(path, data_only=True)
    vis = [ws for ws in wb.worksheets if ws.sheet_state == "visible"] or wb.worksheets
    ws = vis[0]
    grid, cells = {}, []
    for row in ws.iter_rows(values_only=False):
        for c in row:
            if c.value is not None and str(c.value).strip() != "":
                grid[(c.row, c.column)] = c.value
                cells.append((c.row, c.column, c.value))
    wb.close()
    return grid, cells, ws.title

def prefix_val(cells, *prefixes):
    for (r, c, val) in cells:
        s = norm(val)
        for p in prefixes:
            if s.upper().startswith(p.upper()):
                return s.split(":", 1)[1].strip() if ":" in s else s
    return None

def area_label(grid, cells, label):
    for (r, c, val) in cells:
        if norm(val).lower().startswith(label.lower()):
            for cc in range(c + 1, c + 5):          # nearest non-empty to the right
                if (r, cc) in grid:
                    return grid[(r, cc)]
    return None

def table_col_total(grid, cells, header_kw, marker="A"):
    """For breakdown tables: find the column whose header contains header_kw (+ 'm2'),
    then return the value on the top-level total row (col A == marker, e.g. 'A')."""
    col = hdr_row = None
    for (r, c, val) in cells:
        s = norm(val).lower()
        if header_kw in s and "m2" in s:
            col, hdr_row = c, r
            break
    if col is None:
        return None
    for (r, c, val) in cells:
        if c == 1 and norm(val) == marker and r > hdr_row:
            x = grid.get((r, col))
            if isinstance(x, (int, float)):
                return round(float(x), 2)
    return None

def infer_type(all_text):
    t = all_text.lower()
    if any(k in t for k in ["nhà kho", "kho ", "logistics", "nhà xưởng", "xưởng", "công nghiệp"]):
        return "Công nghiệp"
    if any(k in t for k in ["chung cư", "căn hộ", "khu đô thị", "tòa nhà", "mizuki", "nhà ở"]):
        return "Nhà ở cao tầng"
    return "?"

rows, coverage = [], []
for label, fname in FILES.items():
    grid, cells, sheet = load_cells(os.path.join(FOLDER, fname))
    alltext = " ".join(norm(v) for (_, _, v) in cells)

    name = prefix_val(cells, "DỰ ÁN")
    scope = prefix_val(cells, "GÓI THẦU")
    loc = prefix_val(cells, "ĐỊA ĐIỂM")
    submit = prefix_val(cells, "NGÀY NỘP")
    region, prov = region_of(loc or "")
    btype = infer_type((name or "") + " " + (scope or "") + " " + alltext)

    cfa = parse_area(area_label(grid, cells, "Diện tích CFA"))
    nsa = parse_area(area_label(grid, cells, "Diện tích NSA"))
    gfa = parse_area(area_label(grid, cells, "Diện tích GFA"))
    land = parse_area(area_label(grid, cells, "Diện tích đất"))
    # GBA: labeled 'Diện tích GBA' (Global City), else breakdown-table subtotal (Mizuki 'A' row)
    gba = parse_area(area_label(grid, cells, "Diện tích GBA"))
    if gba is None:
        gba = table_col_total(grid, cells, "gba", marker="A")

    # Mapletree fallback: no 'Diện tích CFA' label -> sum 'Tổng cộng / Total' rows (col H)
    if cfa is None:
        tot = 0.0
        for (r, c, val) in cells:
            if "tổng cộng" in norm(val).lower() or norm(val).lower() == "total":
                nums = [grid[(r, cc)] for cc in range(3, 12)
                        if isinstance(grid.get((r, cc)), (int, float))]
                if nums:
                    tot += float(nums[-1])           # rightmost numeric = 'Tổng diện tích sàn'
        if tot:
            cfa = round(tot, 2)

    year = year_from_date(submit) or YEAR_FROM_FILENAME.get(label)
    ysrc = ("NGÀY NỘP" if year_from_date(submit) else
            ("tên file" if label in YEAR_FROM_FILENAME else "—"))

    flags = []
    if not year:  flags.append("THIẾU năm")
    if cfa is None: flags.append("THIẾU CFA")
    if nsa is None: flags.append("thiếu NSA")
    if btype == "?": flags.append("loại hình cần xác nhận")
    if region == "?": flags.append("vùng cần xác nhận")

    rows.append({
        "project_id": label, "project_name": name, "building_type": btype,
        "location": loc, "province": prov, "region": region,
        "year": year, "year_source": ysrc,
        "cfa_m2": cfa, "nsa_m2": nsa, "gfa_m2": gfa, "gba_m2": gba, "land_m2": land,
        "source_file": fname, "flags": "; ".join(flags),
    })
    coverage.append({
        "project": label,
        "name": "✔" if name else "✗", "type": "✔" if btype != "?" else "✗",
        "region": "✔" if region != "?" else "✗", "year": "✔" if year else "✗",
        "CFA": "✔" if cfa is not None else "✗", "NSA": "✔" if nsa is not None else "✗",
        "GFA": "✔" if gfa is not None else "✗", "GBA": "✔" if gba is not None else "✗",
        "land": "✔" if land is not None else "✗",
    })

# ---- print summary (ascii-safe) ----
def p(s):
    try: print(s)
    except Exception: print(s.encode("ascii", "replace").decode())

p("\n=== s_project (clean) ===")
for r in rows:
    p(f"{r['project_id']:16} | {r['building_type']:16} | {r['region']:5} | "
      f"year={r['year']} ({r['year_source']}) | CFA={r['cfa_m2']} | NSA={r['nsa_m2']} "
      f"| flags: {r['flags']}")

p("\n=== Coverage (field found per project) ===")
hdr = ["project", "name", "type", "region", "year", "CFA", "NSA", "GFA", "GBA", "land"]
p("  " + " | ".join(f"{h:8}" for h in hdr))
for cv in coverage:
    p("  " + " | ".join(f"{str(cv[h]):8}" for h in hdr))

# ---- write Excel ----
from openpyxl import Workbook
OUTDIR = paths.SILVER
os.makedirs(OUTDIR, exist_ok=True)
wb = Workbook()
ws = wb.active; ws.title = "s_project (clean)"
COLS = ["project_id", "project_name", "building_type", "location", "province",
        "region", "year", "year_source", "cfa_m2", "nsa_m2", "gfa_m2", "gba_m2",
        "land_m2", "source_file", "flags"]
ws.append(COLS)
for r in rows:
    ws.append([r.get(c) for c in COLS])
wc = wb.create_sheet("Coverage")
wc.append(hdr)
for cv in coverage:
    wc.append([cv[h] for h in hdr])
out = os.path.join(OUTDIR, "Du_lieu_project_metadata_sach.xlsx")
wb.save(out)
p(f"\n[export] {len(rows)} projects -> {out}")
