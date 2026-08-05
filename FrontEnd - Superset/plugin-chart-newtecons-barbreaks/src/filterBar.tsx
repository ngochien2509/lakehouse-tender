/** Thanh chip lọc DÙNG CHUNG cho bộ viz Newtecons — lọc client-side theo
 *  Vùng/Miền + Loại hình (+ Sort tuỳ chọn) ngay TRONG chart, không cần native
 *  filter dashboard. Chart truyền regionCol/typeCol (cột trong rows) → chip tự
 *  liệt kê giá trị + lọc. Đồng bộ phong cách chips sẵn có ở minibars. */
import React from 'react';

export interface ChartFilterState {
  region: string | null;
  type: string | null;
  /** null = giữ sort mặc định của chart. */
  sort: 'desc' | 'asc' | null;
}
export const EMPTY_FILTER: ChartFilterState = {
  region: null,
  type: null,
  sort: null,
};

/** Giá trị duy nhất của 1 cột trong rows (bỏ rỗng/null). */
export function distinctVals(
  rows: Record<string, string | number | null>[],
  col?: string,
): string[] {
  if (!col) return [];
  return [
    ...new Set(
      rows
        .map(r => String(r[col] ?? ''))
        .filter(v => v && v !== 'null' && v !== 'undefined'),
    ),
  ].sort((a, b) => a.localeCompare(b));
}

/** Lọc rows theo state (region/type). Cột không set hoặc chip = null → bỏ qua. */
export function applyChartFilter(
  rows: Record<string, string | number | null>[],
  regionCol: string | undefined,
  typeCol: string | undefined,
  s: ChartFilterState,
): Record<string, string | number | null>[] {
  return rows.filter(
    r =>
      (!s.region || !regionCol || String(r[regionCol]) === s.region) &&
      (!s.type || !typeCol || String(r[typeCol]) === s.type),
  );
}

/** Chiều cao thanh chip (chart div = height - FILTER_BAR_H khi có chip). */
export const FILTER_BAR_H = 34;

function Chip({
  label,
  active,
  color = '#0B4FD9',
  onClick,
}: {
  label: string;
  active: boolean;
  color?: string;
  onClick: () => void;
}) {
  return (
    <span
      onClick={onClick}
      style={{
        cursor: 'pointer',
        fontSize: 11,
        fontWeight: active ? 700 : 500,
        color: active ? '#fff' : '#5A6478',
        background: active ? color : '#EAF1FE',
        padding: '3px 9px',
        borderRadius: 9,
        userSelect: 'none',
        whiteSpace: 'nowrap',
        transition: 'background .15s',
      }}
    >
      {label}
    </span>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 9,
        fontWeight: 800,
        letterSpacing: 1,
        color: '#8A93A6',
        marginLeft: 4,
      }}
    >
      {children}
    </span>
  );
}

export function FilterBar({
  regions,
  types,
  state,
  onChange,
  sort = false,
}: {
  regions: string[];
  types: string[];
  state: ChartFilterState;
  onChange: (s: ChartFilterState) => void;
  sort?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 5,
        padding: '2px 4px 6px',
        height: FILTER_BAR_H,
        boxSizing: 'border-box',
        overflow: 'hidden',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {regions.length > 0 && (
        <>
          <GroupLabel>VÙNG</GroupLabel>
          <Chip
            label="Tất cả"
            active={!state.region}
            onClick={() => onChange({ ...state, region: null })}
          />
          {regions.map(r => (
            <Chip
              key={r}
              label={r}
              active={state.region === r}
              onClick={() =>
                onChange({ ...state, region: state.region === r ? null : r })
              }
            />
          ))}
        </>
      )}
      {types.length > 0 && (
        <>
          <GroupLabel>LOẠI HÌNH</GroupLabel>
          <Chip
            label="Tất cả"
            active={!state.type}
            color="#E09C00"
            onClick={() => onChange({ ...state, type: null })}
          />
          {types.map(t => (
            <Chip
              key={t}
              label={t}
              active={state.type === t}
              color="#E09C00"
              onClick={() =>
                onChange({ ...state, type: state.type === t ? null : t })
              }
            />
          ))}
        </>
      )}
      {sort && (
        <>
          <GroupLabel>SORT</GroupLabel>
          <Chip
            label="Giá ↓"
            active={state.sort === 'desc'}
            color="#0EAA6E"
            onClick={() =>
              onChange({ ...state, sort: state.sort === 'desc' ? null : 'desc' })
            }
          />
          <Chip
            label="Giá ↑"
            active={state.sort === 'asc'}
            color="#0EAA6E"
            onClick={() =>
              onChange({ ...state, sort: state.sort === 'asc' ? null : 'asc' })
            }
          />
        </>
      )}
    </div>
  );
}
