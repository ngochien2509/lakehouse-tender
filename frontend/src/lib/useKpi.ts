"use client";
import { useCallback, useEffect, useRef, useState } from "react";

import { fetchKpi, fetchPublishedAt, KpiFilters, KpiResponse } from "./api";

const POLL_MS = 20_000; // DATA-CONTRACT §4b: poll published_at, không dùng Realtime
// (20s + backend cache 15s → độ trễ E2E tối đa ~35s, đủ gần-realtime cho demo)

/** Fetch KPI n theo filter; refetch khi filter đổi hoặc published_at đổi (poll 60s). */
export function useKpi<T>(n: number, filters: KpiFilters = {}) {
  const [data, setData] = useState<KpiResponse<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const publishedRef = useRef<string | null>(null);
  const filterKey = JSON.stringify(filters);

  const load = useCallback(() => {
    fetchKpi<T>(n, JSON.parse(filterKey) as KpiFilters)
      .then((d) => {
        publishedRef.current = d.published_at;
        setData(d);
        setError(null);
      })
      .catch((e) => setError(String(e)));
  }, [n, filterKey]);

  useEffect(() => {
    load();
    const timer = setInterval(async () => {
      try {
        const { published_at } = await fetchPublishedAt();
        if (published_at !== publishedRef.current) load();
      } catch {
        /* backend tạm mất — giữ data cũ (stale-while-revalidate) */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  return { data, error, reload: load };
}
