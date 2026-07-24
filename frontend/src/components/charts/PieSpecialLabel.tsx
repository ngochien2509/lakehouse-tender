"use client";
import { useMemo, useState } from "react";
import type * as echarts from "echarts";

import { PieSpecialDatum } from "@/lib/toPieSpecial";
import EChart from "../EChart";

/** PieSpecialLabel — demo gốc `pie-rich-text` ("Pie Special Label",
 *  echarts.apache.org/examples ?c=pie-rich-text) tham số hóa theo skill
 *  superset-echarts-components: slice ĐANG CHỌN nở card rich-label
 *  (thanh title màu slice + header + kẻ ngang + từng dòng chip màu · giá trị · %),
 *  click slice khác → card nhảy theo (selectedMode single như demo).
 *  Icon thời tiết của demo → chip màu rich-text (không cần ảnh ngoài). */
interface PieSpecialLabelProps {
  data: PieSpecialDatum[];
  height?: number;
  /** Đơn vị sau giá trị trên title card + label thường (default "dự án"). */
  valueLabel?: string;
  /** Header 3 cột của bảng chi tiết trong card. */
  detailHead?: [string, string, string];
  /** Slice mở card lúc đầu — default slice giá trị lớn nhất. */
  initialSelected?: string;
  radius?: [string, string];
  /** Escape-hatch: deep-merge cuối cùng vào option. */
  extra?: echarts.EChartsOption;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, patch: Partial<T>): T {
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    out[k] = isPlainObject(v) && isPlainObject(out[k])
      ? deepMerge(out[k], v)
      : v;
  }
  return out as T;
}

/** Card rich-label cho slice đang chọn — cấu trúc dòng giữ nguyên demo gốc:
 *  {title|}{abg|} / header / {hr|} / từng dòng dữ liệu. */
function specialLabel(
  d: PieSpecialDatum,
  valueLabel: string,
  detailHead: [string, string, string],
): echarts.PieSeriesOption["label"] {
  const rows = d.detail.map(
    (row, i) => `  {chip${i}|}{name| ${row.label}}{val|${row.value}}{pct|${row.pct}}`,
  );
  const chipStyles = Object.fromEntries(
    d.detail.map((row, i) => [
      `chip${i}`,
      { backgroundColor: row.color, width: 9, height: 9, borderRadius: 2 },
    ]),
  );
  return {
    formatter: [
      `{title|${d.name} · ${d.value} ${valueLabel}}{abg|}`,
      `  {lh|${detailHead[0]}}{vh|${detailHead[1]}}{rh|${detailHead[2]}}`,
      "{hr|}",
      ...rows,
      "{pad|}",
    ].join("\n"),
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(14,21,38,0.18)",
    borderWidth: 1,
    borderRadius: 8,
    shadowColor: "rgba(14,21,38,0.12)",
    shadowBlur: 10,
    rich: {
      title: { color: "#FFFFFF", align: "center", fontSize: 12, fontWeight: 700 },
      abg: {
        backgroundColor: d.color,
        width: "100%",
        align: "right",
        height: 26,
        borderRadius: [7, 7, 0, 0],
      },
      lh: { color: "#5A6478", fontSize: 10, width: 96, align: "left", height: 22 },
      vh: { color: "#5A6478", fontSize: 10, width: 28, align: "center" },
      rh: { color: "#5A6478", fontSize: 10, width: 46, align: "center", padding: [0, 8, 0, 0] },
      hr: {
        borderColor: "rgba(14,21,38,0.15)",
        width: "100%",
        borderWidth: 0.5,
        height: 0,
      },
      name: { color: "#0E1526", fontSize: 11, width: 96, align: "left", height: 22 },
      val: {
        color: "#0E1526", fontSize: 11, fontWeight: 700,
        width: 28, align: "center",
      },
      pct: {
        color: d.color, fontSize: 11, fontWeight: 700,
        width: 46, align: "right", padding: [0, 10, 0, 0],
      },
      pad: { height: 4 },
      ...chipStyles,
    },
  };
}

export default function PieSpecialLabel({
  data,
  height = 320,
  valueLabel = "dự án",
  detailHead = ["Loại hình", "DA", "Tỷ lệ"],
  initialSelected,
  radius = ["30%", "58%"],
  extra,
}: PieSpecialLabelProps) {
  const [picked, setPicked] = useState<string | null>(null);

  const selected = useMemo(() => {
    const names = new Set(data.map((d) => d.name));
    if (picked && names.has(picked)) return picked;
    if (initialSelected && names.has(initialSelected)) return initialSelected;
    return data.reduce(
      (a, b) => (b.value > (a?.value ?? -1) ? b : a),
      null as PieSpecialDatum | null,
    )?.name ?? null;
  }, [data, picked, initialSelected]);

  const option = useMemo<echarts.EChartsOption>(() => {
    const base: echarts.EChartsOption = {
      series: [{
        type: "pie",
        radius,
        center: ["50%", "52%"],
        selectedMode: "single",
        selectedOffset: 8,
        itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 6 },
        labelLine: { show: true, length: 14, length2: 10 },
        data: data.map((d) => ({
          name: d.name,
          value: d.value,
          selected: d.name === selected,
          itemStyle: { color: d.color },
          // MỌI miền có dự án đều nở bảng breakdown (yêu cầu user) —
          // miền 0 dự án giữ label thường
          label: d.value > 0
            ? specialLabel(d, valueLabel, detailHead)
            : {
                formatter: `{b}: {c} ${valueLabel}`,
                color: "#0E1526",
                fontSize: 11,
              },
        })),
      }],
      tooltip: { trigger: "item", formatter: `{b}: {c} ${valueLabel} ({d}%)` },
    };
    return extra ? deepMerge(base, extra) : base;
  }, [data, selected, valueLabel, detailHead, radius, extra]);

  return (
    <EChart
      option={option}
      height={height}
      onClick={(p) => {
        if (p.componentSubType === "pie" && typeof p.name === "string") {
          setPicked(p.name);
        }
      }}
    />
  );
}
