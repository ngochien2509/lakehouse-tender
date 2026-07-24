"""Logic 4 KPI + gate — in-code tuong duong sql/kpi_views.sql.

BAT BIEN (DATA-CONTRACT §3): scaffold day du dong ke ca khi thieu du lieu.
Nhan chinh xac tu Rulebook 08_dashboard (ke ca '(thép)').
"""
from typing import Any

REGIONS = ["Bắc", "Trung", "Nam"]
BANDS = [(1, "<5"), (2, "5–6"), (3, "6–7"), (4, "≥7")]
SCAFFOLD_WG = [
    (1, "Kết cấu", "Móng", True),
    (2, "Kết cấu", "Dầm sàn", True),
    (3, "Kết cấu", "Cột vách", True),
    (4, "Kết cấu thép", "(thép)", True),
    (5, "Hoàn thiện", "Tường", True),
    (6, "Hoàn thiện", "Nền", True),
    (7, "Hoàn thiện", "Trần", True),
    (8, "Kết cấu", "Khác", False),
    (9, "Hoàn thiện", "Khác", False),
]
TOP_N = 5

Row = dict[str, Any]


def building_types(projects: list[Row]) -> list[str]:
    return sorted({p["building_type"] for p in projects if p.get("building_type")})


def kpi1_projects_by_region(projects: list[Row]) -> list[Row]:
    counts: dict[str, int] = {r: 0 for r in REGIONS}
    for p in projects:
        if p.get("region") in counts:
            counts[p["region"]] += 1
    return [
        {"thu_tu": i + 1, "region": r, "so_du_an": counts[r]}
        for i, r in enumerate(REGIONS)
    ]


def kpi2_band_distribution(projects: list[Row],
                           building_type: str | None = None,
                           region: str | None = None) -> list[Row]:
    types = building_types(projects) or ["—"]
    counted: dict[tuple[int, str, str], int] = {}
    for p in projects:
        if p.get("don_gia_m2") is None or p.get("band_key") is None:
            continue
        key = (p["band_key"], p["building_type"], p["region"])
        counted[key] = counted.get(key, 0) + 1
    rows = [
        {"band_key": bk, "band_label": bl, "building_type": t, "region": r,
         "so_du_an": counted.get((bk, t, r), 0)}
        for bk, bl in BANDS
        for t in types
        for r in REGIONS
    ]
    if building_type:
        rows = [x for x in rows if x["building_type"] == building_type]
    if region:
        rows = [x for x in rows if x["region"] == region]
    return rows


def kpi3_top_projects(projects: list[Row],
                      building_type: str | None = None) -> list[Row]:
    out: list[Row] = []
    for t in building_types(projects):
        pool = sorted(
            (p for p in projects
             if p["building_type"] == t and p.get("don_gia_m2") is not None),
            key=lambda p: p["don_gia_m2"], reverse=True,
        )
        for chieu, ranked in (("CAO", pool[:TOP_N]), ("THẤP", list(reversed(pool))[:TOP_N])):
            for i, p in enumerate(ranked, 1):
                out.append({
                    "project_id": p["project_id"], "project_name": p["project_name"],
                    "building_type": t, "region": p["region"], "year": p.get("year"),
                    "don_gia_m2": p["don_gia_m2"], "band_label": p.get("band_label"),
                    "chieu": chieu, "hang": i,
                })
    if building_type:
        out = [x for x in out if x["building_type"] == building_type]
    return out


def kpi4_avg_by_workgroup(projects: list[Row], workgroups: list[Row],
                          building_type: str | None = None) -> list[Row]:
    types = building_types(projects) or ["—"]
    lookup = {
        (w["group_l1"], w["group_l2"], w["building_type"]): w
    for w in workgroups}
    rows: list[Row] = []
    for thu_tu, l1, l2, required in SCAFFOLD_WG:
        for t in types:
            w = lookup.get((l1, l2, t))
            rows.append({
                "thu_tu": thu_tu, "group_l1": l1, "group_l2": l2,
                "is_required": required, "building_type": t,
                "don_gia_m2": w.get("don_gia_m2") if w else None,
                "tong_amount": w.get("tong_amount") if w else None,
                "sum_cfa": w.get("sum_cfa") if w else None,
            })
    if building_type:
        rows = [x for x in rows if x["building_type"] == building_type]
    return rows


def gate(projects: list[Row], workgroups: list[Row],
         now_iso: str | None = None) -> list[Row]:
    from datetime import datetime, timedelta

    k1 = kpi1_projects_by_region(projects)
    k2 = kpi2_band_distribution(projects)
    k3 = kpi3_top_projects(projects)
    k4 = kpi4_avg_by_workgroup(projects, workgroups)
    types = building_types(projects)
    n_types = len(types) or 1

    published = max((p.get("published_at") or "" for p in projects), default="")
    fresh = False
    if published:
        now = datetime.fromisoformat(now_iso) if now_iso else datetime.now()
        try:
            fresh = now - datetime.fromisoformat(published) < timedelta(hours=24)
        except ValueError:
            fresh = False

    checks = [
        ("kpi1_du_3_vung", len(k1) == 3, "phải đúng 3 dòng Bắc/Trung/Nam"),
        ("kpi1_khop_tong", sum(r["so_du_an"] for r in k1) == len(projects),
         "Σ vùng = tổng dự án publish"),
        ("kpi2_full_luoi", len(k2) == 4 * 3 * n_types, "4 band × 3 vùng × N loại hình"),
        ("kpi3_du_2_chieu",
         all(any(r["building_type"] == t and r["chieu"] == "CAO" for r in k3)
             and any(r["building_type"] == t and r["chieu"] == "THẤP" for r in k3)
             for t in types),
         "mỗi loại hình có cả chiều CAO và THẤP"),
        ("kpi4_du_7_dau_muc",
         sum(1 for r in k4 if r["is_required"]) == 7 * n_types,
         "7 đầu mục bắt buộc × N loại hình"),
        ("don_gia_duong",
         all((p.get("don_gia_m2") or 1) > 0 for p in projects),
         "đơn giá/m² > 0 (GE mirror)"),
        ("publish_tuoi_24h", fresh, "dữ liệu publish trong 24h"),
    ]
    return [{"check_name": n, "passed": p, "detail": d} for n, p, d in checks]
