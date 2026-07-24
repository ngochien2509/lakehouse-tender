import { Kpi1Row, Kpi3Row } from "./api";

/** 1 dòng chi tiết trong card rich-label (skill superset-echarts-components B2). */
export interface PieSpecialDetailRow {
  label: string;
  value: number;
  pct: string;   // "60.0%" — tính sẵn ở adapter, component không tính toán
  color: string; // chip màu trước label
}

export interface PieSpecialDatum {
  name: string;
  value: number;
  color: string;
  detail: PieSpecialDetailRow[];
}

/** Adapter thuần (B4): KPI① (đếm vùng) + KPI③ (project → loại hình) →
 *  data cho PieSpecialLabel. Dedupe CAO/THẤP theo project_id như toMapPoints. */
export function toPieSpecialData(
  k1Rows: Kpi1Row[],
  k3Rows: Kpi3Row[],
  regionColor: Record<string, string>,
  typeColor: Record<string, string>,
): PieSpecialDatum[] {
  const seen = new Map<string, Kpi3Row>();
  for (const r of k3Rows) if (!seen.has(r.project_id)) seen.set(r.project_id, r);

  // region → (building_type → count)
  const byRegion = new Map<string, Map<string, number>>();
  for (const r of seen.values()) {
    const types = byRegion.get(r.region) ?? new Map<string, number>();
    types.set(r.building_type, (types.get(r.building_type) ?? 0) + 1);
    byRegion.set(r.region, types);
  }

  return k1Rows.map((r) => {
    const types = [...(byRegion.get(r.region) ?? new Map<string, number>())];
    const total = types.reduce((s, [, n]) => s + n, 0);
    return {
      name: r.region,
      value: r.so_du_an,
      color: regionColor[r.region] ?? "#0B4FD9",
      detail: types
        .sort((a, b) => b[1] - a[1])
        .map(([label, n]) => ({
          label,
          value: n,
          pct: total ? `${((n / total) * 100).toFixed(1)}%` : "0%",
          color: typeColor[label] ?? "#8A93A6",
        })),
    };
  });
}
