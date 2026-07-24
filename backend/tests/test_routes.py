import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import supabase_client  # noqa: E402
from app.main import app  # noqa: E402

FIX = Path(__file__).parent / "fixtures"


@pytest.fixture(autouse=True)
def seeded_cache(monkeypatch):
    snap = supabase_client.DataSnapshot(
        projects=json.loads((FIX / "p_agg_project.json").read_text(encoding="utf-8-sig")),
        workgroups=json.loads((FIX / "p_agg_proj_wg.json").read_text(encoding="utf-8-sig")),
        published_at="2026-07-22T14:56:51",
        status="ok",
    )
    monkeypatch.setattr(supabase_client.cache, "get", lambda force=False: snap)
    yield


client = TestClient(app)


def test_kpi_routes_never_fail():
    for n in range(1, 5):
        r = client.get(f"/api/kpi/{n}")
        assert r.status_code == 200
        body = r.json()
        assert body["kpi"] == n
        assert body["rows"]


def test_kpi1_shape():
    rows = client.get("/api/kpi/1").json()["rows"]
    assert [r["so_du_an"] for r in rows] == [2, 0, 3]


def test_media_prompt_has_real_numbers():
    body = client.get("/api/media/prompt-preview", params={"kind": "image"}).json()
    assert body["data_snapshot"] == {
        "n_bac": 2, "n_trung": 0, "n_nam": 3, "tong": 5,
        "min_dgm2": 4.29, "max_dgm2": 7.19,
    }
    assert "2 cụm tháp phía Bắc" in body["prompt"]


def test_media_generate_501():
    assert client.post("/api/media/generate").status_code == 501


def test_guest_token_503_without_uuid(monkeypatch):
    from app import config
    monkeypatch.setattr(config, "SUPERSET_DASHBOARD_EMBED_UUID", "")
    r = client.get("/api/superset/guest-token")
    assert r.status_code == 503
