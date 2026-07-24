import { QueryFormData } from '@superset-ui/core';

export type NewteconsBarBreaksFormData = QueryFormData & {
  groupby: string[];
  metrics: unknown[];
  gradient?: boolean;
  autoBreaks?: boolean;
  showValues?: boolean;
  barMaxWidth?: number;
};

export interface NewteconsBarBreaksProps {
  width: number;
  height: number;
  /** Rows đã aggregate: mỗi row có cột x, cột series (tuỳ chọn) và giá trị metric. */
  rows: Record<string, string | number | null>[];
  xCol: string;
  seriesCol?: string;
  metricLabel: string;
  gradient: boolean;
  autoBreaks: boolean;
  showValues: boolean;
  barMaxWidth: number;
}
