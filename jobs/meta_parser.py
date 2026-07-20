# -*- coding: utf-8 -*-
"""meta_parser.py — PORT tu spike_meta.py (bo tang I/O). Trich s_project tu luoi o metadata.
Dau vao: grid {(row,col): value} + cells [(row,col,value)] theo thu tu row-major cua
SHEET DAU TIEN CON HIEN THI. Moi luat giu nguyen ban goc."""
import re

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
    if "," in s and "." in s:
        s = s.replace(",", "")
    elif "," in s:
        s = s.replace(",", "")
    elif s.count(".") == 1:
        i, f = s.split(".")
        if len(f) == 3 and len(i) <= 3:
            s = i + f
    try:
        return round(float(s), 2)
    except ValueError:
        return None


def region_of(location):
    loc = (location or "").lower()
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
            for cc in range(c + 1, c + 5):
                if (r, cc) in grid:
                    return grid[(r, cc)]
    return None


def table_col_total(grid, cells, header_kw, marker="A"):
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


def build_project(label, grid, cells, year_from_filename=None):
    """Tra ve 1 dict s_project cho 1 du an."""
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
    gba = parse_area(area_label(grid, cells, "Diện tích GBA"))
    if gba is None:
        gba = table_col_total(grid, cells, "gba", marker="A")

    if cfa is None:                       # Mapletree: khong co nhan CFA -> cong cac dong 'Tong cong/Total'
        tot = 0.0
        for (r, c, val) in cells:
            if "tổng cộng" in norm(val).lower() or norm(val).lower() == "total":
                nums = [grid[(r, cc)] for cc in range(3, 12)
                        if isinstance(grid.get((r, cc)), (int, float))]
                if nums:
                    tot += float(nums[-1])
        if tot:
            cfa = round(tot, 2)

    year = year_from_date(submit) or year_from_filename
    return {"project_id": label, "project_name": name, "building_type": btype,
            "region": region, "province": prov, "year": year,
            "cfa_m2": cfa, "nsa_m2": nsa, "gfa_m2": gfa, "gba_m2": gba, "land_m2": land}
