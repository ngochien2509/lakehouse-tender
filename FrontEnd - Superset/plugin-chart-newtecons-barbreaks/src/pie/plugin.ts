import {
  Behavior,
  ChartMetadata,
  ChartPlugin,
  ChartProps,
} from '@superset-ui/core';
import { getMetricLabel } from '@superset-ui/core';
import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import buildQuery from '../plugin/buildQuery';
import { colName } from '../shared';
import thumbnail from '../images/thumbnail.png';
import { NewteconsPieProps } from './Chart';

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
              label: 'Cột 1 = vòng trong · Cột 2 (tuỳ chọn) = vòng ngoài (pie-nest)',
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
            name: 'donut',
            config: {
              type: 'CheckboxControl',
              label: 'Donut (khoét tâm)',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'parliament',
            config: {
              type: 'CheckboxControl',
              label: 'Morph pie ↔ nghị viện (pie-parliament-transition)',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'toggle_interval',
            config: {
              type: 'TextControl',
              isInt: true,
              label: 'Chu kỳ morph (ms)',
              default: 3500,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'color_assign',
            config: {
              type: 'TextControl',
              label: 'Màu theo tên (JSON)',
              default:
                '{"Bắc": "#E09C00", "Trung": "#34D399", "Nam": "#41C0F2"}',
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

function transformProps(chartProps: ChartProps): NewteconsPieProps {
  const { width, height, formData, queriesData, hooks } = chartProps;
  // LƯU Ý: chartProps.formData đã bị Superset CAMELIZE (color_assign→colorAssign)
  const fd = formData as unknown as Record<string, unknown>;
  const pick = (a: string, b: string) => fd[a] ?? fd[b];
  const groupby = (fd.groupby as unknown[]) ?? [];
  const metric = ((fd.metrics as unknown[]) ?? [])[0];
  let colorAssign: Record<string, string> = {};
  try {
    const raw = pick('colorAssign', 'color_assign');
    colorAssign =
      raw && typeof raw === 'object'
        ? (raw as Record<string, string>)
        : JSON.parse(String(raw ?? '{}'));
  } catch {
    colorAssign = {};
  }
  // cross-filter: chỉ emit khi dimension 1 là CỘT THẬT (string)
  const groupCol = typeof groupby[0] === 'string' ? groupby[0] : undefined;
  const setDataMask = hooks?.setDataMask;
  const onSelect =
    groupCol && setDataMask
      ? (name: string | null) =>
          setDataMask({
            extraFormData: name
              ? { filters: [{ col: groupCol, op: 'IN', val: [name] }] }
              : { filters: [] },
            filterState: {
              value: name ? [name] : null,
              selectedValues: name ? [name] : null,
            },
          } as never)
      : undefined;
  return {
    width,
    height,
    rows:
      (queriesData?.[0]?.data as Record<string, string | number | null>[]) ??
      [],
    nameCol: colName(groupby[0]),
    outerCol: groupby[1] ? colName(groupby[1]) : undefined,
    metricLabel: metric ? getMetricLabel(metric as never) : 'value',
    donut: pick('donut', 'donut') !== false,
    parliament: pick('parliament', 'parliament') !== false,
    toggleInterval:
      Number(pick('toggleInterval', 'toggle_interval') ?? 3500) || 3500,
    colorAssign,
    onSelect,
  };
}

export default class NewteconsPieChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./Chart'),
      metadata: new ChartMetadata({
        name: 'Newtecons Pie (Special Label + Watermark)',
        description:
          'Donut pie Newtecons: rich label (tên + số + %), padAngle, borderRadius, ' +
          'watermark NEWTECONS lát nghiêng, màu gán theo tên (JSON).',
        tags: ['Newtecons', 'ECharts', 'Pie'],
        thumbnail,
        behaviors: [Behavior.InteractiveChart],
      }),
    });
  }
}
