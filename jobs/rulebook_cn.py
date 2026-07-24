# -*- coding: utf-8 -*-
"""
rulebook_cn2.py — ENGINE GÁN MÃ v2, bộ Code-New CN-1.1.0
================================================================================
NGUỒN LUẬT DUY NHẤT: 1_Codebook/Rulebook_CodeNew_v1.1.xlsx
Engine KHÔNG chứa luật nghiệp vụ nào trong code — sửa bảng là đổi hành vi.
Từ v1.1, câu đó THÀNH SỰ THẬT: ZONE_HINT_MAP đã chuyển vào sheet 10_zonehint.

GIỮ NGUYÊN từ v1.0 — 3 LÁ CHẮN:
  1. Mọi từ khoá biên dịch thành regex RANH GIỚI TỪ (?<!\\w)kw(?!\\w) — cấm chuỗi con.
  2. First-match-wins theo cột uu_tien — tất định; mỗi ô mã truy về ĐÚNG MỘT dòng luật.
  3. Liên thông CHỈ ĐIỀN ô trống hoặc OTH/OTHR — không đè mã thật, không đè XX/XXX/ZZZ.

MỚI ở v2 — 2 năng lực, cả hai đều là DỮ LIỆU:
  A. Cột `nguon` (04_keyword): whitelist nguồn tín hiệu mỗi luật được phép khớp,
     giá trị trong {desc, seg, parent, section, sheet}, phân cách ';'.
     Ô RỖNG = mọi nguồn = hành vi v1.0. Sinh ra để chặn ổ lỗi "tên mục cha nuốt
     mọi vật liệu" — vật liệu là thuộc tính của DÒNG, không phải của gói thầu.
  B. Cột `loai_tru` (04_keyword): điều kiện PHỦ ĐỊNH, cùng cú pháp và cùng cơ chế
     ranh giới từ. Luật KHÔNG áp dụng nếu văn bản khớp bất kỳ mẫu nào.
     Sinh ra để thu hẹp luật quá rộng mà không phải xoá từ khoá đang đúng chỗ khác.

Luồng: 02_cat → 03_costcode → 04_keyword (T1→T5→T4→T3) → 07_block (T2)
       → 05_lien_thong (lặp ≤3 vòng) → 06_default → ASSERT NOT NULL + vocab.

Chạy TRƯỚC khi dùng: PYTHONUTF8=1 python -m v11.test_v11
Song song, KHÔNG đụng rulebook_cn.py (v1.0) — hai hệ cùng tồn tại để so sánh.
"""
import os
import re
import collections

import openpyxl

import paths

RULEBOOK_CN_VERSION = "CN-1.1.0"
RULES_XLSX = os.path.join(paths.CODEBOOK, "Rulebook_CodeNew_v1.1.xlsx")

FIELDS = ["T1", "T2", "T3", "T4", "T5"]
NO_OVERRIDE = {"XX", "XXX", "ZZZ"}
FILLABLE = {None, "", "OTH", "OTHR"}

NGUON_HOP_LE = {"desc", "seg", "parent", "section", "sheet"}


def compile_kw(words):
    """LÁ CHẮN 1 — regex ranh giới từ cho MỌI từ khoá."""
    return [re.compile(r"(?<!\w)" + re.escape(w) + r"(?!\w)", re.UNICODE) for w in words]


def hit(text, pats):
    return any(p.search(text) for p in pats)


def _s(v):
    return str(v).strip() if v is not None else ""


def _sheet_dicts(wb, name):
    ws = wb[name]
    it = ws.iter_rows(values_only=True)
    hdr = [_s(c) for c in next(it)]
    out = []
    for r in it:
        if r is None or all(c is None or _s(c) == "" for c in r):
            continue
        out.append({hdr[i]: _s(r[i]) if i < len(r) else "" for i in range(len(hdr))})
    return out


