/** Newtecons Vietnam — bản đồ TỈNH Việt Nam (ECharts geo) tô màu choropleth
 *  theo data (cột ISO tỉnh) + quần đảo Hoàng Sa/Trường Sa (chủ quyền biển đảo).
 *  Thay country_map built-in (không nhét được đảo vì auto-fit projection) —
 *  ECharts full control: geo + map-series geoIndex + scatter đảo. */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { CORNER_MARK } from '../shared';
// geojson tỉnh VN (63 feature, properties.ISO như "VN-44" + NAME_1)
// eslint-disable-next-line @typescript-eslint/no-var-requires
import vnGeo from './vietnam-provinces.json';

let registered = false;
const MAP_NAME = 'newtecons_vn';

// ISO tỉnh (VN-01…) → TÊN tỉnh thật (NAME_1) — để tooltip hiện tên, không phải mã
const ISO_TO_NAME: Record<string, string> = Object.fromEntries(
  ((vnGeo as { features?: { properties?: { ISO?: string; NAME_1?: string } }[] })
    .features ?? [])
    .map((f) => [f.properties?.ISO ?? '', f.properties?.NAME_1 ?? ''])
    .filter(([iso]) => iso),
);

export interface NewteconsVietnamProps {
  width: number;
  height: number;
  rows: Record<string, string | number | null>[];
  isoCol: string;
  metricLabel: string;
  unit: string;
}

// Toạ độ đảo thực trên Biển Đông
const HS_DOTS: [number, number][] = [
  [112.34, 16.83], [112.73, 16.66], [111.6, 16.53], [111.2, 15.78],
  [111.7, 16.45], [112.1, 16.25], [112.44, 16.9], [111.95, 16.05],
];
const TS_DOTS: [number, number][] = [
  [111.92, 8.64], [114.33, 11.43], [114.36, 10.18], [114.32, 9.88],
  [112.92, 8.93], [114.28, 11.05], [112.92, 7.88], [113.8, 9.6],
  [113.35, 8.65], [114.0, 10.7],
];

export default class NewteconsVietnam extends PureComponent<NewteconsVietnamProps> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  componentDidMount() {
    if (!registered) {
      echarts.registerMap(MAP_NAME, vnGeo as never);
      registered = true;
    }
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.setOption(this.buildOption());
  }

  componentDidUpdate(prev: NewteconsVietnamProps) {
    const { width, height } = this.props;
    if (prev.width !== width || prev.height !== height) this.chart?.resize();
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  }

  componentWillUnmount() {
    this.chart?.dispose();
  }

  buildOption(): echarts.EChartsOption {
    const { rows, isoCol, metricLabel, unit } = this.props;
    const data = rows
      .map((r) => ({
        name: String(r[isoCol] ?? ''),
        value: Number(r[metricLabel] ?? 0) || 0,
      }))
      .filter((d) => d.name);
    const max = Math.max(1, ...data.map((d) => d.value));

    return {
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      tooltip: {
        trigger: 'item',
        formatter: (p: unknown) => {
          const q = p as { name?: string; value?: number };
          const prov = ISO_TO_NAME[q.name ?? ''] || q.name || '';
          const v = q.value;
          return typeof v === 'number' && !Number.isNaN(v)
            ? `<b>${prov}</b><br/>${metricLabel}: <b>${v}${
                unit ? ` ${unit}` : ''
              }</b>`
            : `<b>${prov}</b>`;
        },
      },
      visualMap: {
        min: 0,
        max,
        left: 8,
        bottom: 20,
        calculable: true,
        seriesIndex: 0,
        inRange: { color: ['#EAF1FE', '#41C0F2', '#0B4FD9'] },
        text: ['nhiều', 'ít'],
        textStyle: { fontSize: 10, color: '#5A6478' },
        itemWidth: 10,
        itemHeight: 70,
      } as never,
      geo: {
        map: MAP_NAME,
        nameProperty: 'ISO',
        roam: false,
        layoutCenter: ['50%', '50%'],
        layoutSize: '94%',
        itemStyle: {
          areaColor: '#F7FAFF',
          borderColor: '#C9D9F4',
          borderWidth: 0.6,
        },
        emphasis: {
          itemStyle: { areaColor: '#FFD166' },
          label: { show: false },
        },
      } as never,
      series: [
        {
          name: metricLabel,
          type: 'map',
          map: MAP_NAME,
          geoIndex: 0,
          nameProperty: 'ISO',
          data,
        } as never,
        {
          name: 'Đảo',
          type: 'scatter',
          coordinateSystem: 'geo',
          geoIndex: 0,
          symbol: 'circle',
          symbolSize: 3,
          silent: true,
          tooltip: { show: false },
          itemStyle: {
            color: 'rgba(65, 192, 242, 0.95)',
            borderColor: '#0B4FD9',
            borderWidth: 0.4,
          },
          data: [...HS_DOTS, ...TS_DOTS].map((v) => ({ value: [v[0], v[1]] })),
          zlevel: 2,
        } as never,
        {
          name: 'Quần đảo',
          type: 'scatter',
          coordinateSystem: 'geo',
          geoIndex: 0,
          symbol: 'rect',
          symbolSize: [34, 26],
          silent: true,
          tooltip: { show: false },
          itemStyle: {
            color: 'transparent',
            borderColor: 'rgba(11, 79, 217, 0.5)',
            borderType: 'dashed',
            borderWidth: 1,
          },
          label: {
            show: true,
            position: 'bottom',
            distance: 2,
            formatter: (p: unknown) => (p as { name: string }).name,
            fontSize: 8,
            fontWeight: 'bold',
            color: '#0B4FD9',
          },
          data: [
            { name: 'Hoàng Sa', value: [111.9, 16.35] },
            { name: 'Trường Sa', value: [113.4, 10.15], label: { position: 'top' } },
          ],
          zlevel: 2,
        } as never,
      ],
      graphic: [CORNER_MARK],
    };
  }

  render() {
    const { width, height } = this.props;
    return <div ref={this.rootRef} style={{ width, height }} />;
  }
}
