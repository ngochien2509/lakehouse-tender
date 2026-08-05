import { ChartMetadata, ChartPlugin, ChartProps } from '@superset-ui/core';
import { getMetricLabel } from '@superset-ui/core';
import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import buildQuery from '../plugin/buildQuery';
import { colName } from '../shared';
import { REGION_TYPE_CONTROLS } from '../regionTypeControls';
import thumbnail from '../images/thumbnail.png';
import { NewteconsFinanceProps } from './Chart';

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
              label: 'Cột 1 = trục X · Cột 2 (tuỳ chọn) = timeline (năm)',
            },
          },
        ],
        ['metrics'],
        ['adhoc_filters'],
        ['row_limit'],
      ],
    },
    {
      label: 'Lọc trong chart (Vùng · Loại hình)',
      expanded: true,
      controlSetRows: REGION_TYPE_CONTROLS,
    },
    {
      label: 'Newtecons style',
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'play_interval',
            config: {
              type: 'TextControl',
              isInt: true,
              label: 'Timeline playInterval (ms)',
              default: 1600,
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

function transformProps(chartProps: ChartProps): NewteconsFinanceProps {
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
    xCol: colName(groupby[0]),
    timeCol: groupby[1] ? colName(groupby[1]) : undefined,
    metricLabel: metric ? getMetricLabel(metric as never) : 'value',
    playInterval: Number(fd.playInterval ?? fd.play_interval ?? 1600) || 1600,
    // camelize của Superset đổi region_col → regionCol; đọc cả 2
    regionCol: (fd.regionCol ?? fd.region_col) as string | undefined,
    typeCol: (fd.typeCol ?? fd.type_col) as string | undefined,
  };
}

export default class NewteconsFinanceChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./Chart'),
      metadata: new ChartMetadata({
        name: 'Newtecons Finance (Timeline)',
        description:
          'Hiệu ứng Finance Indices 2002: timeline autoplay theo năm, bar ' +
          'gradient + markLine trung bình + markPoint cao/thấp nhất.',
        tags: ['Newtecons', 'ECharts', 'Timeline'],
        thumbnail,
      }),
    });
  }
}