def parse_cond(s):
    """Mini-ngôn-ngữ điều kiện: mệnh đề nối ' & ': 'T5=PILE' | 'T5 IN A;B' | 'DESC~kw1|kw2'."""
    out = []
    for cl in [c.strip() for c in s.split("&") if c.strip()]:
        if cl.startswith("DESC~"):
            out.append(("desc", compile_kw(cl[5:].split("|"))))
        elif " IN " in cl:
            f, vals = cl.split(" IN ")
            out.append(("in", f.strip(), set(v.strip() for v in vals.split(";"))))
        elif "=" in cl:
            f, v = cl.split("=")
            out.append(("eq", f.strip(), v.strip()))
        else:
            raise ValueError("Mệnh đề điều kiện lạ: " + cl)
    return out


def _load(path=RULES_XLSX):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    R = {}
    R["vocab"] = collections.defaultdict(set)
    for r in _sheet_dicts(wb, "01_vocab"):
        R["vocab"][r["truong"]].add(r["ma"])
    R["cat"] = {r["category_raw"].upper(): (r["T1"] or None, r["T4"] or None, r["T5"] or None)
                for r in _sheet_dicts(wb, "02_cat")}
    R["cost_prefix"], R["seg_comp"], R["seg_zone"], R["seg_mat"] = {}, [], [], []
    for r in _sheet_dicts(wb, "03_costcode"):
        if r["loai"] == "PREFIX":
            R["cost_prefix"][r["khoa"]] = (r["T1"] or None, r["T4"] or None, r["T5"] or None)
        elif r["loai"] == "SEG_COMP":
            R["seg_comp"].append((r["khoa"], r["T4"]))
        elif r["loai"] == "SEG_ZONE":
            R["seg_zone"].append((r["khoa"], r["T3"]))
        elif r["loai"] == "SEG_MAT":
            R["seg_mat"].append((r["khoa"], r["T5"]))
    kw = collections.defaultdict(list)
    for r in _sheet_dicts(wb, "04_keyword"):
        nguon = {x.strip() for x in r.get("nguon", "").split(";") if x.strip()}
        la = nguon - NGUON_HOP_LE
        if la:
            raise ValueError(f"Luat {r['id']}: nguon la {sorted(la)} "
                             f"(hop le: {sorted(NGUON_HOP_LE)})")
        lt = r.get("loai_tru", "").strip()
        kw[(r["truong"], r["gate_T1"])].append(
            (int(float(r["uu_tien"])), r["id"], r["ma_dich"],
             compile_kw(r["tu_khoa"].split("|")),
             nguon,                                     # rong = moi nguon = hanh vi v1.0
             compile_kw(lt.split("|")) if lt else []))
    for k in kw:
        kw[k].sort(key=lambda x: (x[0], x[1]))
    R["kw"] = kw
    inf = []
    for r in _sheet_dicts(wb, "05_lien_thong"):
        gan = []
        for a in r["gan"].split(";"):
            f, v = a.strip().split("=")
            gan.append((f.strip(), v.strip()))
        inf.append((int(float(r["uu_tien"])), r["id"], parse_cond(r["dieu_kien"]), gan))
    R["infer"] = sorted(inf, key=lambda x: (x[0], x[1]))
    R["defaults"] = sorted(
        [(int(float(r["thu_tu"])), r["truong"],
          parse_cond(r["dieu_kien"]) if r["dieu_kien"] else [], r["ma"])
         for r in _sheet_dicts(wb, "06_default")], key=lambda x: x[0])
    R["block"] = [(re.compile(r["regex"]), r["thay_the"])
                  for r in sorted(_sheet_dicts(wb, "07_block"), key=lambda x: int(float(x["thu_tu"])))]
    R["dash"] = [(int(float(r["thu_tu"])), r["T1"], r["T4"], r["nhom"], r["o"])
                 for r in _sheet_dicts(wb, "08_dashboard")]
    R["dash"].sort(key=lambda x: x[0])
    R["golden"] = _sheet_dicts(wb, "09_golden")
    R["zonehint"] = [(r["token"], r["ma_T3"])
                     for r in sorted(_sheet_dicts(wb, "10_zonehint"),
                                     key=lambda x: int(float(x["thu_tu"])))]
    wb.close()
    return R


