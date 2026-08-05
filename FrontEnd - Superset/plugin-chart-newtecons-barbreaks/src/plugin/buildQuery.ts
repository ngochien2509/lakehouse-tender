import { buildQueryContext } from '@superset-ui/core';
import { NewteconsBarBreaksFormData } from '../types';
import { colName } from '../shared';

/** buildQuery DÙNG CHUNG cho mọi viz Newtecons. Ngoài groupby, fetch THÊM
 *  region_col / type_col (nếu control set) để chip lọc client-side có dữ liệu —
 *  dedupe theo tên cột để không thêm trùng cột đã có trong groupby. */
export default function buildQuery(formData: NewteconsBarBreaksFormData) {
  const fd = formData as unknown as Record<string, unknown>;
  const groupby = (formData.groupby ?? []) as unknown[];
  const have = new Set(groupby.map(colName));
  const extra = [fd.region_col, fd.type_col].filter(
    (c): c is string => Boolean(c) && !have.has(colName(c)),
  );
  return buildQueryContext(formData, baseQueryObject => [
    {
      ...baseQueryObject,
      columns: [...groupby, ...extra],
      metrics: formData.metrics ?? [],
    },
  ]);
}
