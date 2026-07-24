"use client";
import type { EChartsOption } from "echarts";

import { Kpi2Row, KpiFilters } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import { HUB_SEQUENTIAL } from "@/lib/theme.hub";
import BentoCard from "./BentoCard";
import EChart from "./EChart";

const BANDS = ["<5", "5–6", "6–7", "≥7"];

export default function Kpi2Heatmap({ filters }: { filters: KpiFilters }) {
  const { data } = useKpi<Kpi2Row>(2, filters);
  const rows = data?.rows ?? [];

  const yCats = [...new Set(rows.map((r) => `${r.building_type} · ${r.region}`))];
  const points = rows.map((r) => [
    BANDS.indexOf(r.band_label),
    yCats.indexOf(`${r.building_type} · ${r.region}`),
    r.so_du_an,
  ]);
  const maxVal = Math.max(1, ...rows.map((r) => r.so_du_an));

  const option: EChartsOption = {
    grid: { left: 8, right: 8, top: 8, bottom: 40, containLabel: true },
    xAxis: { type: "category", data: BANDS.map((b) => `${b} tr/m²`),
             splitArea: { show: true } },
    yAxis: { type: "category", data: yCats, splitArea: { show: true },
             axisLabel: { color: "#0E1526", fontSize: 10 } },
    visualMap: {
      min: 0, max: maxVal, calculable: false, orient: "horizontal",
      left: "center", bottom: 0, inRange: { color: HUB_SEQUENTIAL },
      textStyle: { color: "#5A6478" },
    },
    series: [{
      type: "heatmap", data: points,
      label: { show: true, color: "#0E1526" },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: "rgba(11,79,217,0.45)" } },
    }],
    tooltip: { position: "top" },
  };

  return (
    <BentoCard
      tag="KPI ②"
      title="Phân bổ theo khoảng đơn giá/m²"
      insight="Số dự án theo 4 khoảng giá × loại hình × vùng (triệu VND/m²)."
      accent="cyan"
      className="col-span-12 lg:col-span-6"
    >
      <EChart option={option} height={300} />
    </BentoCard>
  );
}
