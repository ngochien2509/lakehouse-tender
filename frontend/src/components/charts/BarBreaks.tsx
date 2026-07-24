"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import type * as echarts from "echarts";

import { HUB_SERIES } from "@/lib/theme.hub";
import EChart from "../EChart";

type ChartInstance = ReturnType<typeof echarts.init>;
type ChartDatum = Record<string, string | number | null>;

export interface AxisBreak {
  start: number;
  end: number;
  /** Bề rộng khe gãy trên trục (demo bar-breaks-simple: '1.5%'). */
  gap?: number | string;
}

export interface BarBreaksProps {
  data: ChartDatum[];
  xKey: string;
  yKeys: string[];
  title?: string;
  height?: number;
  palette?: string[];
  /** Khoảng gãy trục Y (mẫu bar-breaks-simple). Bỏ trống + autoBreaks → tự dò. */
  breaks?: AxisBreak[];
  /** Tự tính breaks từ khe lớn trong dữ liệu khi không truyền `breaks`. */
  autoBreaks?: boolean;
  breakGap?: number | string;
  /** Nút All/Inv trên legend. */
  legendSelector?: boolean;
  /** Giá trị trên đỉnh cột — relief cho màu contrast <3:1 (dataviz check 5). */
  showValueLabels?: boolean;
  /** Trục Y chỉ mốc nguyên (đếm số dự án — hết mốc 0.5/1.5). */
  integerAxis?: boolean;
  /** Cột tô gradient dọc từ màu series → trong suốt (mẫu demo bar-gradient). */
  gradient?: boolean;
  /** Bar nền mờ full-height sau mỗi cột (mẫu demo bar-background). */
  showBarBackground?: boolean;
  barMaxWidth?: number;
  yName?: string;
  collapseText?: string;
  /** Escape-hatch B2: deep-merge SAU CÙNG để tùy biến sâu không sửa component. */
  extra?: echarts.EChartsOption;
}

/** Tự dò khe gãy: cặp giá trị liền kề cách nhau ≥35% thang và ≥3× nhau. */
export function computeAutoBreaks(values: number[], maxBreaks = 2): AxisBreak[] {
  const v = [...new Set(values.filter((n) => Number.isFinite(n) && n > 0))]
    .sort((a, b) => a - b);
  if (v.length < 2) return [];
  const top = v[v.length - 1];
  const found: AxisBreak[] = [];
  for (let i = 0; i < v.length - 1 && found.length < maxBreaks; i++) {
    const lo = v[i], hi = v[i + 1];
    if (hi - lo >= top * 0.35 && hi / Math.max(lo, 1) >= 3) {
      const start = Math.ceil(lo * 1.1);
      const end = Math.floor(hi * 0.9);
      if (start < end) found.push({ start, end, gap: "1.5%" });
    }
  }
  return found;
}

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === "object" && !Array.isArray(x);
}

function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Gradient dọc mẫu bar-gradient: đỉnh đặc màu series → chân nhạt (glassy trên nền sáng). */
function barGradient(c: string) {
  return {
    type: "linear" as const,
    x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [
      { offset: 0, color: c },
      { offset: 1, color: hexToRgba(c, 0.45) },
    ],
  };
}

export function deepMerge<T>(base: T, patch: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(patch)) return (patch ?? base) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, val] of Object.entries(patch)) {
    out[k] = isPlainObject(out[k]) && isPlainObject(val)
      ? deepMerge(out[k], val)
      : val;
  }
  return out as T;
}

/** Grouped bar theo demo echarts `bar-breaks-simple` (ECharts ≥6): click vùng
 *  zigzag để MỞ khe gãy, nút HTML overlay để thu gọn (thay graphic button của
 *  demo — không đụng graphic watermark của EChart wrapper). */
