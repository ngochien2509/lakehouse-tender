"""Doc 2 bang publish tu Supabase REST (RLS anon read-only).

Cache in-memory theo CACHE_TTL_SECONDS; invalidate khi published_at doi
(DATA-CONTRACT-DASHBOARD.md §4b — khong dung Supabase Realtime vi bang bi overwrite).
"""
import time
from dataclasses import dataclass, field
from typing import Any

import httpx

from . import config

TABLES = ("p_agg_project", "p_agg_proj_wg")


@dataclass
class DataSnapshot:
    projects: list[dict[str, Any]] = field(default_factory=list)
    workgroups: list[dict[str, Any]] = field(default_factory=list)
    published_at: str | None = None
    status: str = "ok"  # ok | degraded


class SupabaseCache:
    def __init__(self) -> None:
        self._snap: DataSnapshot | None = None
        self._fetched_at: float = 0.0

    def _headers(self) -> dict[str, str]:
        return {
            "apikey": config.SUPABASE_KEY,
            "Authorization": f"Bearer {config.SUPABASE_KEY}",
        }

    def _fetch_table(self, client: httpx.Client, table: str) -> list[dict[str, Any]]:
        r = client.get(
            f"{config.SUPABASE_URL}/rest/v1/{table}",
            params={"select": "*"},
            headers=self._headers(),
            timeout=10.0,
        )
        r.raise_for_status()
        return r.json()

    def get(self, force: bool = False) -> DataSnapshot:
        now = time.monotonic()
        if not force and self._snap and now - self._fetched_at < config.CACHE_TTL_SECONDS:
            return self._snap
        try:
            with httpx.Client() as client:
                projects = self._fetch_table(client, "p_agg_project")
                workgroups = self._fetch_table(client, "p_agg_proj_wg")
            published = max(
                (r.get("published_at") for r in projects if r.get("published_at")),
                default=None,
            )
            self._snap = DataSnapshot(projects, workgroups, published, "ok")
            self._fetched_at = now
        except Exception:
            if self._snap:  # stale-while-revalidate
                self._snap = DataSnapshot(
                    self._snap.projects, self._snap.workgroups,
                    self._snap.published_at, "degraded",
                )
            else:
                self._snap = DataSnapshot(status="degraded")
            self._fetched_at = now
        return self._snap


cache = SupabaseCache()
