import { ChartMetadata, ChartPlugin, ChartProps } from '@superset-ui/core';
import { getMetricLabel } from '@superset-ui/core';
import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import buildQuery from '../plugin/buildQuery';
import { colName } from '../shared';
import thumbnail from '../images/thumbnail.png';
import { NewteconsStackLineProps } from './Chart';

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
              label: 'Cột 1 = trục X · Cột 2 (tuỳ chọn) = lớp stack',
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
            name: 'show_total_line',
            config: {
              type: 'CheckboxControl',
              label: 'Line tăng trưởng (trục Y phải)',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'unit',
            config: {
              type: 'TextControl',
              label: 'Đơn vị',
              default: 'tr/m²',
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

function transformProps(chartProps: ChartProps): NewteconsStackLineProps {
  const { width, height, formData, queriesData } = chartProps;
  const fd = formData as unknown as Record<string, unknown>;
  const pick = (a: string, b: string) => fd[a] ?? fd[b];
  const groupby = (fd.groupby as unknown[]) ?? [];
  const metrics = (fd.metrics as unknown[]) ?? [];
  return {
    width,
    height,
    rows:
      (queriesData?.[0]?.data as Record<string, string | number | null>[]) ??
      [],
    xCol: colName(groupby[0]),
    stackCol: groupby[1] ? colName(groupby[1]) : undefined,
    metricLabel: metrics[0] ? getMetricLabel(metrics[0] as never) : 'value',
    metric2Label: metrics[1]
      ? getMetricLabel(metrics[1] as never)
      : undefined,
    showTotalLine:
      (pick('showTotalLine', 'show_total_line') as boolean) !== false,
    unit: String(fd.unit ?? 'tr/m²'),
  };
}

export default class NewteconsStackLineChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./Chart'),
      metadata: new ChartMetadata({
        name: 'Newtecons Stack + Line (2 trục Y)',
        description:
          'Cột chồng (bar-stack) + line tăng trưởng trên trục Y phải ' +
          '(multiple-y-axis): stack theo cột 2, line = metric 2 hoặc tổng stack.',
        tags: ['Newtecons', 'ECharts', 'Bar', 'Line'],
        thumbnail,
      }),
    });
  }
}