export default function BarBreaks({
  data,
  xKey,
  yKeys,
  title,
  height = 320,
  palette = HUB_SERIES,
  breaks,
  autoBreaks = true,
  breakGap = "1.5%",
  legendSelector = true,
  showValueLabels = true,
  integerAxis = false,
  gradient = true,
  showBarBackground = true,
  barMaxWidth = 28,
  yName,
  collapseText = "Thu gọn trục",
  extra,
}: BarBreaksProps) {
  const chartRef = useRef<ChartInstance | null>(null);
  const [expanded, setExpanded] = useState(false);

  const axisBreaks = useMemo(() => {
    if (breaks?.length) return breaks.map((b) => ({ gap: breakGap, ...b }));
    if (!autoBreaks) return [];
    return computeAutoBreaks(
      data.flatMap((d) => yKeys.map((k) => Number(d[k] ?? 0))),
    );
  }, [breaks, autoBreaks, breakGap, data, yKeys]);

  const option = useMemo<echarts.EChartsOption>(() => {
    const base: echarts.EChartsOption = {
      color: palette,
      title: title ? { text: title, left: "center" } : undefined,
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: {
        top: 0,
        right: 0,
        ...(legendSelector
          ? {
              selector: [
                { type: "all", title: "All" },
                { type: "inverse", title: "Inv" },
              ],
            }
          : {}),
      },
      grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
      xAxis: {
        type: "category",
        data: data.map((d) => String(d[xKey] ?? "")),
      },
      yAxis: {
        type: "value",
        name: yName,
        ...(integerAxis ? { minInterval: 1 } : {}),
        breaks: axisBreaks,
        breakArea: { itemStyle: { opacity: 1 }, zigzagZ: 200 },
      } as echarts.EChartsOption["yAxis"],
      series: yKeys.map((k, si) => {
        const c = palette[si % palette.length];
        return {
          name: k,
          type: "bar" as const,
          barMaxWidth,
          ...(showBarBackground
            ? {
                showBackground: true,
                backgroundStyle: {
                  color: "rgba(11, 79, 217, 0.05)",
                  borderRadius: [4, 4, 0, 0],
                },
              }
            : {}),
          // Hover: series sáng + glow màu chính nó, series khác mờ đi
          emphasis: {
            focus: "series" as const,
            blurScope: "coordinateSystem" as const,
            itemStyle: {
              shadowBlur: 14,
              shadowOffsetY: 2,
              shadowColor: hexToRgba(c, 0.5),
            },
          },
          blur: { itemStyle: { opacity: 0.25 } },
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            ...(gradient ? { color: barGradient(c) } : {}),
          },
          ...(showValueLabels
            ? { label: { show: true, position: "top" as const, color: "#5A6478", fontSize: 10 } }
            : {}),
          // Entrance: cột mọc lần lượt trái→phải, nảy elasticOut (đồng bộ motion Superset theme)
          animationDuration: 900,
          animationEasing: "elasticOut" as const,
          animationDelay: (idx: number) => idx * 80 + si * 120,
          data: data.map((d) => Number(d[k] ?? 0)),
        };
      }),
    };
    return extra ? deepMerge(base, extra) : base;
  }, [data, xKey, yKeys, title, palette, axisBreaks, legendSelector,
      showValueLabels, integerAxis, gradient, showBarBackground,
      barMaxWidth, yName, extra]);

  const handleReady = useCallback((chart: ChartInstance) => {
    chartRef.current = chart;
    chart.on("axisbreakchanged", (e: unknown) => {
      const brk = (e as { breaks?: { isExpanded?: boolean }[] }).breaks ?? [];
      setExpanded(brk.some((b) => b.isExpanded));
    });
  }, []);

  const collapse = () => {
    chartRef.current?.dispatchAction({
      type: "collapseAxisBreak",
      yAxisIndex: 0,
      breaks: axisBreaks,
    } as never);
    setExpanded(false);
  };

  return (
    <div className="relative">
      <EChart option={option} height={height} onReady={handleReady} />
      {expanded && (
        <button
          onClick={collapse}
          className="absolute left-2 top-1 rounded-md border border-[var(--border-glass)] bg-[var(--bg-raised)] px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          ⤒ {collapseText}
        </button>
      )}
    </div>
  );
}
