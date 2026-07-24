"use client";
import type { EChartsOption } from "echarts";

import { Kpi3Row, KpiFilters } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import BentoCard from "./BentoCard";
import EChart from "./EChart";

export default function Kpi3TopBars({ filters }: { filters: KpiFilters }) {
  const { data } = useKpi<Kpi3Row>(3, { building_type: filters.building_type });
  const rows = data?.rows ?? [];

  const byProject = new Map<string, { cao?: number; thap?: number; label: string }>();
  for (const r of rows) {
    const cur = byProject.get(r.project_id) ??
      { label: `${r.project_name.slice(0, 24)} (${r.building_type})` };
    if (r.chieu === "CAO") cur.cao = r.don_gia_m2;
    else cur.thap = r.don_gia_m2;
    byProject.set(r.project_id, cur);
  }
  const vals = [...byProject.values()];
  const fmt = (v: number | null) => (v != null ? v.toFixed(2) : "");

  const option: EChartsOption = {
    grid: { left: 8, right: 40, top: 28, bottom: 8, containLabel: true },
    legend: { data: ["CAO", "THẤP"], top: 0 },
    xAxis: { type: "value",
             axisLabel: { formatter: (v: number) => `${Math.abs(v)}` } },
    yAxis: { type: "category", data: vals.map((v) => v.label),
             axisLabel: { fontSize: 10, color: "#0E1526" } },
    series: [
      { name: "CAO", type: "bar", stack: "t",
        data: vals.map((v) => v.cao ?? null), color: "#F5B31A",
        itemStyle: { borderRadius: [0, 6, 6, 0] },
        label: { show: true, position: "right", color: "#F5B31A",
                 formatter: (p) => fmt(p.value as number | null) } },
      { name: "THẤP", type: "bar", stack: "t",
        data: vals.map((v) => (v.thap != null ? -v.thap : null)), color: "#41C0F2",
        itemStyle: { borderRadius: [6, 0, 0, 6] },
        label: { show: true, position: "left", color: "#41C0F2",
                 formatter: (p) => fmt(Math.abs(Number(p.value ?? 0)) || null) } },
    ],
    tooltip: { trigger: "axis",
               valueFormatter: (v) => `${Math.abs(Number(v ?? 0)).toFixed(2)} tr/m²` },
  };

  return (
    <BentoCard
      tag="KPI ③"
      title="Top dự án đơn giá/m² cao / thấp nhất"
      insight="Amber = chiều CAO · Cyan = chiều THẤP (triệu VND/m², top 5 mỗi chiều)."
      accent="amber"
      className="col-span-12 lg:col-span-6"
    >
      <EChart option={option} height={300} />
    </BentoCard>
  );
}
