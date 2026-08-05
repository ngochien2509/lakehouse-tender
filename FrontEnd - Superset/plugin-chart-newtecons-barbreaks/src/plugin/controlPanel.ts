import { ControlPanelConfig, sharedControls } from '@superset-ui/chart-controls';
import { REGION_TYPE_CONTROLS } from '../regionTypeControls';

const config: ControlPanelConfig = {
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
              label: 'Dimensions — cột 1 = trục X, cột 2 (tuỳ chọn) = series',
              description:
                'Ví dụ KPI②: cột 1 = band_label, cột 2 = building_type',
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
            name: 'gradient',
            config: {
              type: 'CheckboxControl',
              label: 'Gradient cột (đỉnh đặc → chân 45%)',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'auto_breaks',
            config: {
              type: 'CheckboxControl',
              label: 'Tự dò khe gãy trục (axis breaks, ECharts 6)',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'show_values',
            config: {
              type: 'CheckboxControl',
              label: 'Hiện giá trị trên đỉnh cột',
              default: true,
              renderTrigger: true,
            },
          },
        ],
        [
          {
            name: 'bar_max_width',
            config: {
              type: 'TextControl',
              isInt: true,
              label: 'Bề rộng cột tối đa (px)',
              default: 28,
              renderTrigger: true,
            },
          },
        ],
      ],
    },
  ],
};

export default config;
