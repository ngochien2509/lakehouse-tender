import { ChartMetadata, ChartPlugin, ChartProps } from '@superset-ui/core';
import { getMetricLabel } from '@superset-ui/core';
import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import buildQuery from '../plugin/buildQuery';
import { colName } from '../shared';
import thumbnail from '../images/thumbnail.png';
import { NewteconsVietnamProps } from './Chart';

const controlPanel: ControlPanelConfig = {
  controlPanelSections: [
    {
      label: 'Query',
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'groupby',
            config: {
              ...sharedControls.groupby,
              label: 'Cột ISO tỉnh (vd VN-44) — khớp thuộc tính ISO của geojson',
              description: 'Chọn cột iso (ISO 3166-2) để tô màu theo tỉnh',
            },
          },
        ],
        ['metrics'],
        ['adhoc_filters'],
        ['row_limit'],
      ],
    },
    {
      label: 'Newtecons style',
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'unit',
            config: {
              type: 'TextControl',
              label: 'Đơn vị hiện sau số (tooltip)',
              default: 'dự án',
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

function transformProps(chartProps: ChartProps): NewteconsVietnamProps {
  const { width, height, formData, queriesData } = chartProps;
  const fd = formData as unknown as Record<string, unknown>;
  const groupby = (fd.groupby as unknown[]) ?? [];
  const metric = ((fd.metrics as unknown[]) ?? [])[0];
  return {
    width,
    height,
    rows:
      (queriesData?.[0]?.data as Record<string, string | number | null>[]) ??
      [],
    isoCol: colName(groupby[0]),
    metricLabel: metric ? getMetricLabel(metric as never) : 'value',
    unit: String(fd.unit ?? 'dự án'),
  };
}

export default class NewteconsVietnamChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./Chart'),
      metadata: new ChartMetadata({
        name: 'Newtecons Vietnam (Bản đồ tỉnh)',
        description:
          'Bản đồ tỉnh Việt Nam tô màu theo dữ liệu (ISO tỉnh) + quần đảo ' +
          'Hoàng Sa/Trường Sa. Thay country_map built-in để hiện biển đảo.',
        tags: ['Newtecons', 'ECharts', 'Map'],
        thumbnail,
      }),
    });
  }
}
