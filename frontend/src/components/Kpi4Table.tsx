"use client";
import { useState } from "react";

import { Kpi4Row, KpiFilters } from "@/lib/api";
import { emitBimFilter } from "@/lib/bimBus";
import { wgToNtc } from "@/lib/ntcMap";
import { useKpi } from "@/lib/useKpi";
import BentoCard from "./BentoCard";

export default function Kpi4Table({ filters }: { filters: KpiFilters }) {
  const { data } = useKpi<Kpi4Row>(4, { building_type: filters.building_type });
  const rows = data?.rows ?? [];
  const types = [...new Set(rows.map((r) => r.building_type))];
  const [activeRow, setActiveRow] = useState("");

  const keyOf = (r: Kpi4Row) => `${r.thu_tu}|${r.group_l1}|${r.group_l2}`;
  const grouped = new Map<string, Kpi4Row[]>();
  for (const r of rows) grouped.set(keyOf(r), [...(grouped.get(keyOf(r)) ?? []), r]);

  // Click đầu mục → map mã NTC (ntcMap) → BimViewer isolate cấu kiện khớp
  const pick = (r: Kpi4Row) => {
    const f = wgToNtc(r.group_l1, r.group_l2);
    if (!f) return;
    const key = keyOf(r);
    if (activeRow === key) {
      setActiveRow("");
      emitBimFilter({ label: "", reset: true });
      return;
    }
    setActiveRow(key);
    emitBimFilter(f);
    document.getElementById("bim")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <BentoCard
      tag="KPI ④"
      title="Trung bình đơn giá/m² theo đầu mục lớn"
      insight="7 đầu mục bắt buộc: Kết cấu (Móng, Dầm sàn, Cột vách) · Kết cấu thép · Hoàn thiện (Tường, Nền, Trần) — triệu VND/m². Click 1 dòng để soi cấu kiện tương ứng trên mô hình BIM 3D."
      accent="emerald"
      className="col-span-12"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--text-muted)] border-b border-[var(--border-glass)]">
              <th className="py-2 pr-4 font-medium">Nhóm</th>
              <th className="py-2 pr-4 font-medium">Đầu mục</th>
              {types.map((t) => (
                <th key={t} className="py-2 pr-4 font-medium text-right">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...grouped.values()].map((cells) => {
              const first = cells[0];
              const active = activeRow === keyOf(first);
              return (
                <tr key={keyOf(first)}
                    onClick={() => pick(first)}
                    title="Click để soi cấu kiện trên mô hình BIM 3D"
                    className={`border-b border-[var(--border-glass)]/40 cursor-pointer transition-colors hover:bg-[var(--accent-emerald)]/10 ${active ? "bg-[var(--accent-emerald)]/15" : ""} ${first.is_required ? "" : "opacity-45"}`}>
                  <td className="py-2 pr-4 text-[var(--text-primary)]">{first.group_l1}</td>
                  <td className="py-2 pr-4">{first.group_l2}</td>
                  {types.map((t) => {
                    const cell = cells.find((c) => c.building_type === t);
                    return (
                      <td key={t}
                          className="py-2 pr-4 text-right font-mono-num text-[var(--accent-emerald)]">
                        {cell?.don_gia_m2 != null ? cell.don_gia_m2.toFixed(2) : "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </BentoCard>
  );
}