_R = None


def rules():
    global _R
    if _R is None:
        _R = _load()
    return _R


# ------------------------------------------------------------------ tín hiệu
def _g(row, key):
    return (row.get(key) or "").strip()


def build_signals(row):
    desc = " ".join([_g(row, "description_vi"), _g(row, "description_en")]).lower()
    parent = _g(row, "parent_desc").lower()
    sect = _g(row, "section_header").lower()
    sheet = " ".join([_g(row, "bill_code"), _g(row, "source_sheet"),
                      _g(row, "block_zone")]).lower()
    return desc, parent, sect, sheet


def parse_cost_code(code):
    c = (code or "").strip().lower()
    if not c:
        return "", []
    head, sep, tail = c.partition("_")
    if not sep:
        parts = c.split(".")
        return parts[0], parts[1:]
    return head, [p for p in tail.split(".") if p]


def _kw_first(R, truong, gate, texts):
    """LÁ CHẮN 2 — first-match-wins theo uu_tien, duyệt NGUỒN ngoài / LUẬT trong.

    v2 thêm 2 lớp chặn, cả hai đều là thuộc tính CỦA TỪNG LUẬT:
      - `nguon` rỗng  => luật xét trên mọi nguồn (hành vi v1.0)
        `nguon` có giá trị => luật CHỈ được xét trên các nguồn đó
      - `loai_tru` khớp => luật bị chặn, đi tiếp luật sau (KHÔNG dừng cả vòng)
    """
    rl = R["kw"].get((truong, gate), [])
    if not rl:
        return None, None, None
    for tag, text in texts:
        if not text:
            continue
        for _, rid, ma, pats, nguon, loai_tru in rl:
            if nguon and tag not in nguon:
                continue
            if not hit(text, pats):
                continue
            if loai_tru and hit(text, loai_tru):
                continue
            return ma, rid, tag
    return None, None, None


def _cond_ok(cond, vals, desc):
    for cl in cond:
        if cl[0] == "desc":
            if not hit(desc, cl[1]):
                return False
        elif cl[0] == "eq":
            if vals.get(cl[1]) != cl[2]:
                return False
        elif cl[0] == "in":
            if vals.get(cl[1]) not in cl[2]:
                return False
    return True


def extract_block(bill_code, sheet=""):
    text = f"{bill_code or ''} {sheet or ''}".upper()
    for pat, tpl in rules()["block"]:
        m = pat.search(text)
        if m:
            return m.expand(tpl)
    return None


