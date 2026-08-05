/** Newtecons Mini Bars — port demo `matrix-mini-bar-data-collection` (ECharts 6
 *  matrix coordinate): bảng hàng × cột, mỗi ô 1 mini bar + giá trị. */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { HUB_SERIES, colName as _cn, hexToRgba } from '../shared';

export interface NewteconsMiniBarsProps {
  width: number;
  height: number;
  rows: Record<string, string | number | null>[];
  rowCol: string;
  colCol?: string;
  metricLabel: string;
  decimals: number;
  /** Đơn vị hiện sau số (vd "tr/m²"). */
  unit: string;
  /** Sắp xếp mặc định: 'group' (Kết cấu → Hoàn thiện) | 'value_desc' | 'value_asc'. */
  sortMode: string;
}

/** Nhóm = phần trước " · " của nhãn hàng; ưu tiên Kết cấu → Kết cấu thép → Hoàn thiện. */
function groupOf(label: string): string {
  return label.split(' · ')[0];
}
function groupPriority(g: string): number {
  if (g === 'Kết cấu') return 0;
  if (g.startsWith('Kết cấu')) return 1;
  if (g.startsWith('Hoàn thiện')) return 2;
  return 3;
}

/** 3 màu dòng Σ nhóm (user chốt): [bar, chữ đậm, nền ô nhãn SOLID] —
 *  thứ tự Kết cấu / Kết cấu thép / Hoàn thiện. Nền ô nhãn phải SOLID
 *  (blend sẵn 13% với trắng) để CHE chữ gốc của matrix — tint rgba
 *  trong suốt làm chữ gốc lộ dưới chữ overlay → ghosting. */
const SUB_STYLE: [string, string, string][] = [
  ['#80ED99', '#1F8B4C', '#EFFDF2'],
  ['#FF758F', '#C2334E', '#FFEDF0'],
  ['#FFD60A', '#8A6D00', '#FFFADF'],
];
/** Σ TỔNG tông CAM (user chốt 2026-07-24 thay blue): bar/nền/chữ. */
const TOTAL_BAR = '#E09C00';
const TOTAL_TXT = '#8A5A00';
const TOTAL_LABEL_TXT = '#B87700';
/** Nền ô nhãn Σ TỔNG — cam 10% blend trắng thành solid. */
const TOTAL_CELL_BG = '#FCF5E6';

interface MiniBarsState {
  /** Menu chuột phải "Xem 3D" — toạ độ trong chart + nhãn dòng đang trỏ. */
  menu: { x: number; y: number; label: string } | null;
}

export default class NewteconsMiniBars extends PureComponent<
  NewteconsMiniBarsProps,
  MiniBarsState
> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  /** Filter/sort tương tác trong chart (chips graphic clickable). */
  uiGroup = 'all';

  uiSort: string | null = null; // null → dùng sortMode từ Explore

  state: MiniBarsState = { menu: null };

  refresh = () => {
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  };

  /** Bắn đầu mục sang HUB host (iframe embed) → BimViewer soi model 3D.
   *  l2 rỗng = soi cả bộ môn; reset = hiện lại toàn bộ model. */
  post = (l1: string, l2: string) => {
    window.parent?.postMessage({ type: 'ntc-bim-view3d', l1, l2 }, '*');
    this.setState({ menu: null });
  };

  postReset = () => {
    window.parent?.postMessage({ type: 'ntc-bim-view3d', reset: true }, '*');
    this.setState({ menu: null });
  };

  /** Cuộn trang/dashboard → đóng menu (context menu chuẩn không trôi theo). */
  closeMenu = () => {
    if (this.state.menu) this.setState({ menu: null });
  };

  componentDidMount() {
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.setOption(this.buildOption());
    // Nút "Xem 3D" trong tooltip (HTML string) gọi qua global — đăng ký ở đây
    (window as unknown as Record<string, unknown>).__ntcBimView3d = (
      l1: string,
      l2: string,
    ) => this.post(l1, l2);
    // Chuột phải 1 dòng dữ liệu → menu "Xem mô hình 3D" (Σ TỔNG bỏ qua)
    this.chart.on('contextmenu', (params: unknown) => {
      const p = params as {
        data?: unknown[];
        event?: { offsetX?: number; offsetY?: number; event?: MouseEvent };
      };
      const raw = p.event?.event;
      raw?.preventDefault?.();
      const label = Array.isArray(p.data) ? String(p.data[1] ?? '') : '';
      if (!label || label === 'Σ TỔNG') {
        this.setState({ menu: null });
        return;
      }
      // Toạ độ theo bounding rect wrapper — đúng vị trí con trỏ kể cả khi
      // dashboard đã cuộn (offsetX của zrender tính theo canvas).
      const rect = this.rootRef.current?.getBoundingClientRect();
      const x = raw && rect ? raw.clientX - rect.left : p.event?.offsetX ?? 0;
      const y = raw && rect ? raw.clientY - rect.top : p.event?.offsetY ?? 0;
      this.setState({ menu: { x, y, label } });
    });
    this.chart.on('click', () => this.setState({ menu: null }));
    // capture = bắt cả scroll của container dashboard bên trong (không chỉ window)
    window.addEventListener('wheel', this.closeMenu, true);
    window.addEventListener('scroll', this.closeMenu, true);
  }

  componentDidUpdate(prev: NewteconsMiniBarsProps) {
    const { width, height } = this.props;
    if (prev.width !== width || prev.height !== height) this.chart?.resize();
    this.chart?.setOption(this.buildOption(), { notMerge: true });
  }

  componentWillUnmount() {
    window.removeEventListener('wheel', this.closeMenu, true);
    window.removeEventListener('scroll', this.closeMenu, true);
    delete (window as unknown as Record<string, unknown>).__ntcBimView3d;
    this.chart?.dispose();
  }

  buildOption(): echarts.EChartsOption {
    const {
      rows, rowCol, colCol, metricLabel, decimals, unit, sortMode,
      width, height,
    } = this.props;
    const fmt = (v: number) =>
      `${v.toFixed(decimals)}${unit ? ` ${unit}` : ''}`;
    const val = (r: Record<string, string | number | null>) =>
      Number(r[metricLabel] ?? 0) || 0;

    const cols = colCol
      ? [...new Set(rows.map(r => String(r[colCol] ?? '')))].sort()
      : [metricLabel];
    // Filter nhóm (chips trong chart) + sort theo chế độ đang chọn
    const activeSort = this.uiSort ?? sortMode ?? 'group';
    const allLabels = [...new Set(rows.map(r => String(r[rowCol] ?? '')))];
    const groups = [...new Set(allLabels.map(groupOf))].sort(
      (a, b) => groupPriority(a) - groupPriority(b) || a.localeCompare(b),
    );
    const maxOf = (label: string) =>
      Math.max(...rows.filter(r => String(r[rowCol]) === label).map(val), 0);
    const rowLabels = allLabels
      .filter(l => this.uiGroup === 'all' || groupOf(l) === this.uiGroup)
      .sort((a, b) => {
        if (activeSort === 'value_asc') return maxOf(a) - maxOf(b);
        if (activeSort === 'value_desc') return maxOf(b) - maxOf(a);
        return (
          groupPriority(groupOf(a)) - groupPriority(groupOf(b)) ||
          maxOf(b) - maxOf(a)
        );
      });
    const cellVal = (row: string, col: string): number => {
      const r = rows.find(
        x =>
          String(x[rowCol]) === row &&
          (!colCol || String(x[colCol]) === col),
      );
      return r ? val(r) : 0;
    };
    // Dòng Σ SUM mỗi nhóm theo từng cột: group mode chèn cuối mỗi block,
    // value mode dồn hết xuống cuối bảng.
    const SUB = 'Σ ';
    const subtotal = (g: string, c: string) =>
      allLabels
        .filter(l => groupOf(l) === g)
        .reduce((s, l) => s + cellVal(l, c), 0);
    const shownGroups = groups.filter(
      g => this.uiGroup === 'all' || g === this.uiGroup,
    );
    const TOTAL = 'Σ TỔNG';
    const displayRows: string[] = [];
    if (activeSort === 'group') {
      shownGroups.forEach(g => {
        displayRows.push(...rowLabels.filter(l => groupOf(l) === g));
        displayRows.push(SUB + g);
      });
    } else {
      displayRows.push(...rowLabels, ...shownGroups.map(g => SUB + g));
    }
    // Dòng TỔNG toàn bảng — tự cộng tổng giá MỌI nhóm per cột
    // (khi lọc 1 nhóm thì Σ nhóm đã là tổng → khỏi lặp)
    if (this.uiGroup === 'all') displayRows.push(TOTAL);
    const valueOf = (row: string, c: string) => {
      if (row === TOTAL) return groups.reduce((s, g) => s + subtotal(g, c), 0);
      return row.startsWith(SUB)
        ? subtotal(row.slice(SUB.length), c)
        : cellVal(row, c);
    };
    const extent = Math.max(
      1e-9,
      ...rows.map(val),
      ...shownGroups.flatMap(g => cols.map(c => subtotal(g, c))),
    );

    const makeRenderItem =
      (color: string) =>
      (
        params: { dataIndex: number },
        api: {
          value: (d: number) => unknown;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          layout?: (v: unknown[]) => any;
        },
      ) => {
        const xv = api.value(0);
        const yv = api.value(1);
        const v = Number(api.value(2)) || 0;
        const rect = api.layout?.([xv, yv])?.rect;
        if (!rect) return null;
        // ⚠ api.value(1) trên trục category trả ORDINAL (số) — lấy nhãn
        // qua dataIndex (data mỗi series map 1:1 displayRows).
        const label = displayRows[params.dataIndex] ?? '';
        const isTotal = label === TOTAL;
        const isSum = !isTotal && label.startsWith(SUB);
        const gi = isSum ? groups.indexOf(label.slice(SUB.length)) : -1;
        const sub = SUB_STYLE[Math.max(0, gi) % SUB_STYLE.length];
        const pad = 6;
        const maxW = Math.max(10, rect.width - pad * 2 - 56);
        const w = Math.min(maxW, Math.max(2, (v / extent) * maxW));
        const barFill = isTotal ? TOTAL_BAR : isSum ? sub[0] : color;
        const txtFill = isTotal ? TOTAL_TXT : isSum ? sub[1] : '#5A6478';
        // Bar chạm mép → số nằm TRONG bar (căn phải) để không lòi khung
        const text = fmt(v);
        const textW = text.length * (isTotal ? 6.8 : 5.8) + 6;
        const fitsAfter = pad + w + 5 + textW <= rect.width - pad;
        const children: unknown[] = [];
        if (isTotal || isSum) {
          // Highlight NGUYÊN dòng: nền ô data nhuộm màu phân biệt
          children.push({
            type: 'rect' as const,
            shape: {
              x: rect.x, y: rect.y, width: rect.width, height: rect.height,
            },
            style: {
              fill: isTotal
                ? 'rgba(224, 156, 0, 0.10)'
                : hexToRgba(sub[0], 0.13),
            },
          });
        }
        children.push(
          {
            type: 'rect' as const,
            shape: {
              x: rect.x + pad,
              y: rect.y + rect.height / 2 - (isTotal ? 9 : 7),
              width: w,
              height: isTotal ? 18 : 14,
              r: 4,
            },
            style: { fill: barFill },
          },
          {
            type: 'text' as const,
            style: {
              x: fitsAfter ? rect.x + pad + w + 5 : rect.x + pad + w - 7,
              y: rect.y + rect.height / 2,
              text,
              fill: fitsAfter ? txtFill : isTotal ? '#FFFFFF' : '#0E1526',
              align: fitsAfter ? ('left' as const) : ('right' as const),
              font: `${isTotal || isSum ? 'bold ' : ''}${
                isTotal ? 11 : 10
              }px Inter, sans-serif`,
              verticalAlign: 'middle' as const,
            },
          },
        );
        return { type: 'group' as const, children: children as never };
      };

    return {
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      tooltip: {
        // enterable: rê chuột VÀO tooltip được để bấm nút "Xem 3D"
        enterable: true,
        hideDelay: 260,
        formatter: (p: unknown) => {
          const v = (p as { value?: unknown[] }).value ?? [];
          const label = String(v[1] ?? '');
          const base = `<b>${label}</b><br/>${v[0]}: <b>${fmt(
            Number(v[2] ?? 0),
          )}</b>`;
          if (label === TOTAL) return base;
          const clean = label.startsWith(SUB) ? label.slice(SUB.length) : label;
          const [l1, l2 = ''] = clean.split(' · ');
          return (
            base +
            `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #E4EBF7">` +
            `<span onclick="window.__ntcBimView3d&&window.__ntcBimView3d('${l1}','${l2}')"` +
            ` style="cursor:pointer;color:#0B4FD9;font-weight:600">🧊 Xem mô hình 3D</span>` +
            `</div>`
          );
        },
      },
      matrix: {
        top: 42, left: 10, right: 10, bottom: 10,
        // Viền đen mặc định của matrix nằm ở backgroundStyle (khung ngoài)
        // + dividerLineStyle (đường chia header) — itemStyle.borderColor
        // từng cell KHÔNG đủ. Làm dịu về tông xanh nhạt cho hợp khung glass.
        backgroundStyle: { borderColor: '#C9D9F4', borderWidth: 1 },
        x: {
          data: cols.map(c => ({ value: c })),
          levelSize: 30,
          label: { fontWeight: 'bold', color: '#08306B' },
          itemStyle: { color: '#EAF1FE', borderColor: '#C9D9F4' },
          dividerLineStyle: { color: '#C9D9F4', width: 1 },
        },
        y: {
          data: displayRows,
          levelSize: 170,
          label: { fontSize: 10, color: '#0E1526' },
          itemStyle: { color: '#F7FAFF', borderColor: '#D9E4F5' },
          dividerLineStyle: { color: '#D9E4F5', width: 1 },
        },
        body: { itemStyle: { color: '#FFFFFF', borderColor: '#E4EBF7' } },
      } as never,
      series: cols.map((c, ci) => ({
        type: 'custom' as const,
        name: c,
        coordinateSystem: 'matrix' as never,
        renderItem: makeRenderItem(
          hexToRgba(HUB_SERIES[ci % HUB_SERIES.length], 0.9),
        ) as never,
        encode: { x: 0, y: 1 },
        data: displayRows.map(rl => [c, rl, valueOf(rl, c)]),
      })),
      // Hàng chips filter nhóm (trái) + sort (phải) — clickable graphic
      // + khung GLASS NỔI 3D quanh bảng (nền bo góc đổ bóng + viền kính 2 lớp)
      graphic: (() => {
        // CHỈ stroke (không fill) — rect fill từng ĐÈ MẤT nhãn hàng/header
        // (graphic vẽ trên nền matrix, dưới custom series). Shadow bám stroke
        // vẫn cho hiệu ứng viền kính nổi 3D.
        const glassFrame = [
          {
            type: 'rect' as const,
            silent: true,
            z: 100,
            shape: {
              x: 4.5, y: 36.5, width: width - 9, height: height - 43, r: 14,
            },
            style: {
              fill: 'transparent',
              stroke: 'rgba(11, 79, 217, 0.4)',
              lineWidth: 1.5,
              shadowBlur: 18,
              shadowColor: 'rgba(11, 79, 217, 0.35)',
              shadowOffsetY: 5,
            },
          },
          {
            type: 'rect' as const,
            silent: true,
            z: 100,
            shape: {
              x: 7, y: 39, width: width - 14, height: height - 48, r: 11,
            },
            style: {
              fill: 'transparent',
              stroke: 'rgba(255, 255, 255, 0.95)',
              lineWidth: 1,
            },
          },
        ];
        let gx = 8;
        const groupChips = ['all', ...groups].map(g => {
          const label = g === 'all' ? 'Tất cả' : g;
          const active = this.uiGroup === g;
          const chip = {
            type: 'text' as const,
            left: gx,
            top: 8,
            style: {
              text: label,
              font: `${active ? '700' : '500'} 11px Inter, sans-serif`,
              fill: active ? '#FFFFFF' : '#5A6478',
              backgroundColor: active ? '#0B4FD9' : '#EAF1FE',
              padding: [4, 10] as [number, number],
              borderRadius: 9,
            },
            onclick: () => {
              this.uiGroup = g;
              this.refresh();
            },
          };
          gx += label.length * 6.8 + 30;
          return chip;
        });
        const sortChips = (
          [['group', 'Nhóm'], ['value_desc', 'Giá ↓'], ['value_asc', 'Giá ↑']] as const
        ).map(([key, label], i) => {
          const active = activeSort === key;
          return {
            type: 'text' as const,
            right: 8 + (2 - i) * 62,
            top: 8,
            style: {
              text: label,
              font: `${active ? '700' : '500'} 11px Inter, sans-serif`,
              fill: active ? '#FFFFFF' : '#5A6478',
              backgroundColor: active ? '#E09C00' : '#FbF0DA',
              padding: [4, 10] as [number, number],
              borderRadius: 9,
            },
            onclick: () => {
              this.uiSort = key;
              this.refresh();
            },
          };
        });
        // Highlight NGUYÊN DÒNG kể cả CỘT NHÃN: graphic luôn vẽ TRÊN text
        // của matrix (bằng chứng: rect fill từng che nhãn) → phủ tint lên ô
        // nhãn dòng Σ + tự vẽ lại chữ bold theo màu nhóm.
        const rowsTop = 42 + 30; // matrix.top + x levelSize (header)
        const rowH = (height - rowsTop - 10) / Math.max(1, displayRows.length);
        const labelHighlights = displayRows.flatMap((l, i) => {
          const isTot = l === TOTAL;
          const isSub2 = !isTot && l.startsWith(SUB);
          if (!isTot && !isSub2) return [];
          const gi2 = isSub2 ? groups.indexOf(l.slice(SUB.length)) : -1;
          const sub2 = SUB_STYLE[Math.max(0, gi2) % SUB_STYLE.length];
          const y0 = rowsTop + i * rowH;
          return [
            {
              type: 'rect' as const,
              silent: true,
              z: 50,
              shape: { x: 11, y: y0 + 1, width: 168, height: rowH - 2 },
              style: { fill: isTot ? TOTAL_CELL_BG : sub2[2] },
            },
            {
              type: 'text' as const,
              silent: true,
              z: 51,
              style: {
                x: 10 + 85,
                y: y0 + rowH / 2,
                text: l,
                fill: isTot ? TOTAL_LABEL_TXT : sub2[1],
                font: `bold ${isTot ? 11 : 10}px Inter, sans-serif`,
                align: 'center' as const,
                verticalAlign: 'middle' as const,
              },
            },
          ];
        });
        return [
          ...glassFrame, ...labelHighlights, ...groupChips, ...sortChips,
        ];
      })() as never,
    };
  }

  render() {
    const { width, height } = this.props;
    const { menu } = this.state;
    return (
      <div
        style={{ width, height, position: 'relative' }}
        onContextMenu={e => {
          // Chặn cả menu trình duyệt LẪN ChartContextMenu của Superset
          // (Add cross-filter/Drill by) — không stopPropagation thì menu
          // Superset đè mất menu "Xem 3D".
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div ref={this.rootRef} style={{ width, height }} />
        {menu && (
          <div
            style={{
              position: 'absolute',
              left: Math.max(4, Math.min(menu.x, width - 230)),
              top: Math.max(4, Math.min(menu.y, height - 46)),
              zIndex: 1100, // trên dropdown antd Superset (~1050)
              background: '#FFFFFF',
              border: '1px solid #C9D9F4',
              borderRadius: 10,
              boxShadow: '0 8px 24px rgba(14, 21, 38, 0.18)',
              padding: 4,
              minWidth: 210,
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            {(() => {
              const clean = menu.label.startsWith('Σ ')
                ? menu.label.slice(2)
                : menu.label;
              const [l1, l2 = ''] = clean.split(' · ');
              const items: { key: string; body: React.ReactNode; act: () => void }[] = [];
              if (l2)
                items.push({
                  key: 'row',
                  body: (
                    <>
                      🧊 <b>Xem mô hình 3D</b> — {clean}
                    </>
                  ),
                  act: () => this.post(l1, l2),
                });
              items.push({
                key: 'group',
                body: (
                  <>
                    🏗 <b>Soi cả nhóm</b> — {l1}
                  </>
                ),
                act: () => this.post(l1, ''),
              });
              items.push({
                key: 'reset',
                body: <>✕ Hiện tất cả mô hình</>,
                act: this.postReset,
              });
              return items.map(it => (
                <div
                  key={it.key}
                  onClick={it.act}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLDivElement).style.background =
                      '#EAF1FE';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLDivElement).style.background = '';
                  }}
                  style={{
                    padding: '7px 10px',
                    fontSize: 12,
                    cursor: 'pointer',
                    borderRadius: 7,
                    color: '#0E1526',
                  }}
                >
                  {it.body}
                </div>
              ));
            })()}
          </div>
        )}
      </div>
    );
  }
}
