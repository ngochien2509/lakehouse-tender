/** 2 control cột DÙNG CHUNG cho controlPanel các viz Newtecons: chọn cột
 *  Vùng/Miền + Loại hình để chip lọc client-side (filterBar) có dữ liệu.
 *  Đổi cột → re-query (renderTrigger mặc định false) vì thay đổi cột fetch. */
import { ControlSetRow } from '@superset-ui/chart-controls';

interface DsCol {
  column_name: string;
  verbose_name?: string | null;
}
function colChoices(datasource: unknown): [string, string][] {
  const cols = (datasource as { columns?: DsCol[] } | null)?.columns ?? [];
  return cols.map(c => [c.column_name, c.verbose_name || c.column_name]);
}

export const REGION_TYPE_CONTROLS: ControlSetRow[] = [
  [
    {
      name: 'region_col',
      config: {
        type: 'SelectControl',
        label: 'Cột Vùng/Miền (chip lọc trong chart)',
        description:
          'Chọn cột region → chart hiện chip lọc theo miền (client-side)',
        clearable: true,
        default: null,
        mapStateToProps: (state: { datasource?: unknown }) => ({
          choices: colChoices(state?.datasource),
        }),
      },
    },
  ],
  [
    {
      name: 'type_col',
      config: {
        type: 'SelectControl',
        label: 'Cột Loại hình (chip lọc trong chart)',
        description: 'Chọn cột building_type → chip lọc theo loại hình',
        clearable: true,
        default: null,
        mapStateToProps: (state: { datasource?: unknown }) => ({
          choices: colChoices(state?.datasource),
        }),
      },
    },
  ],
];
