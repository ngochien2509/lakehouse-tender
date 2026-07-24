/** Newtecons Stack + Line — port demo `bar-stack` (cột chồng) kết hợp
 *  `multiple-y-axis` (2 trục Y): stack theo groupby[1], line tăng trưởng =
 *  metrics[1] (nếu có) hoặc TỔNG stack, vẽ trên trục Y phải tô màu theo line. */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { CORNER_MARK, HUB_SERIES, barGradient, hexToRgba } from '../shared';

const LINE_COLOR = '#E09C00';

export interface NewteconsStackLineProps {
  width: number;
  height: number;
  rows: Record<string, string | number | null>[];
  xCol: string;
  stackCol?: string;
  metricLabel: string;
  /** metrics[1] — nếu có thì line vẽ metric này thay vì tổng stack. */
  metric2Label?: string;
  showTotalLine: boolean;
  unit: string;
}

export default class NewteconsStackLine extends PureComponent<NewteconsStackLineProps> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  componentDidMount() {
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.setOption(this.buildOption());
  }

  componentDidUpdate(prev: NewteconsStackLineProps) {
    const { width, height } = this.props;
    if (prev.width !== width || prev.height !== height) this.chart?.resize();
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  }

  componentWillUnmount() {
    this.chart?.dispose();
  }

  buildOption(): echarts.EChartsOption {
    const {
      rows, xCol, stackCol, metricLabel, metric2Label, showTotalLine, unit,
    } = this.props;
    const val = (r: Record<string, string | number | null>, key: string) =>
      Number(r[key] ?? 0) || 0;

    const stacks = stackCol
      ? [...new Set(rows.map(r => String(r[stackCol] ?? '')))].sort()
      : [metricLabel];
    const cellVal = (cat: string, s: string) => {
      const r = rows.find(
        x =>
          String(x[xCol]) === cat &&
          (!stackCol || String(x[stackCol]) === s),
      );
      return r ? val(r, metricLabel) : 0;
    };
    // x sort theo TỔNG stack giảm dần
    const xCats = [...new Set(rows.map(r => String(r[xCol] ?? '')))].sort(
      (a, b) =>
        stacks.reduce((t, s) => t + cellVal(b, s), 0) -
        stacks.reduce((t, s) => t + cellVal(a, s), 0),
    );
    const totals = xCats.map(cat =>
      metric2Label
        ? Math.max(
            ...rows
              .filter(r => String(r[xCol]) === cat)
              .map(r => val(r, metric2Label)),
            0,
          )
        : stacks.reduce((t, s) => t + cellVal(cat, s), 0),
    );
    const lineName = metric2Label ?? 'Tổng';

    return {
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: ((v: unknown) =>
          `${Number(v ?? 0).toFixed(2)}${unit ? ` ${unit}` : ''}`) as never,
      },
      legend: {
        top: 0,
        right: 0,
        selector: [
          { type: 'all', title: 'All' },
          { type: 'inverse', title: 'Inv' },
        ],
      },
      // right 48: chừa chỗ cho badge tên trục phải xoay dọc (containLabel chỉ
      // tính axisLabel, KHÔNG tính axis name; badge có padding + border)
      grid: { top: 40, left: 8, right: 48, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: xCats,
        // 9+ hạng mục: xoay 30° chống chồng chữ (2 dòng ngang bị đè lên nhau)
        axisLabel: {
          fontSize: 10, interval: 0, rotate: 30, hideOverlap: false,
        },
      },
      yAxis: [
        { type: 'value', name: unit },
        // trục Y thứ 2 (multiple-y-axis): màu theo line tăng trưởng
        {
          type: 'value',
          name: lineName,
          position: 'right',
          // Tên trục ở GIỮA trục, xoay dọc — thoát hẳn vùng nút All/Inv của
          // legend (nameLocation 'end' mặc định đặt tên trên ĐỈNH trục, padding
          // chỉ dịch vài px nên vẫn đè — bug 2026-07-24)
          nameLocation: 'middle',
          nameRotate: -90,
          nameGap: 38,
          // Badge viền cam bo góc quanh "Tổng" — nhìn là biết nhãn của trục
          // phải (feedback user 2026-07-24: "có border lại cho dễ biết")
          nameTextStyle: {
            color: LINE_COLOR,
            fontWeight: 600,
            backgroundColor: 'rgba(224, 156, 0, 0.10)',
            borderColor: LINE_COLOR,
            borderWidth: 1.5,
            borderRadius: 6,
            padding: [4, 7],
          },
          axisLine: { show: true, lineStyle: { color: LINE_COLOR } },
          axisLabel: { color: LINE_COLOR },
          splitLine: { show: false },
        },
      ],
      series: [
        ...stacks.map((s, si) => {
          const c = HUB_SERIES[si % HUB_SERIES.length];
          return {
            name: s,
            type: 'bar' as const,
            stack: 'total',
            barMaxWidth: 36,
            emphasis: { focus: 'series' as const },
            itemStyle: { color: barGradient(c), borderRadius: 2 },
            animationDuration: 900,
            animationEasing: 'elasticOut' as const,
            animationDelay: (i: number) => i * 70 + si * 110,
            data: xCats.map(cat => cellVal(cat, s)),
          };
        }),
        ...(showTotalLine
          ? [
              {
                name: lineName,
                type: 'line' as const,
                yAxisIndex: 1,
                smooth: true,
                symbol: 'circle',
                symbolSize: 8,
                z: 5,
                lineStyle: { width: 3, color: LINE_COLOR },
                itemStyle: { color: LINE_COLOR, borderColor: '#fff', borderWidth: 2 },
                label: {
                  show: true,
                  position: 'top' as const,
                  fontSize: 10,
                  color: hexToRgba(LINE_COLOR, 0.95),
                  formatter: (p: { value?: number }) =>
                    Number(p.value ?? 0).toFixed(2),
                },
                animationDuration: 1400,
                data: totals,
              },
            ]
          : []),
      ],
      graphic: [CORNER_MARK],
    };
  }

  render() {
    const { width, height } = this.props;
    return <div ref={this.rootRef} style={{ width, height }} />;
  }
}
