/** Newtecons Finance — port hiệu ứng demo `mix-timeline-finance` (Finance
 *  Indices 2002): timeline autoplay theo năm, bar gradient + markLine TB +
 *  markPoint max/min. ≤1 năm → chart tĩnh không timeline. */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { CORNER_MARK, HUB_SERIES, barGradient, hexToRgba } from '../shared';
import {
  ChartFilterState,
  EMPTY_FILTER,
  FILTER_BAR_H,
  FilterBar,
  applyChartFilter,
  distinctVals,
} from '../filterBar';

export interface NewteconsFinanceProps {
  width: number;
  height: number;
  rows: Record<string, string | number | null>[];
  xCol: string;
  timeCol?: string;
  metricLabel: string;
  playInterval: number;
  /** Cột Vùng/Loại hình cho chip lọc client-side (tuỳ chọn). */
  regionCol?: string;
  typeCol?: string;
}

/** Màu theo dải đơn giá (yêu cầu user): <5 xanh lá · 5–7 xanh dương · >7 cam. */
function bandColor(v: number): string {
  if (v < 5) return '#0EAA6E';
  if (v <= 7) return '#0B4FD9';
  return '#E09C00';
}

const TONG = 'Tổng';

interface FinanceState {
  filter: ChartFilterState;
}

export default class NewteconsFinance extends PureComponent<
  NewteconsFinanceProps,
  FinanceState
> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  state: FinanceState = { filter: EMPTY_FILTER };

  componentDidMount() {
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.setOption(this.buildOption());
  }

  componentDidUpdate() {
    // resize mỗi update — toolbar xuất/ẩn hoặc kích thước đổi thì canvas khớp lại
    this.chart?.resize();
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  }

  componentWillUnmount() {
    this.chart?.dispose();
  }

  buildOption(): echarts.EChartsOption {
    const { xCol, timeCol, metricLabel, playInterval, regionCol, typeCol } =
      this.props;
    // Lọc theo chip Vùng/Loại hình trước khi dựng option
    const rows = applyChartFilter(
      this.props.rows,
      regionCol,
      typeCol,
      this.state.filter,
    );
    const sortDir = this.state.filter.sort;
    const c0 = HUB_SERIES[0];

    const val = (r: Record<string, string | number | null>) =>
      Number(r[metricLabel] ?? 0) || 0;
    // sort theo giá trị toàn cục — mặc định giảm dần ("top cao"); chip Giá↑ → tăng
    const xCats = [...new Set(rows.map(r => String(r[xCol] ?? '')))].sort(
      (a, b) => {
        const va = Math.max(...rows.filter(r => String(r[xCol]) === a).map(val));
        const vb = Math.max(...rows.filter(r => String(r[xCol]) === b).map(val));
        return sortDir === 'asc' ? va - vb : vb - va;
      },
    );
    const years = timeCol
      ? [...new Set(rows.map(r => String(r[timeCol] ?? '')))]
          .filter(y => y && y !== 'null')
          .sort()
      : [];

    const seriesFor = (year?: string) => [
      {
        type: 'bar' as const,
        name: metricLabel,
        barMaxWidth: 36,
        itemStyle: { borderRadius: [4, 4, 0, 0] },
        // số nằm TRONG đầu cột (trắng) — không đụng pin markPoint phía trên
        label: {
          show: true,
          position: 'insideTop' as const,
          distance: 6,
          color: '#fff',
          fontWeight: 700 as const,
          fontSize: 10,
          formatter: (p: { value?: number }) =>
            p.value ? Number(p.value).toFixed(2) : '',
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { type: 'dashed' as const, color: hexToRgba(c0, 0.6) },
          label: {
            formatter: (p: { value?: number }) =>
              `TB ${Number(p.value ?? 0).toFixed(2)}`,
            color: '#5A6478',
            fontSize: 10,
          },
          data: [{ type: 'average' as const, name: 'TB' }],
        },
        markPoint: {
          symbolSize: 40,
          label: {
            fontSize: 9,
            color: '#fff',
            formatter: (p: { value?: number }) =>
              Number(p.value ?? 0).toFixed(1),
          },
          itemStyle: { color: hexToRgba('#E09C00', 0.9) },
          data: [
            { type: 'max' as const, name: 'Cao nhất' },
            { type: 'min' as const, name: 'Thấp nhất' },
          ],
        },
        animationDuration: 1200,
        animationEasing: 'elasticOut' as const,
        animationDelay: (i: number) => i * 90,
        data: xCats.map(cat => {
          const r = rows.find(
            row =>
              String(row[xCol]) === cat &&
              (!year || String(row[timeCol!]) === year),
          );
          if (!r) return null;
          const v = val(r);
          // màu từng cột theo dải đơn giá
          return { value: v, itemStyle: { color: barGradient(bandColor(v)) } };
        }),
      },
    ];

    const base: echarts.EChartsOption = {
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: ((v: unknown) =>
          `${Number(v ?? 0).toFixed(2)} tr/m²`) as never,
      },
      grid: {
        top: 44, left: 8, right: 24,
        bottom: years.length > 1 ? 68 : 12,
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: xCats,
        axisLabel: {
          fontSize: 10, interval: 0,
          formatter: (v: string) => v.split(' · ').join('\n'),
        },
      },
      yAxis: { type: 'value', name: 'tr/m²' },
      graphic: [
        CORNER_MARK,
        // chú giải dải màu đơn giá
        { type: 'text' as const, left: 8, top: 4, silent: true,
          style: { text: '● <5', fill: '#0EAA6E', font: '600 11px Inter' } },
        { type: 'text' as const, left: 52, top: 4, silent: true,
          style: { text: '● 5–7', fill: '#0B4FD9', font: '600 11px Inter' } },
        { type: 'text' as const, left: 104, top: 4, silent: true,
          style: { text: '● >7 tr/m²', fill: '#E09C00', font: '600 11px Inter' } },
      ],
    };

    if (years.length <= 1) {
      return { ...base, series: seriesFor(years[0]) };
    }
    // khung "Tổng" (mọi năm) đứng đầu, rồi lần lượt từng năm
    const frames = [TONG, ...years];
    return {
      baseOption: {
        ...base,
        timeline: {
          axisType: 'category',
          autoPlay: true,
          playInterval,
          loop: true,
          bottom: 0,
          symbol: 'circle',
          data: frames,
          label: { color: '#5A6478' },
          lineStyle: { color: hexToRgba(c0, 0.35) },
          checkpointStyle: { color: c0, borderColor: '#fff' },
          controlStyle: { color: c0, borderColor: c0 },
        },
        series: seriesFor(undefined),
      },
      options: frames.map(f => ({
        title: {
          text: f === TONG ? 'Tất cả các năm' : `Năm ${f}`,
          left: 'center', top: 2,
          textStyle: { fontSize: 13, color: '#0E1526' },
        },
        series: seriesFor(f === TONG ? undefined : f),
      })),
    } as never;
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
            sort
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
