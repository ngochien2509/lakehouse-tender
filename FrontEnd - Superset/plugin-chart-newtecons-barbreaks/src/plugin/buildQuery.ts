import { buildQueryContext } from '@superset-ui/core';
import { NewteconsBarBreaksFormData } from '../types';

export default function buildQuery(formData: NewteconsBarBreaksFormData) {
  return buildQueryContext(formData, baseQueryObject => [
    {
      ...baseQueryObject,
      columns: formData.groupby ?? [],
      metrics: formData.metrics ?? [],
    },
  ]);
}
