"use client";
import type { EChartsOption } from "echarts";

import { Kpi1Row } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import BentoCard from "./BentoCard";
import CountUp from "./CountUp";
import EChart from "./EChart";

const SCAFFOLD: Kpi1Row[] = [
  { thu_tu: 1, region: "Bắc", so_du_an: 0 },
  { thu_tu: 2, region: "Trung", so_du_an: 0 },
  { thu_tu: 3, region: "Nam", so_du_an: 0 },
];
// Mỗi vùng 1 màu — giảm độ phủ xanh (Bắc cyan · Trung amber · Nam emerald)
const REGION_COLOR: Record<string, string> = {
  "Bắc": "#41C0F2", "Trung": "#F5B31A", "Nam": "#34D399",
};

export default function Kpi1Regions() {
  const { data } = useKpi<Kpi1Row>(1);
  const rows = data?.rows?.length ? data.rows : SCAFFOLD;
  const total = rows.reduce((s, r) => s + r.so_du_an, 0);

  const option: EChartsOption = {
    series: [{
      type: "pie",
      radius: "68%",
      itemStyle: { borderColor: "#FFFFFF", borderWidth: 2 },
      label: {
        show: true, position: "outside", color: "#0E1526",
        formatter: "{b}: {c} dự án",
      },
      labelLine: { show: true, length: 14, length2: 10 },
      data: rows.map((r) => ({
        name: r.region, value: r.so_du_an,
        itemStyle: { color: REGION_COLOR[r.region] },
      })),
    }],
    tooltip: { trigger: "item", formatter: "{b}: {c} dự án ({d}%)" },
  };

  return (
    <BentoCard
      tag="KPI ①"
      title="Tổng số dự án theo 3 vùng"
      insight="Luôn đủ 3 vùng — vùng chưa có dự án hiển thị 0."
      accent="blue"
      className="col-span-12 lg:col-span-6"
    >
      <div className="grid grid-cols-3 gap-3 mb-3">
        {rows.map((r) => (
          <div key={r.region}
               className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3 text-center">
            <p className="text-xs text-[var(--text-muted)] flex items-center justify-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full"
                    style={{ background: REGION_COLOR[r.region] }} />
              {r.region}
            </p>
            <CountUp value={r.so_du_an}
                     className="font-head font-mono-num text-3xl text-[var(--text-primary)]" />
          </div>
        ))}
      </div>
      <EChart option={option} height={210} />
    </BentoCard>
  );
}
