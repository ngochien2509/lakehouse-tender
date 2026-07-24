import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import kpi_service  # noqa: E402

FIX = Path(__file__).parent / "fixtures"


@pytest.fixture(scope="module")
def projects():
    return json.loads((FIX / "p_agg_project.json").read_text(encoding="utf-8-sig"))


@pytest.fixture(scope="module")
def workgroups():
    return json.loads((FIX / "p_agg_proj_wg.json").read_text(encoding="utf-8-sig"))


def test_kpi1_always_3_regions(projects):
    rows = kpi_service.kpi1_projects_by_region(projects)
    assert [r["region"] for r in rows] == ["Bắc", "Trung", "Nam"]
    assert [r["so_du_an"] for r in rows] == [2, 0, 3]
    assert sum(r["so_du_an"] for r in rows) == len(projects)


def test_kpi1_empty_still_3_rows():
    rows = kpi_service.kpi1_projects_by_region([])
    assert len(rows) == 3
    assert all(r["so_du_an"] == 0 for r in rows)


def test_kpi2_full_grid(projects):
    rows = kpi_service.kpi2_band_distribution(projects)
    assert len(rows) == 4 * 3 * 2  # 4 band x 3 vung x 2 loai hinh
    assert sum(r["so_du_an"] for r in rows) == 5


def test_kpi2_filter(projects):
    rows = kpi_service.kpi2_band_distribution(projects, building_type="Công nghiệp")
    assert len(rows) == 4 * 3
    assert sum(r["so_du_an"] for r in rows) == 3


def test_kpi3_both_directions_per_type(projects):
    rows = kpi_service.kpi3_top_projects(projects)
    for t in kpi_service.building_types(projects):
        assert any(r["building_type"] == t and r["chieu"] == "CAO" for r in rows)
        assert any(r["building_type"] == t and r["chieu"] == "THẤP" for r in rows)
    assert all(r["hang"] <= kpi_service.TOP_N for r in rows)


def test_kpi3_cao_max_is_rank1(projects):
    rows = kpi_service.kpi3_top_projects(projects, building_type="Nhà ở cao tầng")
    cao1 = next(r for r in rows if r["chieu"] == "CAO" and r["hang"] == 1)
    assert cao1["project_id"] == "Mizuki CC5"  # 7.19 trieu/m2


def test_kpi4_scaffold(projects, workgroups):
    rows = kpi_service.kpi4_avg_by_workgroup(projects, workgroups)
    required = [r for r in rows if r["is_required"]]
    assert len(required) == 7 * 2
    assert not any(r["group_l1"] == "NA" for r in rows)  # NA bi loai
    filled = [r for r in required if r["don_gia_m2"] is not None]
    assert len(filled) == 7 * 2  # fixture co du 7 dau muc x 2 loai hinh


def test_gate_with_fixture(projects, workgroups):
    checks = kpi_service.gate(projects, workgroups, now_iso="2026-07-22T20:00:00")
    by_name = {c["check_name"]: c["passed"] for c in checks}
    assert len(checks) == 7
    assert by_name["kpi1_du_3_vung"]
    assert by_name["kpi1_khop_tong"]
    assert by_name["kpi2_full_luoi"]
    assert by_name["kpi3_du_2_chieu"]
    assert by_name["kpi4_du_7_dau_muc"]
    assert by_name["don_gia_duong"]
    assert by_name["publish_tuoi_24h"]  # 20:00 cung ngay publish 14:56
