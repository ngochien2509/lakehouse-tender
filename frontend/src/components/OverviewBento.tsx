"use client";
import { useMemo } from "react";
import { motion } from "framer-motion";
import type { EChartsOption } from "echarts";
import { ShieldCheck, ShieldAlert } from "lucide-react";

import { Kpi1Row, Kpi3Row, KpiFilters } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import CountUp from "./CountUp";
import EChart from "./EChart";

/** Row tổng quan bento 3 cột + lưới card dự án — bố cục theo reference dashboard
 *  (Projects Summary · Events · Emission) map sang dữ liệu thật HUB:
 *  ① donut miền + bars dải đơn giá ② gate checks publish ③ đơn giá + bar theo năm. */

export interface GateCheck {
  check_name: string;
  passed: boolean;
  detail: string;
}
export interface HealthInfo {
  status: string;
  supabase?: string;
  superset?: string;
  published_at: string | null;
  gate?: GateCheck[];
  gate_summary?: string;
}

const REGION_COLOR: Record<string, string> = {
  "Bắc": "#41C0F2", "Trung": "#F5B31A", "Nam": "#34D399",
};
const PALETTE = ["#0B4FD9", "#0E9FD8", "#E09C00", "#0EAA6E", "#7C3AED", "#E0483E"];

export default function OverviewBento({
  health,
  filters,
}: {
  health: HealthInfo | null;
  filters: KpiFilters;
}) {
  const k1 = useKpi<Kpi1Row>(1);
  const k3 = useKpi<Kpi3Row>(3, filters);

  // Dedupe CAO/THẤP → 1 dòng/dự án (cùng adapter logic VnProjectMap)
  const projects = useMemo(() => {
    const seen = new Map<string, Kpi3Row>();
    for (const r of k3.data?.rows ?? []) if (!seen.has(r.project_id)) seen.set(r.project_id, r);
    return [...seen.values()];
  }, [k3.data]);

  const regionRows = useMemo(() => k1.data?.rows ?? [], [k1.data]);
  const total = regionRows.reduce((s, r) => s + r.so_du_an, 0);
  const avg = projects.length
    ? projects.reduce((s, r) => s + r.don_gia_m2, 0) / projects.length : null;
  const max = projects.length
    ? projects.reduce((a, b) => (a.don_gia_m2 > b.don_gia_m2 ? a : b)) : null;
  const min = projects.length
    ? projects.reduce((a, b) => (a.don_gia_m2 < b.don_gia_m2 ? a : b)) : null;

  const bands = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projects) if (p.band_label) m.set(p.band_label, (m.get(p.band_label) ?? 0) + 1);
    return [...m.entries()];
  }, [projects]);
  const bandMax = Math.max(1, ...bands.map(([, n]) => n));

  const donutOption = useMemo<EChartsOption>(() => ({
    series: [{
      type: "pie",
      radius: ["66%", "88%"],
      itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 8 },
      label: { show: false },
      labelLine: { show: false },
      data: regionRows.map((r) => ({
        name: r.region, value: r.so_du_an,
        itemStyle: { color: REGION_COLOR[r.region] },
      })),
    }],
    tooltip: { trigger: "item", formatter: "{b}: {c} dự án ({d}%)" },
  }), [regionRows]);

  const yearOption = useMemo<EChartsOption>(() => {
    const by = new Map<number, { s: number; n: number }>();
    for (const p of projects) {
      if (p.year == null) continue;
      const e = by.get(p.year) ?? { s: 0, n: 0 };
      e.s += p.don_gia_m2; e.n += 1;
      by.set(p.year, e);
    }
    const ys = [...by.entries()].sort((a, b) => a[0] - b[0]);
    // Đủ ≥2 năm → avg theo năm; thiếu → bar theo từng dự án
    const cats = ys.length >= 2 ? ys.map(([y]) => String(y)) : projects.map((p) => p.project_id);
    const vals = ys.length >= 2
      ? ys.map(([, e]) => Number((e.s / e.n).toFixed(2)))
      : projects.map((p) => p.don_gia_m2);
    return {
      grid: { left: 8, right: 8, top: 12, bottom: 0, containLabel: true },
      xAxis: {
        type: "category", data: cats,
        axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { color: "#5A6478", fontSize: 10, rotate: cats.length > 4 ? 24 : 0 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "rgba(14, 21, 38, 0.06)" } },
        axisLabel: { color: "#8A93A6", fontSize: 10 },
      },
      series: [{
        type: "bar", data: vals, barWidth: "55%",
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: (p) => PALETTE[p.dataIndex % PALETTE.length],
        },
      }],
      tooltip: { trigger: "item", valueFormatter: (v) => `${v} tr/m²` },
    };
  }, [projects]);

  const gate = health?.gate ?? [];
  const passCount = gate.filter((g) => g.passed).length;
  const failCount = gate.length - passCount;
  const pubDay = health?.published_at ? new Date(health.published_at) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* ── Row A: 3 cột bento ── */}
      <div className="grid grid-cols-12 gap-4 items-stretch">
        {/* ① Tổng quan dự án: donut miền + bars dải đơn giá */}
        <motion.section whileHover={{ y: -5, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        className="col-span-12 lg:col-span-4 bento glass-blue stat-card relative overflow-hidden p-4 flex flex-col gap-3">
          <p className="text-xs tracking-widest uppercase text-[var(--text-muted)]">Tổng quan dự án</p>
          <div className="flex items-center gap-4">
            <div className="relative h-[150px] w-[150px] shrink-0">
              <EChart option={donutOption} height={150} />
              <div className="absolute inset-0 grid place-items-center pointer-events-none">
                <div className="text-center">
                  <CountUp value={total} className="font-head font-mono-num text-4xl font-extrabold text-[var(--text-primary)]" />
                  <p className="text-[10px] text-[var(--muted-ink)] -mt-1">Dự án</p>
                </div>
              </div>
            </div>
            <ul className="flex-1 flex flex-col gap-1.5 text-sm">
              {regionRows.map((r) => (
                <li key={r.region} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: REGION_COLOR[r.region] }} />
                  <span className="text-[var(--text-muted)]">Miền {r.region}</span>
                  <CountUp value={r.so_du_an}
                           className="ml-auto font-head font-mono-num text-lg font-extrabold text-[var(--text-primary)]" />
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-[var(--border-glass)] pt-3">
            <p className="text-xs tracking-widest uppercase text-[var(--text-muted)] mb-2">Phân bố dải đơn giá</p>
            <ul className="flex flex-col gap-1.5">
              {bands.length ? bands.map(([label, n], i) => (
                <li key={label} className="flex items-center gap-2 text-xs">
                  <span className="w-24 shrink-0 truncate text-[var(--text-muted)]">{label} tr/m²</span>
                  <span className="flex-1 h-1.5 rounded-full bg-[rgba(14,21,38,0.06)]">
                    <span className="band-bar block h-full rounded-full"
                          style={{ width: `${(n / bandMax) * 100}%`, background: PALETTE[i % PALETTE.length],
                                   animationDelay: `${i * 90}ms` }} />
                  </span>
                  <span className="w-5 text-right font-head font-mono-num text-sm font-extrabold">{n}</span>
                </li>
              )) : <li className="text-xs text-[var(--muted-ink)]">—</li>}
            </ul>
          </div>
        </motion.section>

        {/* ② Sự kiện kiểm định dữ liệu (gate checks publish) */}
        <motion.section whileHover={{ y: -5, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        className="col-span-12 lg:col-span-4 bento glass-amber stat-card relative overflow-hidden p-4 flex flex-col gap-3">
          <p className="text-xs tracking-widest uppercase text-[var(--text-muted)]">Kiểm định dữ liệu</p>
          <div className="flex gap-6">
            {[
              { v: passCount as number | string, l: "PASS", c: "text-[var(--accent-emerald)]" },
              { v: failCount as number | string, l: "FAIL", c: failCount ? "text-[var(--danger)]" : "text-[var(--muted-ink)]" },
              { v: (gate.length || "—") as number | string, l: "gate checks", c: "text-[var(--accent-amber)]" },
            ].map((s) => (
              <div key={s.l}>
                <p className={`font-head font-mono-num text-3xl font-extrabold ${s.c}`}>
                  {typeof s.v === "number" ? <CountUp value={s.v} /> : s.v}
                </p>
                <p className="text-[10px] text-[var(--muted-ink)]">{s.l}</p>
              </div>
            ))}
          </div>
          <ul className="flex-1 flex flex-col gap-2 overflow-y-auto max-h-72 pr-1">
            {gate.length ? gate.map((g, i) => (
              <li key={g.check_name}
                  className="reveal flex items-center gap-2.5 rounded-lg px-3 py-2"
                  style={{
                    borderLeft: `3px solid ${PALETTE[i % PALETTE.length]}`,
                    background: `${PALETTE[i % PALETTE.length]}10`,
                    animationDelay: `${i * 70}ms`,
                  }}>
                {g.passed
                  ? <ShieldCheck size={14} className="shrink-0 text-[var(--accent-emerald)]" />
                  : <ShieldAlert size={14} className="shrink-0 text-[var(--danger)]" />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{g.check_name}</p>
                  <p className="text-[10px] text-[var(--muted-ink)] truncate">{g.detail}</p>
                </div>
                {pubDay && (
                  <div className="shrink-0 rounded-md bg-white/80 border border-[var(--border-glass)] px-1.5 py-0.5 text-center">
                    <p className="font-mono-num text-xs font-bold leading-none">{pubDay.getDate()}</p>
                    <p className="text-[8px] text-[var(--muted-ink)]">Thg {pubDay.getMonth() + 1}</p>
                  </div>
                )}
              </li>
            )) : (
              <li className="text-xs text-[var(--warning)]">● backend offline — chưa có gate check</li>
            )}
          </ul>
        </motion.section>

        {/* ③ Đơn giá: big numbers + bar màu theo năm/dự án */}
        <motion.section whileHover={{ y: -5, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        className="col-span-12 lg:col-span-4 bento glass-emerald stat-card relative overflow-hidden p-4 flex flex-col gap-3">
          <p className="text-xs tracking-widest uppercase text-[var(--text-muted)]">Suất đầu tư /m²</p>
          <div className="flex gap-6 flex-wrap">
            <div>
              <p className="font-head font-mono-num text-3xl font-extrabold text-[var(--accent-amber)]">
                {max ? <CountUp value={max.don_gia_m2} decimals={2} /> : "—"}
                <span className="text-xs text-[var(--muted-ink)] font-normal"> tr/m²</span>
              </p>
              <p className="text-[10px] text-[var(--muted-ink)] truncate">Cao nhất · {max?.project_id ?? "—"}</p>
            </div>
            <div>
              <p className="font-head font-mono-num text-3xl font-extrabold text-[var(--accent-emerald)]">
                {min ? <CountUp value={min.don_gia_m2} decimals={2} /> : "—"}
                <span className="text-xs text-[var(--muted-ink)] font-normal"> tr/m²</span>
              </p>
              <p className="text-[10px] text-[var(--muted-ink)] truncate">Thấp nhất · {min?.project_id ?? "—"}</p>
            </div>
            <div>
              <p className="font-head font-mono-num text-3xl font-extrabold text-[var(--primary)]">
                {avg ? <CountUp value={avg} decimals={2} /> : "—"}
                <span className="text-xs text-[var(--muted-ink)] font-normal"> tr/m²</span>
              </p>
              <p className="text-[10px] text-[var(--muted-ink)]">Trung bình danh mục</p>
            </div>
          </div>
          <div className="flex-1 min-h-[190px]">
            <EChart option={yearOption} height={210} />
          </div>
        </motion.section>
      </div>

    </div>
  );
}
