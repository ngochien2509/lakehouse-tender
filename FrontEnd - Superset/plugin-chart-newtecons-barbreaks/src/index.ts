// LƯU Ý 6.1: KHÔNG import { t } từ '@superset-ui/core' — t đã chuyển sang
// '@apache-superset/core/translation'; import nhầm → undefined → app init chết.
import { ChartMetadata, ChartPlugin } from '@superset-ui/core';

export { default as NewteconsPieChartPlugin } from './pie/plugin';
export { default as NewteconsFinanceChartPlugin } from './finance/plugin';
export { default as NewteconsMiniBarsChartPlugin } from './minibars/plugin';
export { default as NewteconsStackLineChartPlugin } from './stackline/plugin';
export { default as NewteconsVietnamChartPlugin } from './vietnam/plugin';
export { default as AccessDeniedCard } from './errorCard/AccessDeniedCard';
import buildQuery from './plugin/buildQuery';
import controlPanel from './plugin/controlPanel';
import transformProps from './plugin/transformProps';
import thumbnail from './images/thumbnail.png';

export default class NewteconsBarBreaksChartPlugin extends ChartPlugin {
  constructor() {
    super({
      buildQuery,
      controlPanel,
      transformProps,
      loadChart: () => import('./NewteconsBarBreaks'),
      metadata: new ChartMetadata({
        name: 'Newtecons Bar (Axis Breaks)',
        description:
          'Grouped bar Newtecons: axis breaks ECharts 6 (click zigzag mở khe), ' +
          'gradient cột, elasticOut, hover glow, watermark. Cột 1 = trục X, ' +
          'cột 2 = series.',
        tags: ['Newtecons', 'ECharts', 'Bar'],
        thumbnail,
      }),
    });
  }
}
