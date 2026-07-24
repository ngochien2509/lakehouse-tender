"""SS-1 — Mirror 2 bang publish tu Supabase vao Postgres noi bo cua Superset stack.

Ly do (TASKS-E2E.md): Superset can SQL connection; Supabase DB password chua co
(publishable key khong dung duoc cho JDBC) -> mirror REST -> superset-db, ap kpi_views.sql.
Chay lai bat ky luc nao de refresh (idempotent: DROP CASCADE + CREATE + INSERT + views).

Output: backend/scripts/mirror.sql (UTF-8 khong BOM) — ap vao container:
  docker cp mirror.sql superset-db:/tmp/mirror.sql
  docker exec superset-db psql -U superset -d lakehouse -f /tmp/mirror.sql
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.supabase_client import cache  # noqa: E402

PROJECT_COLS = [
    ("project_key", "integer"), ("project_id", "text"), ("project_name", "text"),
    ("building_type", "text"), ("region", "text"), ("year", "integer"),
    ("tong_amount", "double precision"), ("cfa_m2", "double precision"),
    ("don_gia_m2", "double precision"), ("band_key", "integer"),
    ("band_label", "text"), ("published_at", "timestamp"),
]
WG_COLS = [
    ("building_type", "text"), ("work_group_key", "integer"), ("group_l1", "text"),
    ("group_l2", "text"), ("tong_amount", "double precision"),
    ("sum_cfa", "double precision"), ("don_gia_m2", "double precision"),
    ("published_at", "timestamp"),
]
VIEWS_SQL = Path(__file__).resolve().parents[2] / "AgentPrompts" / "sql" / "kpi_views.sql"


def lit(v) -> str:
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def table_sql(name: str, cols: list[tuple[str, str]], rows: list[dict]) -> str:
    ddl = f"DROP TABLE IF EXISTS {name} CASCADE;\n"
    ddl += f"CREATE TABLE {name} (\n  " + ",\n  ".join(
        f"{c} {t}" for c, t in cols) + "\n);\n"
    col_names = ", ".join(c for c, _ in cols)
    for r in rows:
        vals = ", ".join(lit(r.get(c)) for c, _ in cols)
        ddl += f"INSERT INTO {name} ({col_names}) VALUES ({vals});\n"
    return ddl


if __name__ == "__main__":
    snap = cache.get(force=True)
    if snap.status != "ok" or not snap.projects:
        sys.exit("*** Khong doc duoc Supabase — dung lai (khong ghi mirror rong)")
    sql = "SET client_encoding = 'UTF8';\n\n"
    sql += table_sql("p_agg_project", PROJECT_COLS, snap.projects)
    sql += "\n" + table_sql("p_agg_proj_wg", WG_COLS, snap.workgroups)
    sql += "\n-- ===== kpi_views.sql (DATA-CONTRACT §3) =====\n"
    sql += VIEWS_SQL.read_text(encoding="utf-8")
    out = Path(__file__).parent / "mirror.sql"
    out.write_text(sql, encoding="utf-8", newline="\n")
    print(f"OK: {out} ({len(snap.projects)} du an, {len(snap.workgroups)} dong wg, "
          f"published_at={snap.published_at})")
