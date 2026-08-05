/**
 * Newtecons Bar (Axis Breaks) — port từ HUB components/charts/BarBreaks.tsx.
 * ECharts 6 (dependency riêng của plugin — KHÔNG dùng bản hoisted nếu repo còn v5)
 * để có yAxis.breaks + breakArea. Theme màu/motion đồng bộ design-system HUB.
 */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { NewteconsBarBreaksProps } from './types';
import {
  ChartFilterState,
  EMPTY_FILTER,
  FILTER_BAR_H,
  FilterBar,
  applyChartFilter,
  distinctVals,
} from './filterBar';

const HUB_SERIES = [
  '#0B4FD9', '#0E9FD8', '#E09C00', '#0EAA6E',
  '#5C6795', '#08428C', '#D9538C', '#8A93A6',
];

interface AxisBreak {
  start: number;
  end: number;
  gap?: number | string;
}

function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  // eslint-disable-next-line no-bitwise
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function barGradient(c: string) {
  return {
    type: 'linear' as const,
    x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [
      { offset: 0, color: c },
      { offset: 1, color: hexToRgba(c, 0.45) },
    ],
  };
}

/** Tự dò khe gãy: cặp giá trị liền kề cách nhau ≥35% thang và ≥3× nhau. */
export function computeAutoBreaks(
  values: number[],
  maxBreaks = 2,
): AxisBreak[] {
  const v = [...new Set(values.filter(n => Number.isFinite(n) && n > 0))].sort(
    (a, b) => a - b,
  );
  if (v.length < 2) return [];
  const top = v[v.length - 1];
  const found: AxisBreak[] = [];
  for (let i = 0; i < v.length - 1 && found.length < maxBreaks; i += 1) {
    const lo = v[i];
    const hi = v[i + 1];
    if (hi - lo >= top * 0.35 && hi / Math.max(lo, 1) >= 3) {
      const start = Math.ceil(lo * 1.1);
      const end = Math.floor(hi * 0.9);
      if (start < end) found.push({ start, end, gap: '1.5%' });
    }
  }
  return found;
}

interface BarBreaksState {
  filter: ChartFilterState;
}

export default class NewteconsBarBreaks extends PureComponent<
  NewteconsBarBreaksProps,
  BarBreaksState
> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  state: BarBreaksState = { filter: EMPTY_FILTER };

  componentDidMount() {
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.setOption(this.buildOption());
  }

  componentDidUpdate() {
    this.chart?.resize();
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  }

  componentWillUnmount() {
    this.chart?.dispose();
  }

  buildOption(): echarts.EChartsOption {
    const {
      xCol, seriesCol, metricLabel,
      gradient, autoBreaks, showValues, barMaxWidth, regionCol, typeCol,
    } = this.props;
    // Lọc theo chip Vùng/Loại hình trước khi pivot
    const rows = applyChartFilter(
      this.props.rows,
      regionCol,
      typeCol,
      this.state.filter,
    );

    const xCats = [...new Set(rows.map(r => String(r[xCol] ?? '')))].sort(
      (a, b) => a.localeCompare(b),
    );
    const seriesNames = seriesCol
      ? [...new Set(rows.map(r => String(r[seriesCol] ?? '')))]
      : [metricLabel];

    // SUM mọi row khớp (cat, series) — thêm cột region làm SPLIT nhiều row/
    // (band,type) nên KHÔNG được lấy row đầu (find) mà phải cộng dồn.
    const valueAt = (cat: string, sName: string): number =>
      rows.reduce((sum, r) => {
        const match =
          String(r[xCol] ?? '') === cat &&
          (!seriesCol || String(r[seriesCol] ?? '') === sName);
        return match ? sum + (Number(r[metricLabel] ?? 0) || 0) : sum;
      }, 0);
    const matrix = seriesNames.map(sName =>
      xCats.map(cat => valueAt(cat, sName)),
    );
    const allValues = matrix.flat();
    const allInts = allValues.every(n => Number.isInteger(n));
    const breaks = autoBreaks ? computeAutoBreaks(allValues) : [];

    return {
      color: HUB_SERIES,
      textStyle: { fontFamily: "Inter, system-ui, sans-serif" },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: seriesNames.length > 1
        ? {
            top: 0,
            right: 0,
            selector: [
              { type: 'all', title: 'All' },
              { type: 'inverse', title: 'Inv' },
            ],
          }
        : undefined,
      grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
      xAxis: { type: 'category', data: xCats },
      yAxis: {
        type: 'value',
        ...(allInts ? { minInterval: 1 } : {}),
        breaks,
        breakArea: { itemStyle: { opacity: 1 }, zigzagZ: 200 },
      } as echarts.EChartsOption['yAxis'],
      series: seriesNames.map((sName, si) => {
        const c = HUB_SERIES[si % HUB_SERIES.length];
        return {
          name: sName,
          type: 'bar' as const,
          barMaxWidth,
          showBackground: true,
          backgroundStyle: {
            color: 'rgba(11, 79, 217, 0.05)',
            borderRadius: [4, 4, 0, 0],
          },
          emphasis: {
            focus: 'series' as const,
            blurScope: 'coordinateSystem' as const,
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
          ...(showValues
            ? {
                label: {
                  show: true,
                  position: 'top' as const,
                  color: '#5A6478',
                  fontSize: 10,
                },
              }
            : {}),
          animationDuration: 900,
          animationEasing: 'elasticOut' as const,
          animationDelay: (idx: number) => idx * 80 + si * 120,
          data: matrix[si],
        };
      }),
      graphic: [
        {
          type: 'text',
          right: 16,
          bottom: 8,
          z: 100,
          silent: true,
          style: {
            text: 'NEWTECONS',
            font: "600 14px 'Space Grotesk', 'Inter', sans-serif",
            fill: 'rgba(15, 23, 42, 0.10)',
          },
        },
      ],
    };
  }

  render() {
    const { width, height, rows, regionCol, typeCol } = this.props;
    const regions = distinctVals(rows, regionCol);
    const types = distinctVals(rows, typeCol);
    const showBar = regions.length > 0 || types.length > 0;
    return (
      <div style={{ width, height }}>
        {showBar && (
          <FilterBar
            regions={regions}
            types={types}
            state={this.state.filter}
            onChange={filter => this.setState({ filter })}
          />
        )}
        <div
          ref={this.rootRef}
          style={{ width, height: showBar ? height - FILTER_BAR_H : height }}
        />
      </div>
    );
  }
}
