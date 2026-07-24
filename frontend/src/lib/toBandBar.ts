import type { Kpi2Row } from "./api";

/** Thứ tự band CỐ ĐỊNH — mọi series luôn đủ 4 band, hết lệch trục kiểu Superset. */
export const BAND_ORDER = ["<5", "5–6", "6–7", "≥7"] as const;

export interface BandBarData {
  data: Record<string, string | number>[];
  xKey: "band";
  yKeys: string[];
}

/** Adapter B4 (skill superset-echarts-components): v_kpi2 full lưới
 *  band × loại hình × vùng → 1 hàng/band, mỗi loại hình 1 cột (Σ theo vùng còn lại sau filter). */
export function toBandBarData(rows: Kpi2Row[]): BandBarData {
  const yKeys = [...new Set(rows.map((r) => r.building_type))].sort((a, b) =>
    a.localeCompare(b, "vi"),
  );
  const data = BAND_ORDER.map((band) => {
    const row: Record<string, string | number> = { band: `${band} tr/m²` };
    for (const t of yKeys) row[t] = 0;
    for (const r of rows)
      if (r.band_label === band)
        row[r.building_type] = (row[r.building_type] as number) + r.so_du_an;
    return row;
  });
  return { data, xKey: "band", yKeys };
}
