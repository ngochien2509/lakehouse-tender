/** Newtecons Pie — donut "special label" + watermark lát nghiêng (demo
 *  `watermark`) + hiệu ứng MORPH pie ↔ nghị viện (demo
 *  `pie-parliament-transition`: universalTransition, cùng series id,
 *  tự luân phiên theo chu kỳ). */
import React, { createRef, PureComponent } from 'react';
import * as echarts from 'echarts';
import { HUB_SERIES, hexToRgba, watermarkPattern } from '../shared';

export interface NewteconsPieProps {
  width: number;
  height: number;
  rows: Record<string, string | number | null>[];
  nameCol: string;
  /** Cột 2 (tuỳ chọn) → pie-nest: vòng trong = nameCol, vòng ngoài = outerCol.
   *  Khi nested bật thì morph nghị viện tắt (universalTransition 1 ring). */
  outerCol?: string;
  metricLabel: string;
  donut: boolean;
  parliament: boolean;
  toggleInterval: number;
  colorAssign: Record<string, string>;
  /** Cross-filter: click lát vòng trong → lọc dashboard (bản đồ định vị theo);
   *  click lại lát đang chọn → bỏ lọc. */
  onSelect?: (name: string | null) => void;
}

/** Xếp ghế nghị viện theo vòng cung đồng tâm — nguyên bản demo. */
function parliamentLayout(
  startAngle: number, endAngle: number, totalAngle: number,
  r0: number, r1: number, size: number,
): [number, number][] {
  const rowsCount = Math.ceil((r1 - r0) / size);
  const points: [number, number][] = [];
  let r = r0;
  for (let i = 0; i < rowsCount; i += 1) {
    const ringSeats = Math.round((totalAngle * r) / size);
    const newSize = (totalAngle * r) / ringSeats;
    for (
      let k = Math.floor((startAngle * r) / newSize) * newSize;
      k < Math.floor((endAngle * r) / newSize) * newSize - 1e-6;
      k += newSize
    ) {
      const angle = k / r;
      points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
    r += size;
  }
  return points;
}

export default class NewteconsPie extends PureComponent<NewteconsPieProps> {
  rootRef = createRef<HTMLDivElement>();

  chart: ReturnType<typeof echarts.init> | undefined;

  timer: ReturnType<typeof setInterval> | undefined;

  showingPie = true;

  selectedName: string | null = null;

  componentDidMount() {
    this.chart = echarts.init(this.rootRef.current!);
    this.chart.on('click', (p: unknown) => {
      const { onSelect, outerCol } = this.props;
      if (!onSelect) return;
      const ev = p as { name?: string; seriesId?: string };
      // nested: chỉ vòng trong (vùng); 1 vòng: mọi lát
      if (outerCol && ev.seriesId !== 'inner') return;
      const name = ev.name ?? null;
      this.selectedName = this.selectedName === name ? null : name;
      onSelect(this.selectedName);
    });
    this.apply();
  }

  componentDidUpdate(prev: NewteconsPieProps) {
    const { width, height } = this.props;
    if (prev.width !== width || prev.height !== height) this.chart?.resize();
    this.apply();
  }

  componentWillUnmount() {
    if (this.timer) clearInterval(this.timer);
    this.chart?.dispose();
  }

  apply() {
    const { parliament, toggleInterval, outerCol } = this.props;
    if (this.timer) clearInterval(this.timer);
    this.showingPie = true;
    if (outerCol) {
      this.chart?.setOption(this.nestOption(), { notMerge: true });
      return;
    }
    this.chart?.setOption(this.pieOption(), { notMerge: true });
    if (parliament) {
      this.timer = setInterval(() => {
        this.showingPie = !this.showingPie;
        this.chart?.setOption(
          this.showingPie ? this.pieOption() : this.parliamentOption(),
        );
      }, Math.max(2000, toggleInterval));
    }
  }

  /** Kẹp label ngoài rìa vào trong canvas (label đáy tràn xuống card kế bên)
   *  + NÉ HÌNH TRÒN pie: label đáy bị đẩy lên có thể đè lên lát (case
   *  "TRUNG TÂM LOGISTICS THUẬN ĐẠO" 2026-07-24) → nếu rect sau khi dời dọc
   *  chạm vòng tròn bán kính R thì trượt ngang ra ngoài mép tròn; điểm cuối
   *  labelLine dời theo cả (dx, dy) để đường nối không đứt.
   *  radiusPct/centerYPct = radius ngoài + center Y của series (tỷ lệ). */
  clampFor(radiusPct: number, centerYPct: number) {
    return (p: {
      labelRect?: { x: number; y: number; width: number; height: number };
      labelLinePoints?: number[][];
    }) => {
      const lr = p.labelRect;
      if (!lr || !this.chart) return {};
      const W = this.chart.getWidth();
      const H = this.chart.getHeight();
      const pad = 4;
      let dy = 0;
      if (lr.y + lr.height > H - pad) dy = H - pad - lr.height - lr.y;
      else if (lr.y < pad + 20) dy = pad + 20 - lr.y; // chừa legend trên
      // Né vòng tròn (sau khi đã dời dọc). ECharts pie: radius % tính theo
      // min(W,H)/2, center x mặc định 50%.
      const cx = W / 2;
      const cy = H * centerYPct;
      const R = (radiusPct * Math.min(W, H)) / 2 + 10; // +10px margin
      const top = lr.y + dy;
      const bot = top + lr.height;
      const dyc = cy < top ? top - cy : cy > bot ? cy - bot : 0;
      let dx = 0;
      if (dyc < R) {
        const half = Math.sqrt(R * R - dyc * dyc);
        const left = cx - half;
        const right = cx + half;
        if (lr.x < right && lr.x + lr.width > left) {
          const side = lr.x + lr.width / 2 < cx ? -1 : 1;
          dx = side < 0 ? left - (lr.x + lr.width) : right - lr.x;
          // không đẩy lọt ra ngoài canvas
          const nx = Math.max(pad, Math.min(lr.x + dx, W - pad - lr.width));
          dx = nx - lr.x;
        }
      }
      if (!dy && !dx) return {};
      const pts = p.labelLinePoints?.map(
        pt => [pt[0], pt[1]] as [number, number],
      );
      if (pts?.length) {
        pts[pts.length - 1][0] += dx;
        pts[pts.length - 1][1] += dy;
        if (pts.length > 1) {
          pts[pts.length - 2][0] += dx * 0.5;
          pts[pts.length - 2][1] += dy * 0.5;
        }
      }
      return {
        x: lr.x + dx,
        y: lr.y + dy,
        align: 'left' as const, // x/y = mép trái-trên rect (giữ đúng hình học)
        verticalAlign: 'top' as const,
        labelLinePoints: pts as never,
      };
    };
  }

  /** colorAssign lookup có normalize NFC — key tiếng Việt từ JSON với giá trị
   *  DB có thể khác dạng tổ hợp dấu (NFC/NFD) → miss màu. */
  assignedColor(name: string): string | undefined {
    const { colorAssign } = this.props;
    const n = name.normalize('NFC');
    for (const [k, v] of Object.entries(colorAssign)) {
      if (k.normalize('NFC') === n) return v;
    }
    return undefined;
  }

  entries() {
    const { rows, nameCol, metricLabel } = this.props;
    return rows.map((r, i) => {
      const name = String(r[nameCol] ?? '');
      return {
        name,
        value: Number(r[metricLabel] ?? 0) || 0,
        color: this.assignedColor(name) ?? HUB_SERIES[i % HUB_SERIES.length],
      };
    });
  }

  baseOption(): echarts.EChartsOption {
    return {
      backgroundColor: watermarkPattern() as never,
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      tooltip: { trigger: 'item' },
      legend: {
        top: 0,
        right: 0,
        selector: [
          { type: 'all', title: 'All' },
          { type: 'inverse', title: 'Inv' },
        ],
      },
    };
  }

  pieOption(): echarts.EChartsOption {
    const { donut } = this.props;
    return {
      ...this.baseOption(),
      series: [
        {
          type: 'pie',
          id: 'distribution',
          universalTransition: true,
          animationDurationUpdate: 1000,
          radius: donut ? ['42%', '68%'] : [0, '68%'],
          center: ['50%', '54%'],
          padAngle: 2,
          itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
          label: {
            formatter: '{name|{b}}\n{val|{c} dự án · {d}%}',
            minMargin: 5,
            lineHeight: 16,
            rich: {
              name: { fontWeight: 700, fontSize: 12, color: '#0E1526' },
              val: { fontSize: 11, color: '#5A6478' },
            },
          },
          labelLine: { length: 16, length2: 10, smooth: true },
          labelLayout: this.clampFor(0.68, 0.54) as never,
          emphasis: {
            scaleSize: 6,
            itemStyle: {
              shadowBlur: 16,
              shadowColor: 'rgba(11, 79, 217, 0.35)',
            },
          },
          data: this.entries().map(e => ({
            name: e.name,
            value: e.value,
            itemStyle: {
              color: {
                type: 'radial' as const,
                x: 0.5, y: 0.5, r: 0.9,
                colorStops: [
                  { offset: 0, color: e.color },
                  { offset: 1, color: hexToRgba(e.color, 0.75) },
                ],
              },
            },
          })),
        },
      ],
    };
  }

  /** pie-nest: vòng trong = nameCol (tổng), vòng ngoài = outerCol theo nhóm
   *  cha, màu con = màu cha nhạt dần. */
  nestOption(): echarts.EChartsOption {
    const { rows, nameCol, outerCol, metricLabel } = this.props;
    const val = (r: Record<string, string | number | null>) =>
      Number(r[metricLabel] ?? 0) || 0;
    const innerMap = new Map<string, number>();
    rows.forEach(r => {
      const k = String(r[nameCol] ?? '');
      innerMap.set(k, (innerMap.get(k) ?? 0) + val(r));
    });
    const innerNames = [...innerMap.keys()].sort(
      (a, b) => (innerMap.get(b) ?? 0) - (innerMap.get(a) ?? 0),
    );
    const colorOf = (name: string, i: number) =>
      this.assignedColor(name) ?? HUB_SERIES[i % HUB_SERIES.length];
    const innerData = innerNames.map((n, i) => ({
      name: n,
      value: innerMap.get(n) ?? 0,
      itemStyle: { color: colorOf(n, i) },
    }));
    const outerData: {
      name: string;
      value: number;
      itemStyle: { color: string };
      label?: Record<string, unknown>;
      labelLine?: Record<string, unknown>;
    }[] = [];
    // Vùng ≥ 4 dự án: chỉ TOP 2 hiện tên đầy đủ, lát thứ 3 gom "… +N dự án"
    // đại diện phần còn lại, các lát sau ẩn label — tránh label đè nhau khi
    // 1 vùng có nhiều dự án; tooltip hover vẫn đầy đủ từng dự án.
    const MAX_LABELS = 2;
    innerNames.forEach((n, i) => {
      const group = rows
        .filter(r => String(r[nameCol]) === n)
        .map(r => ({ name: String(r[outerCol!] ?? ''), value: val(r) }))
        .sort((a, b) => b.value - a.value);
      const collapse = group.length > MAX_LABELS + 1;
      group.forEach((g, j) => {
        const item: (typeof outerData)[number] = {
          ...g,
          itemStyle: {
            color: hexToRgba(colorOf(n, i), 0.9 - Math.min(j, 3) * 0.15),
          },
        };
        if (collapse && j === MAX_LABELS) {
          item.label = {
            formatter: `{val|… +${group.length - MAX_LABELS} dự án}`,
          };
          item.labelLine = { length: 10, length2: 6 };
        } else if (collapse && j > MAX_LABELS) {
          item.label = { show: false };
          item.labelLine = { show: false };
        }
        outerData.push(item);
      });
    });
    return {
      ...this.baseOption(),
      // legend chỉ hiện VÒNG TRONG (vùng) — đủ 5+ dự án sẽ tràn tiêu đề
      legend: { top: 0, right: 0, data: innerNames },
      series: [
        {
          type: 'pie',
          id: 'inner',
          radius: [0, '34%'],
          center: ['50%', '54%'],
          label: {
            position: 'inner',
            fontSize: 10,
            color: '#fff',
            fontWeight: 700,
            formatter: '{b}\n{c}',
          },
          labelLine: { show: false },
          itemStyle: { borderColor: '#fff', borderWidth: 2 },
          data: innerData,
        },
        {
          type: 'pie',
          id: 'distribution',
          radius: ['46%', '72%'],
          center: ['50%', '54%'],
          padAngle: 2,
          // 3 vùng cùng bung label 1 lúc → để ECharts tự dạt label dọc 2 bên
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
          label: {
            formatter: '{name|{b}}\n{val|{c} · {d}%}',
            minMargin: 6,
            lineHeight: 15,
            // wrap thay vì cắt "..." — tên dự án dài xuống dòng
            width: 96,
            overflow: 'break' as const,
            rich: {
              name: { fontWeight: 700, fontSize: 11, color: '#0E1526' },
              val: { fontSize: 10, color: '#5A6478' },
            },
          },
          // "mũi tên" dẫn từ lát ra label — dài + đậm để thấy rõ đường nối
          labelLine: {
            length: 18,
            length2: 12,
            smooth: true,
            lineStyle: { width: 1.5 },
          },
          labelLayout: this.clampFor(0.72, 0.54) as never,
          emphasis: {
            scaleSize: 5,
            itemStyle: {
              shadowBlur: 14,
              shadowColor: 'rgba(11, 79, 217, 0.35)',
            },
          },
          animationEasing: 'elasticOut',
          animationDuration: 900,
          data: outerData,
        },
      ],
    };
  }

  parliamentOption(): echarts.EChartsOption {
    const entries = this.entries();
    const sum = Math.max(1e-9, entries.reduce((s, e) => s + e.value, 0));
    const angles: number[] = [0];
    let cur = 0;
    for (const e of entries) {
      cur += (e.value / sum) * Math.PI * 2;
      angles.push(cur);
    }
    return {
      ...this.baseOption(),
      series: [
        {
          type: 'custom',
          id: 'distribution',
          universalTransition: true,
          animationDurationUpdate: 1000,
          data: entries.map(e => e.value),
          coordinateSystem: 'none' as never,
          renderItem: ((params: { dataIndex: number }, api: {
            getWidth: () => number;
            getHeight: () => number;
          }) => {
            const idx = params.dataIndex;
            const viewSize = Math.min(api.getWidth(), api.getHeight());
            const r0 = (viewSize / 2) * 0.3;
            const r1 = (viewSize / 2) * 0.8;
            const size = viewSize / 50;
            const points = parliamentLayout(
              angles[idx], angles[idx + 1], Math.PI * 2, r0, r1, size,
            );
            return {
              type: 'group' as const,
              x: api.getWidth() / 2,
              y: api.getHeight() / 2,
              children: points.map(pt => ({
                type: 'circle' as const,
                autoBatch: true,
                shape: { cx: pt[0], cy: pt[1], r: size / 2 - 1 },
                style: { fill: entries[idx].color },
              })),
            };
          }) as never,
        },
      ],
    };
  }

  render() {
    const { width, height } = this.props;
    return <div ref={this.rootRef} style={{ width, height }} />;
  }
}
