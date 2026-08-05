"use client";
import { useEffect, useState } from "react";

import { fetchPublishedAt } from "./api";

/** Nhịp poll tín hiệu sync — 20s để demo gần-realtime (backend cache 15s). */
const POLL_MS = 20_000;

/** Poll /api/published-at — giá trị đổi = Supabase publish vừa sync xong.
 *  Dùng làm tín hiệu chung: reload KPI, refetch health/mirror, re-embed Superset. */
export function usePublishedAt(): string | null {
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      try {
        const { published_at } = await fetchPublishedAt();
        if (!stopped)
          setPublishedAt((prev) => (prev === published_at ? prev : published_at));
      } catch {
        /* backend tạm mất — giữ giá trị cũ (stale-while-revalidate) */
      }
    };
    tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);
  return publishedAt;
}
