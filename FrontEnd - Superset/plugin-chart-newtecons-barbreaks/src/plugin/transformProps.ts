import { ChartProps, getMetricLabel } from '@superset-ui/core';
import { NewteconsBarBreaksFormData, NewteconsBarBreaksProps } from '../types';

/** Tên cột trong data rows: string giữ nguyên; adhoc column → label (khóa
 *  backend trả về) rồi mới tới sqlExpression. String(object) = "[object Object]"
 *  → mọi row dồn 1 category — bug đã dính, đừng lặp. */
function colName(c: unknown): string {
  if (typeof c === 'string') return c;
  const o = c as { label?: string; sqlExpression?: string } | null;
  return o?.label ?? o?.sqlExpression ?? '';
}

export default function transformProps(
  chartProps: ChartProps,
): NewteconsBarBreaksProps {
  const { width, height, formData, queriesData } = chartProps;
  const fd = formData as NewteconsBarBreaksFormData;
  const groupby = fd.groupby ?? [];
  const metric = (fd.metrics ?? [])[0];

  return {
    width,
    height,
    rows:
      (queriesData?.[0]?.data as Record<string, string | number | null>[]) ??
      [],
    xCol: colName(groupby[0]),
    seriesCol: groupby[1] ? colName(groupby[1]) : undefined,
    metricLabel: metric ? getMetricLabel(metric as never) : 'value',
    regionCol: (rec(fd).regionCol ?? rec(fd).region_col) as string | undefined,
    typeCol: (rec(fd).typeCol ?? rec(fd).type_col) as string | undefined,
    // chartProps.formData bị Superset CAMELIZE — đọc camelCase trước, snake sau
    gradient: rec(fd).gradient !== false,
    autoBreaks: (rec(fd).autoBreaks ?? rec(fd).auto_breaks) !== false,
    showValues: (rec(fd).showValues ?? rec(fd).show_values) !== false,
    barMaxWidth:
      Number(rec(fd).barMaxWidth ?? rec(fd).bar_max_width ?? 28) || 28,
  };
}

function rec(x: unknown): Record<string, unknown> {
  return x as Record<string, unknown>;
}
