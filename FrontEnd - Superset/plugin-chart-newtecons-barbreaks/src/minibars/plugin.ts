import { ChartMetadata, ChartPlugin, ChartProps } from '@superset-ui/core';
import { getMetricLabel } from '@superset-ui/core';
import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import buildQuery from '../plugin/buildQuery';
import { colName } from '../shared';
import thumbnail from '../images/thumbnail.png';
import { NewteconsMiniBarsProps } from './Chart';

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
              label: 'Cột 1 = hàng (row) · Cột 2 (tuỳ chọn) = cột (column)',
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
            name: 'decimals',
            config: {
              type: 'TextControl',
              isInt: true,
              label: 'Số chữ số lẻ',
              default: 2,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'unit',
            config: {
              type: 'TextControl',
              label: 'Đơn vị sau số',
              default: 'tr/m²',
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'sort_mode',
            config: {
              type: 'SelectControl',
              label: 'Sắp xếp mặc định',
              default: 'group',
              choices: [
                ['group', 'Theo nhóm (Kết cấu → Hoàn thiện)'],
                ['value_desc', 'Giá giảm dần'],
                ['value_asc', 'Giá tăng dần'],
              ],
              clearable: false,
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

function transformProps(chartProps: ChartProps): NewteconsMiniBarsProps {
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
    rowCol: colName(groupby[0]),
    colCol: groupby[1] ? colName(groupby[1]) : undefined,
    metricLabel: metric ? getMetricLabel(metric as never) : 'value',
    decimals: Number(fd.decimals ?? 2) || 2,
    unit: String(fd.unit ?? 'tr/m²'),
    sortMode: String(fd.sortMode ?? fd.sort_mode ?? 'group'),
  };
}

export default class NewteconsMiniBarsChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./Chart'),
      metadata: new ChartMetadata({
        name: 'Newtecons Mini Bars (Matrix)',
        description:
          'Bảng matrix mini bars (demo matrix-mini-bar ECharts 6): mỗi ô một ' +
          'thanh bar nhỏ + giá trị, hàng sort theo giá trị.',
        tags: ['Newtecons', 'ECharts', 'Matrix', 'Table'],
        thumbnail,
      }),
    });
  }
}
