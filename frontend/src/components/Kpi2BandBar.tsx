"use client";
import { useMemo } from "react";
import type { EChartsOption } from "echarts";

import { Kpi2Row, Kpi3Row, KpiFilters } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import { toBandBarData } from "@/lib/toBandBar";
import BentoCard from "./BentoCard";
import BarBreaks from "./charts/BarBreaks";

type TooltipParam = {
  axisValueLabel?: string;
  marker?: string;
  seriesName?: string;
  value?: number;
};

/** KPI② dạng grouped bar theo mẫu echarts bar-breaks-simple — thay heatmap.
 *  4 band cố định chung cho mọi loại hình (adapter toBandBarData); tooltip
 *  nối KPI③ để hover mỗi cột thấy DỰ ÁN — GIÁ tr/m² · NĂM trong band đó. */
export default function Kpi2BandBar({ filters }: { filters: KpiFilters }) {
  const { data } = useKpi<Kpi2Row>(2, filters);
  const k3 = useKpi<Kpi3Row>(3, filters);
  const band = useMemo(() => toBandBarData(data?.rows ?? []), [data]);

  // "band|loại hình" → ["Tên dự án — 6.60 tr/m² · 2024", …] (KPI③ có thể lặp
  // project ở 2 chiều CAO/THẤP → dedupe theo dòng)
  const projectsByCell = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const r of k3.data?.rows ?? []) {
      if (!r.band_label) continue;
      const key = `${r.band_label} tr/m²|${r.building_type}`;
      const line = `${r.project_name} — ${r.don_gia_m2.toFixed(2)} tr/m²${
        r.year ? ` · ${r.year}` : ""}`;
      const list = map.get(key) ?? [];
      if (!list.includes(line)) list.push(line);
      map.set(key, list);
    }
    return map;
  }, [k3.data]);

  const extra = useMemo<EChartsOption>(() => ({
    tooltip: {
      formatter: (raw: unknown) => {
        const list = (Array.isArray(raw) ? raw : [raw]) as TooltipParam[];
        const head = list[0]?.axisValueLabel ?? "";
        const parts = [`<b>${head}</b>`];
        for (const p of list) {
          parts.push(
            `${p.marker ?? ""} ${p.seriesName}: <b>${p.value ?? 0}</b> dự án`,
          );
          for (const line of projectsByCell.get(`${head}|${p.seriesName}`) ?? [])
            parts.push(
              `<span style="opacity:.72;font-size:11px;margin-left:14px">↳ ${line}</span>`,
            );
        }
        return parts.join("<br/>");
      },
    },
  }), [projectsByCell]);

  return (
    <BentoCard
      tag="KPI ②"
      title="Phân bổ theo khoảng đơn giá/m²"
      insight="Số dự án theo 4 khoảng giá (triệu VND/m²) × loại hình — hover mỗi cột xem dự án · giá · năm."
      accent="cyan"
      className="col-span-12 lg:col-span-6"
    >
      <BarBreaks
        data={band.data}
        xKey={band.xKey}
        yKeys={band.yKeys}
        height={300}
        integerAxis
        extra={extra}
      />
    </BentoCard>
  );
}