# ------------------------------------------------------------------ phân loại
def classify_row(row, trace=None):
    """row: dict 1 dòng item-level → dict 5 trường T1..T5 (NOT NULL, đúng vocab).
    trace (tuỳ chọn): dict được điền {truong: (rule_id, nguồn)} để truy vết từng ô."""
    R = rules()

    def tr(field, rid, src):
        if trace is not None:
            trace[field] = (rid, src)

    cat = _g(row, "category_raw").upper()
    desc, parent, sect, sheet = build_signals(row)
    prefix, segs = parse_cost_code(_g(row, "item_code"))
    seg_txt = " ".join(segs)
    v = {f: None for f in FIELDS}

    # B1 — category_raw (curated)
    if cat in R["cat"]:
        t1, t4, t5 = R["cat"][cat]
        if t1: v["T1"] = t1; tr("T1", "CAT-" + cat, "category")
        if t4: v["T4"] = t4; tr("T4", "CAT-" + cat, "category")
        if t5: v["T5"] = t5; tr("T5", "CAT-" + cat, "category")

    # B2 — cost-code
    if prefix in R["cost_prefix"]:
        t1, t4, t5 = R["cost_prefix"][prefix]
        if v["T1"] is None and t1: v["T1"] = t1; tr("T1", "CPFX-" + prefix, "code")
        if v["T5"] is None and t5: v["T5"] = t5; tr("T5", "CPFX-" + prefix, "code")
        for s, m in R["seg_mat"]:            # ghi đè vô điều kiện (hành vi kế thừa, có golden)
            if s in segs:
                v["T5"] = m; tr("T5", "CSEGM-" + s, "code"); break
        if v["T4"] is None:
            if t4:
                v["T4"] = t4; tr("T4", "CPFX-" + prefix, "code")
            else:
                for s, c in R["seg_comp"]:
                    if s in segs:
                        v["T4"] = c; tr("T4", "CSEGC-" + s, "code"); break
    if v["T3"] is None:
        for s, z in R["seg_zone"]:
            if s in segs:
                v["T3"] = z; tr("T3", "CSEGZ-" + s, "code"); break

    srcs = [("desc", desc), ("parent", parent), ("section", sect), ("sheet", sheet)]

    # B3 — keyword
    if v["T1"] is None:
        ma, rid, tag = _kw_first(R, "T1", "", srcs)
        if ma: v["T1"] = ma; tr("T1", rid, tag)
    if v["T5"] is None:
        ma, rid, tag = _kw_first(R, "T5", "", srcs)
        if ma: v["T5"] = ma; tr("T5", rid, tag)
    if v["T4"] is None and (v["T1"], ) and v["T1"] in ("ST", "SS", "AR", "FF"):
        t4srcs = [("desc", desc), ("seg", seg_txt), ("parent", parent),
                  ("section", sect), ("sheet", sheet)]
        ma, rid, tag = _kw_first(R, "T4", v["T1"], t4srcs)
        if ma: v["T4"] = ma; tr("T4", rid, tag)
    if v["T3"] is None:
        ma, rid, tag = _kw_first(R, "T3", "", [("desc", desc)])
        if ma: v["T3"] = ma; tr("T3", rid, tag)
    if v["T3"] is None:
        hints = set(_g(row, "zone_hint").split("|")) - {""}
        for tok, z in R["zonehint"]:
            if tok in hints:
                v["T3"] = z; tr("T3", "ZHINT-" + tok, "hint"); break
    if v["T3"] is None:
        ma, rid, tag = _kw_first(R, "T3", "", [("seg", seg_txt), ("parent", parent),
                                               ("section", sect), ("sheet", sheet)])
        if ma: v["T3"] = ma; tr("T3", rid, tag)

    # B4 — T2 trích khối
    blk = extract_block(_g(row, "bill_code"), _g(row, "source_sheet"))
    if blk: v["T2"] = blk; tr("T2", "BLK", "sheet")

    # B5 — LIÊN THÔNG: fixed-point ≤3 vòng, LÁ CHẮN 3 (chỉ điền FILLABLE)
    for _round in range(3):
        changed = False
        for _, rid, cond, gan in R["infer"]:
            if _cond_ok(cond, v, desc):
                for f, val in gan:
                    if v[f] in FILLABLE and v[f] != val:
                        v[f] = val; tr(f, rid, "infer"); changed = True
        if not changed:
            break

    # B6 — DEFAULT
    for tt, f, cond, ma in R["defaults"]:
        if v[f] is None and _cond_ok(cond, v, desc):
            v[f] = ma; tr(f, "DF-%02d" % tt, "default")

    # B7 — ASSERT: NOT NULL; T1/T3/T4/T5 đúng vocab đóng; T2 vocab MỞ (chỉ NOT NULL)
    for f in FIELDS:
        if not v[f]:
            raise ValueError(f"{f} rỗng — vi phạm NOT NULL")
        if f != "T2" and v[f] not in R["vocab"][f]:
            raise ValueError(f"{f}={v[f]!r} ngoài từ vựng 01_vocab")
    return v


def combined_code(v):
    """Mã tổ hợp 5 trường — CHỈ hiển thị, không phải khoá join."""
    return "-".join([v["T1"], v["T2"], v["T3"], v["T4"], v["T5"]])


def dashboard_cell(v):
    for _, t1, t4, nhom, o in rules()["dash"]:
        if v["T1"] == t1 and (t4 == "*" or v["T4"] == t4):
            return nhom, o
    return "", ""
