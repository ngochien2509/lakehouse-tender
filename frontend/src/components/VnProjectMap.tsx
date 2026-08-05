"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts";
import { ChevronDown, Search, X } from "lucide-react";

import { Kpi1Row, Kpi3Row, KpiFilters } from "@/lib/api";
import { toPieSpecialData } from "@/lib/toPieSpecial";
import { useKpi } from "@/lib/useKpi";
import BentoCard from "./BentoCard";
import PieSpecialLabel from "./charts/PieSpecialLabel";
import CountUp from "./CountUp";
import EChart from "./EChart";
import GalaxyBackdrop from "./GalaxyBackdrop";
import NeonBandLines from "./NeonBandLines";
import RegionTile3D from "./RegionTile3D";

/** KPI① hợp nhất — 1 card lồng: tiles đếm vùng + pie cơ cấu + GEO map
 *  effectScatter (skill superset-echarts-components §4) + lớp media Higgsfield
 *  (ambient-loop Seedance, light-sweep) — tất cả cùng nguồn publish layer. */
const SCAFFOLD: Kpi1Row[] = [
  { thu_tu: 1, region: "Bắc", so_du_an: 0 },
  { thu_tu: 2, region: "Trung", so_du_an: 0 },
  { thu_tu: 3, region: "Nam", so_du_an: 0 },
];
// Đồng bộ màu vùng với card KPI① cũ (Bắc cyan · Trung amber · Nam emerald)
const REGION_COLOR: Record<string, string> = {
  "Bắc": "#41C0F2", "Trung": "#F5B31A", "Nam": "#34D399",
};
const BUILDING_TYPES = ["Nhà ở cao tầng", "Công nghiệp"];
// Dải đơn giá — thứ tự + màu đồng bộ toàn hệ (<5 lá · 5–6 cyan · 6–7 dương · ≥7 cam)
const BAND_ORDER = ["<5", "5–6", "6–7", "≥7"];
const BAND_COLOR: Record<string, string> = {
  "<5": "#0EAA6E", "5–6": "#0E9FD8", "6–7": "#0B4FD9", "≥7": "#E09C00",
};
// Emblem landmark neon 3 miền (Higgsfield gpt_image_2 + remove_background)
const REGION_EMBLEM: Record<string, string> = {
  "Bắc": "/media/region-bac-neon.png",
  "Trung": "/media/region-trung-neon.png",
  "Nam": "/media/region-nam-neon.png",
};

/* Ảnh minh hoạ dự án (Unsplash stock) — chuyển từ OverviewBento khi gộp 1 vùng */
const PROJECT_IMG: Record<string, string> = {
  "Mapletree BG": "https://images.unsplash.com/photo-1553413077-190dd305871c?w=800&q=60&auto=format&fit=crop",
  "Yen Phong ESR": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&q=60&auto=format&fit=crop",
  "Mizuki CC5": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=60&auto=format&fit=crop",
  "Global City CT3": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=60&auto=format&fit=crop",
  "Thuan Dao": "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&q=60&auto=format&fit=crop",
};
const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=60&auto=format&fit=crop";
// Chip màu loại hình trong card rich-label (HUB_SERIES — khác dải màu vùng)
const TYPE_COLOR: Record<string, string> = {
  "Nhà ở cao tầng": "#0B4FD9", "Công nghiệp": "#E09C00",
};

/** Vị trí THẬT theo tên dự án (khớp mapping tỉnh của chart Superset country_map);
 *  dự án mới chưa rõ tỉnh → fallback anchor vùng. */
const PROJECT_COORDS: Record<string, [number, number]> = {
  "Mapletree BG": [106.19, 21.28],   // Bắc Giang
  "Yen Phong ESR": [105.96, 21.2],   // Yên Phong, Bắc Ninh
  "Mizuki CC5": [106.63, 10.72],     // Bình Chánh, TP.HCM
  "Global City CT3": [106.76, 10.8], // Thủ Đức, TP.HCM
  "Thuan Dao": [106.48, 10.64],      // Bến Lức, Long An
};
const REGION_FALLBACK: Record<string, [number, number]> = {
  "Bắc": [105.85, 21.03], "Trung": [108.22, 16.07], "Nam": [106.7, 10.78],
};
// Card thống kê miền đặt RA NGOÀI bản đồ + đường nối trỏ vào miền (callout
// theo reference user 2026-07-24): Bắc & Nam bên trái, Trung bên phải
const REGION_TAG_POS: Record<string, [number, number]> = {
  "Bắc": [99.8, 21.9], "Trung": [111.2, 15.0], "Nam": [100.3, 10.2],
};
// Đường nối: [điểm neo TRONG miền, điểm phía card]
const REGION_LINE: Record<string, [[number, number], [number, number]]> = {
  "Bắc": [[105.0, 21.5], [100.7, 21.9]],
  "Trung": [[107.5, 15.9], [110.5, 15.0]],
  "Nam": [[106.3, 10.3], [101.2, 10.2]],
};

interface MapPoint {
  name: string;
  value: [number, number, number];
  building_type: string;
  region: string;
  project_id: string;
  year: number | null;
  band_label: string | null;
}

/** Adapter thuần (skill B4): rows KPI③ → điểm bản đồ, dedupe CAO/THẤP theo project. */
export function toMapPoints(rows: Kpi3Row[]): MapPoint[] {
  const seen = new Map<string, Kpi3Row>();
  for (const r of rows) if (!seen.has(r.project_id)) seen.set(r.project_id, r);
  const used = new Map<string, number>();
  return [...seen.values()].map((r) => {
    const base = PROJECT_COORDS[r.project_id] ?? REGION_FALLBACK[r.region] ?? [106, 16];
    // Nhiều dự án cùng toạ độ (fallback vùng) → toả nhẹ, không chồng điểm
    const key = base.join(",");
    const n = used.get(key) ?? 0;
    used.set(key, n + 1);
    return {
      name: r.project_name,
      value: [base[0] + n * 0.3, base[1] - n * 0.22, r.don_gia_m2] as [number, number, number],
      building_type: r.building_type,
      region: r.region,
      project_id: r.project_id,
      year: r.year,
      band_label: r.band_label,
    };
  });
}

export default function VnProjectMap({
  filters,
  onRegionSelect,
  onTypeSelect,
}: {
  filters: KpiFilters;
  /** Click tile miền → set/clear filter vùng dùng CHUNG state trang
   *  (lồng với search + tab loại hình của lưới card + mọi KPI chart). */
  onRegionSelect?: (region?: string) => void;
  /** Tab loại hình → set filter building_type CHUNG (sidebar BỘ LỌC đã bỏ). */
  onTypeSelect?: (type?: string) => void;
}) {
  const k1 = useKpi<Kpi1Row>(1);
  const k3 = useKpi<Kpi3Row>(3, filters);
  // Nguồn RIÊNG cho BẢN ĐỒ — chỉ lọc loại hình, KHÔNG lọc miền: luôn giữ đủ
  // 3 miền để chọn 1 miền thì DIM các miền khác (không xoá hẳn). Tile miền
  // và bản đồ giao tiếp qua filters.region dùng chung state trang.
  const k3Map = useKpi<Kpi3Row>(3, { building_type: filters.building_type });
  const [mapReady, setMapReady] = useState(() => Boolean(echarts.getMap("VN")));
  const [selected, setSelected] = useState<MapPoint | null>(null);
  const [q, setQ] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  // Tab loại hình dùng filter CHUNG của trang (không còn state cục bộ)
  const tab = filters.building_type;

  // Dedupe CAO/THẤP → 1 dòng/dự án cho lưới card chi tiết (gộp từ OverviewBento)
  const projects = useMemo(() => {
    const seen = new Map<string, Kpi3Row>();
    for (const r of k3.data?.rows ?? []) if (!seen.has(r.project_id)) seen.set(r.project_id, r);
    return [...seen.values()];
  }, [k3.data]);
  const cardList = projects
    .filter((p) => !tab || p.building_type === tab)
    .filter((p) => {
      const s = q.trim().toLowerCase();
      return !s || p.project_name.toLowerCase().includes(s) || p.project_id.toLowerCase().includes(s);
    });
  // Chi tiết hiện khi: bấm nút, click tile miền, đang tìm kiếm, hoặc chọn tab
  const showDetail =
    detailOpen || Boolean(filters.region) || Boolean(q.trim()) || Boolean(tab);

  // Đổi filter → dự án chọn có thể không còn trên map → ẩn panel (derive, không effect)
  const selectedVisible = useMemo(() => {
    if (!selected) return null;
    const stillThere = (k3Map.data?.rows ?? []).some(
      (r) => r.project_id === selected.project_id,
    );
    return stillThere ? selected : null;
  }, [k3Map.data, selected]);

  useEffect(() => {
    if (echarts.getMap("VN")) return; // đã đăng ký từ session trước
    let cancelled = false;
    fetch("/geo/vietnam.geo.json")
      .then((r) => r.json())
      .then((gj) => {
        echarts.registerMap("VN", gj);
        if (!cancelled) setMapReady(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const regionRows = k1.data?.rows?.length ? k1.data.rows : SCAFFOLD;

  // Pie Special Label (demo pie-rich-text): slice chọn nở card breakdown loại hình
  const pieData = useMemo(
    () => toPieSpecialData(regionRows, k3.data?.rows ?? [], REGION_COLOR, TYPE_COLOR),
    [regionRows, k3.data],
  );

  // ── Zoom bay vào dự án khi click marker (tween center/zoom bằng rAF —
  //    setOption geo.center/zoom không tự animate) ──────────────────────
  const DEFAULT_VIEW: { c: [number, number]; z: number } = useMemo(
    () => ({ c: [105.8, 15.97], z: 1 }), // tâm bbox VN — khớp auto-center khi zoom 1
    [],
  );
  const instRef = useRef<ReturnType<typeof echarts.init> | null>(null);
  const viewRef = useRef({ ...DEFAULT_VIEW });
  const flyRaf = useRef(0);
  // Đang phóng to → hiện nút "⟲ Toàn quốc" (kèm wheel-zoom roam:"scale")
  const [zoomed, setZoomed] = useState(false);
  const flyTo = useCallback((c: [number, number], z: number) => {
    const inst = instRef.current;
    if (!inst) return;
    setZoomed(z > 1.15);
    cancelAnimationFrame(flyRaf.current);
    const from = { c: [...viewRef.current.c] as [number, number], z: viewRef.current.z };
    const t0 = performance.now();
    const DUR = 700;
    const ease = (u: number) =>
      u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / DUR);
      const e = ease(u);
      const cc: [number, number] = [
        from.c[0] + (c[0] - from.c[0]) * e,
        from.c[1] + (c[1] - from.c[1]) * e,
      ];
      const zz = from.z + (z - from.z) * e;
      viewRef.current = { c: cc, z: zz };
      inst.setOption({ geo: { center: cc, zoom: zz } });
      if (u < 1) flyRaf.current = requestAnimationFrame(step);
    };
    flyRaf.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => () => cancelAnimationFrame(flyRaf.current), []);

  const mapOption = useMemo<echarts.EChartsOption>(() => {
    const activeRegion = filters.region;
    const isDim = (region: string) => Boolean(activeRegion) && region !== activeRegion;
    const rawPoints = toMapPoints(k3Map.data?.rows ?? []);
    const prices = rawPoints.map((p) => p.value[2]);
    const min = Math.min(...prices, Infinity);
    const max = Math.max(...prices, -Infinity);
    // Icon nhỏ gọn theo yêu cầu — 14..24px theo đơn giá
    const size = (v: number) =>
      max > min ? 14 + ((v - min) / (max - min)) * 10 : 18;
    // Chọn 1 miền → marker + label miền khác MỜ đi (opacity thấp), miền
    // đang chọn giữ nguyên rực. Không lọc bỏ → vẫn thấy toàn cảnh 3 miền.
    const points = rawPoints.map((p) => {
      const dim = isDim(p.region);
      return {
        ...p,
        itemStyle: dim ? { opacity: 0.16 } : undefined,
        label: dim
          ? { opacity: 0.22, color: "#8A93A6", backgroundColor: "rgba(255,255,255,0.55)" }
          : undefined,
      };
    });
    const counts = new Map(regionRows.map((r) => [r.region, r.so_du_an]));
    // Đơn giá TB mỗi miền — dedupe theo project (k3Map có 2 chiều CAO/THẤP)
    const uniq = new Map<string, Kpi3Row>();
    for (const r of k3Map.data?.rows ?? []) uniq.set(r.project_id, r);
    const sums = new Map<string, { s: number; c: number }>();
    for (const p of uniq.values()) {
      const e = sums.get(p.region) ?? { s: 0, c: 0 };
      e.s += p.don_gia_m2;
      e.c += 1;
      sums.set(p.region, e);
    }
    const regionAvg = new Map(
      [...sums].map(([rg, e]) => [rg, e.s / e.c]),
    );

    return {
      tooltip: { trigger: "item" },
      geo: {
        map: "VN",
        roam: true, // kéo-thả (pan) + lăn chuột phóng to/thu — georoam sync viewRef
        aspectScale: 0.96,
        layoutCenter: ["48%", "50%"],
        layoutSize: "104%",
        // Tô 3 màu 3 miền ĐẬM theo VĨ ĐỘ (geoJSON chỉ có outline cả nước,
        // không có ranh tỉnh) — màu khớp REGION_COLOR: Bắc cyan tới vĩ ~20
        // (offset 0.22), Trung amber tới vĩ ~11 (0.835), Nam emerald;
        // chuyển màu mềm 2% quanh ranh (reference dashboard user 2026-07-24)
        itemStyle: {
          areaColor: {
            type: "linear",
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(65, 192, 242, 0.50)" },
              { offset: 0.22, color: "rgba(65, 192, 242, 0.50)" },
              { offset: 0.24, color: "rgba(245, 179, 26, 0.45)" },
              { offset: 0.825, color: "rgba(245, 179, 26, 0.45)" },
              { offset: 0.845, color: "rgba(52, 211, 153, 0.50)" },
              { offset: 1, color: "rgba(52, 211, 153, 0.50)" },
            ],
          } as never,
          borderColor: "#FFFFFF",
          borderWidth: 1.5,
          shadowBlur: 18,
          shadowColor: "rgba(11, 79, 217, 0.22)",
        },
        emphasis: { disabled: true },
        select: { disabled: true },
        tooltip: { show: false },
      },
      series: [
        {
          name: "Dự án",
          type: "effectScatter",
          coordinateSystem: "geo",
          // Icon neon Higgsfield (remove_background) + ripple thu/mở quanh icon
          symbol: "image:///media/marker-neon.png",
          rippleEffect: { brushType: "stroke", scale: 4.2, period: 3.2 },
          symbolSize: (val) => size((val as number[])[2]),
          cursor: "pointer",
          itemStyle: {
            color: "rgba(65, 192, 242, 0.9)",
            shadowBlur: 12,
            shadowColor: "rgba(65, 192, 242, 0.55)",
          },
          // Tên dự án dạng pill cạnh marker — click marker/label mở panel chi tiết
          label: {
            show: true,
            position: "right",
            distance: 7,
            formatter: (p) => (p.data as MapPoint).name,
            color: "#0B4FD9",
            fontSize: 11,
            fontWeight: 600,
            backgroundColor: "rgba(255, 255, 255, 0.92)",
            borderColor: "rgba(11, 79, 217, 0.35)",
            borderWidth: 1,
            borderRadius: 999,
            padding: [3, 8],
          },
          labelLayout: { moveOverlap: "shiftY" },
          emphasis: {
            scale: 1.25,
            label: {
              color: "#FFFFFF",
              backgroundColor: "#0B4FD9",
              borderColor: "#0B4FD9",
            },
          },
          tooltip: {
            formatter: (p) => {
              const d = p.data as MapPoint;
              return (
                `<b>${d.name}</b><br/>` +
                `${d.building_type} · miền ${d.region}<br/>` +
                `Đơn giá: <b>${d.value[2].toFixed(2)} tr/m²</b><br/>` +
                `<span style="opacity:.65">Bấm để xem chi tiết</span>`
              );
            },
          },
          data: points,
          zlevel: 2,
        },
        {
          // Đường nối card ↔ miền — màu theo miền, chấm tròn phía neo
          name: "Nối vùng",
          type: "lines",
          coordinateSystem: "geo",
          silent: true,
          lineStyle: { width: 2, opacity: 0.95, curveness: 0.12 },
          symbol: ["circle", "none"],
          symbolSize: 5,
          data: Object.entries(REGION_LINE).map(([region, coords]) => ({
            coords,
            lineStyle: {
              color: REGION_COLOR[region] ?? "#0B4FD9",
              opacity: isDim(region) ? 0.18 : 0.95,
            },
          })),
          zlevel: 2,
        },
        {
          // Card thống kê 3 miền nổi quanh bản đồ (reference dashboard user):
          // TÊN MIỀN + số dự án (màu miền) + đơn giá TB — viền/màu theo miền
          name: "Vùng",
          type: "scatter",
          coordinateSystem: "geo",
          symbolSize: 0.1,
          tooltip: { show: false },
          label: {
            show: true,
            formatter: (p) => {
              const region = p.name as string;
              const n = counts.get(region) ?? 0;
              const avg = regionAvg.get(region);
              return [
                `{t|MIỀN ${region.toUpperCase()}}`,
                `{n|${n} dự án}`,
                `{v|${avg ? `TB ${avg.toFixed(2)} tr/m²` : "chưa có dữ liệu"}}`,
              ].join("\n");
            },
            align: "left",
          },
          data: Object.entries(REGION_TAG_POS).map(([region, pos]) => ({
            name: region,
            value: [...pos, 0],
            label: {
              opacity: isDim(region) ? 0.32 : 1,
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              borderColor: REGION_COLOR[region] ?? "#0B4FD9",
              borderWidth: isDim(region) ? 1 : 1.6,
              borderRadius: 12,
              padding: [8, 12],
              shadowBlur: isDim(region) ? 4 : 14,
              shadowColor: "rgba(14, 21, 38, 0.20)",
              rich: {
                t: {
                  fontSize: 10, fontWeight: 800, color: "#5A6478",
                  lineHeight: 16, letterSpacing: 1,
                },
                n: {
                  fontSize: 16, fontWeight: 800,
                  color: REGION_COLOR[region] ?? "#0B4FD9", lineHeight: 24,
                },
                v: { fontSize: 10, color: "#5A6478", lineHeight: 15 },
              },
            },
          })),
          zlevel: 3,
        },
        {
          // Chủ quyền biển đảo — CỤM ĐẢO thật (nhiều chấm nhỏ = các đảo)
          // Hoàng Sa + Trường Sa, toạ độ đảo thực trên Biển Đông.
          name: "Đảo",
          type: "scatter",
          coordinateSystem: "geo",
          symbol: "circle",
          symbolSize: 3.4,
          silent: true,
          tooltip: { show: false },
          itemStyle: {
            color: "rgba(65, 192, 242, 0.95)",
            borderColor: "#0B4FD9",
            borderWidth: 0.4,
            shadowBlur: 3,
            shadowColor: "rgba(11, 79, 217, 0.4)",
          },
          data: [
            // Hoàng Sa (Paracel)
            [112.34, 16.83], [112.73, 16.66], [111.60, 16.53], [111.20, 15.78],
            [111.70, 16.45], [112.10, 16.25], [112.44, 16.9], [111.95, 16.05],
            // Trường Sa (Spratly)
            [111.92, 8.64], [114.33, 11.43], [114.36, 10.18], [114.32, 9.88],
            [112.92, 8.93], [114.28, 11.05], [112.92, 7.88], [113.8, 9.6],
            [113.35, 8.65], [114.0, 10.7],
          ].map((v) => ({ value: [v[0], v[1], 0] })),
          zlevel: 3,
        },
        {
          // Nhãn quần đảo dạng CARD (QĐ. + tỉnh quản lý) — đặt LỆCH khỏi cụm
          // chấm để không chèn card miền + đọc rõ (theo mẫu user). Không vẽ ô
          // vuông nét đứt nữa (tránh trông như square rỗng).
          name: "Quần đảo",
          type: "scatter",
          coordinateSystem: "geo",
          symbolSize: 0.1,
          silent: true,
          tooltip: { show: false },
          label: {
            show: true,
            formatter: (p) => {
              const sub: Record<string, string> = {
                "Hoàng Sa": "Đà Nẵng · Việt Nam",
                "Trường Sa": "Khánh Hoà · Việt Nam",
              };
              return `{t|QĐ. ${(p.name as string).toUpperCase()}}\n{s|(${sub[p.name as string] ?? "Việt Nam"})}`;
            },
            backgroundColor: "rgba(255, 255, 255, 0.92)",
            borderColor: "rgba(11, 79, 217, 0.4)",
            borderWidth: 1,
            borderRadius: 8,
            padding: [4, 8],
            shadowBlur: 8,
            shadowColor: "rgba(14, 21, 38, 0.15)",
            rich: {
              t: {
                fontSize: 9, fontWeight: 800, color: "#0B4FD9",
                lineHeight: 13, align: "center",
              },
              s: { fontSize: 8, color: "#5A6478", lineHeight: 11, align: "center" },
            },
          },
          data: [
            // Hoàng Sa: dời ĐÔNG-BẮC hẳn ra biển, xa card MIỀN TRUNG (111.2,15)
            { name: "Hoàng Sa", value: [114.2, 17.2, 0] },
            // Trường Sa: nhãn trên cụm chấm, không chèn KĐT Sài Gòn Bình An
            {
              name: "Trường Sa",
              value: [114.0, 11.4, 0],
            },
          ],
          zlevel: 3,
        },
      ],
    };
  }, [regionRows, k3Map.data, filters.region]);

  return (
    <BentoCard
      tag="KPI ① · GEO MAP"
      title="Tổng quan & bản đồ dự án 3 miền"
      insight="Đếm vùng, cơ cấu và vị trí thật từng dự án — cùng nguồn publish, nền media Higgsfield."
      accent="blue"
      id="geo-map"
      backdrop={<GalaxyBackdrop />}
      liquidTitle
    >
      {/* ── Thanh điều khiển hợp nhất (gộp từ OverviewBento): search + chi tiết + Superset ── */}
      <div className="mb-3 flex items-center gap-3 flex-wrap">
        <label className="flex flex-1 min-w-52 items-center gap-2 rounded-xl border border-[var(--border-glass)] bg-white px-3 py-2">
          <Search size={14} className="text-[var(--muted-ink)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)}
                 placeholder="Tìm dự án theo tên hoặc mã…"
                 className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted-ink)]" />
        </label>
        <button type="button" onClick={() => setDetailOpen((v) => !v)}
                className="cursor-pointer flex items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-raised)] px-3.5 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-data)] transition-colors">
          Chi tiết dự án
          <ChevronDown size={14} className={`transition-transform ${showDetail ? "rotate-180" : ""}`} />
        </button>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        <button className={`chip ${!tab ? "chip-active" : ""}`}
                onClick={() => onTypeSelect?.(undefined)}>
          Tất cả ({projects.length})
        </button>
        {BUILDING_TYPES.map((t) => (
          <button key={t} className={`chip ${tab === t ? "chip-active" : ""}`}
                  onClick={() => onTypeSelect?.(tab === t ? undefined : t)}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Chi tiết dự án — NGAY DƯỚI thanh điều khiển (bấm là thấy liền) ── */}
      {showDetail && (
        <div className="mb-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {cardList.map((p) => (
            <div key={p.project_id}
                 className="group rounded-2xl overflow-hidden border border-[var(--border-glass)]
                            bg-white/60 backdrop-blur-md
                            shadow-[0_8px_24px_rgba(11,79,217,0.10)]
                            transition-all duration-300 hover:-translate-y-1.5
                            hover:shadow-[0_18px_40px_rgba(11,79,217,0.20)]
                            hover:border-[var(--accent-data)]">
              <div className="h-28 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh minh hoạ Unsplash */}
                <img src={PROJECT_IMG[p.project_id] ?? FALLBACK_IMG} alt={p.project_name}
                     className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="p-3 flex flex-col gap-1">
                <p className="font-head text-sm font-bold text-[var(--text-primary)] truncate"
                   title={p.project_name}>{p.project_name}</p>
                <p className="flex items-center gap-1.5 text-[10px] text-[var(--muted-ink)]">
                  <span className="h-2 w-2 rounded-full" style={{ background: REGION_COLOR[p.region] }} />
                  Miền {p.region} · {p.building_type}{p.year ? ` · ${p.year}` : ""}
                </p>
                <p className="font-head font-mono-num text-lg font-extrabold text-[var(--primary)]">
                  <CountUp value={p.don_gia_m2} decimals={2} />
                  <span className="text-[10px] text-[var(--muted-ink)] font-normal"> tr/m²</span>
                </p>
                {p.band_label && (
                  <p className="text-[10px] text-[var(--muted-ink)] truncate">Dải {p.band_label} tr/m²</p>
                )}
              </div>
            </div>
          ))}
          {!cardList.length && (
            <p className="col-span-full text-center text-xs text-[var(--muted-ink)] py-6">
              Không có dự án khớp bộ lọc/tìm kiếm.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-12 gap-4 items-stretch">
        {/* ── Cột trái: tiles + pie + media Higgsfield ── */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-3">
          {/* Tile miền 3D tilt-zoom + emblem landmark neon (Higgsfield) */}
          <div className="grid grid-cols-3 gap-3">
            {regionRows.map((r) => {
              const active = filters.region === r.region;
              return (
                <RegionTile3D key={r.region}
                              region={r.region}
                              count={r.so_du_an}
                              color={REGION_COLOR[r.region] ?? "#0B4FD9"}
                              emblem={REGION_EMBLEM[r.region]}
                              active={active}
                              onClick={() => onRegionSelect?.(active ? undefined : r.region)} />
              );
            })}
          </div>

          {/* Phân bổ dải đơn giá — 4 đường line neon + đơn giá TB mỗi dải (KPI③) */}
          <NeonBandLines
            title="Phân bổ dải đơn giá"
            items={BAND_ORDER.map((b) => {
              const list = projects.filter((p) => p.band_label === b);
              return {
                label: `${b} tr/m²`,
                n: list.length,
                avg: list.length
                  ? list.reduce((s, p) => s + p.don_gia_m2, 0) / list.length
                  : null,
                color: BAND_COLOR[b],
              };
            })}
          />

          <PieSpecialLabel data={pieData} height={320} />
        </div>

        {/* ── Cột phải: GEO map tương tác — click dự án mở panel chi tiết ── */}
        <div className="col-span-12 lg:col-span-7 relative">
          {zoomed && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                flyTo(DEFAULT_VIEW.c, DEFAULT_VIEW.z);
              }}
              className="absolute top-3 left-3 z-10 cursor-pointer rounded-xl border border-[var(--border-glass)] bg-white/92 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] shadow-[0_4px_14px_rgba(11,79,217,0.18)] hover:border-[var(--accent-data)] transition-colors"
            >
              ⟲ Toàn quốc
            </button>
          )}
          {mapReady ? (
            <EChart
              option={mapOption}
              height={560}
              renderer="svg"
              onReady={(inst) => {
                instRef.current = inst;
                // User lăn chuột zoom → sync viewRef để lần flyTo sau tween
                // từ đúng vị trí hiện tại + bật/tắt nút reset
                inst.on("georoam", () => {
                  const g = (inst.getOption() as {
                    geo?: Array<{ center?: [number, number]; zoom?: number }>;
                  }).geo?.[0];
                  const z = g?.zoom ?? viewRef.current.z;
                  const c = g?.center ?? viewRef.current.c;
                  viewRef.current = { c, z };
                  // Hiện nút reset khi ĐÃ phóng to HOẶC đã kéo lệch tâm mặc định
                  const drifted =
                    Math.abs(c[0] - DEFAULT_VIEW.c[0]) > 0.5 ||
                    Math.abs(c[1] - DEFAULT_VIEW.c[1]) > 0.5;
                  setZoomed(z > 1.15 || drifted);
                });
              }}
              onClick={(p) => {
                if (p.seriesName !== "Dự án") return;
                const d = p.data as MapPoint;
                setSelected(d);
                // Bay vào dự án: tween center về marker + phóng to
                flyTo([d.value[0], d.value[1]], 5.2);
              }}
            />
          ) : (
            <div
              style={{ height: 560 }}
              className="flex items-center justify-center text-sm text-[var(--text-muted)]"
            >
              Đang tải bản đồ…
            </div>
          )}

          {selectedVisible && (
            <div className="bento glass-blue reveal absolute top-3 right-3 z-10 w-64 p-4">
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  flyTo(DEFAULT_VIEW.c, DEFAULT_VIEW.z); // đóng panel → thu về toàn quốc
                }}
                aria-label="Đóng chi tiết dự án"
                className="absolute top-2.5 right-2.5 cursor-pointer rounded-full p-1 text-[var(--muted-ink)] hover:text-[var(--primary)] hover:bg-[rgba(11,79,217,0.08)] transition-colors"
              >
                <X size={15} />
              </button>
              <p className="text-[10px] tracking-widest uppercase text-[var(--accent-data)] font-mono-num">
                Dự án · {selectedVisible.project_id}
              </p>
              <p className="font-head font-bold text-base leading-snug mt-0.5 pr-5">
                {selectedVisible.name}
              </p>
              <p className="font-head font-mono-num text-2xl text-[var(--primary)] mt-2">
                {selectedVisible.value[2].toFixed(2)}
                <span className="text-xs text-[var(--muted-ink)] font-normal"> tr/m²</span>
              </p>
              <div className="mt-3 flex flex-col gap-1.5 text-xs text-[var(--text-muted)]">
                <p className="flex justify-between gap-2">
                  <span>Loại hình</span>
                  <span className="text-[var(--text-primary)] text-right">{selectedVisible.building_type}</span>
                </p>
                <p className="flex justify-between gap-2">
                  <span>Miền</span>
                  <span className="text-[var(--text-primary)]" style={{ color: REGION_COLOR[selectedVisible.region] }}>
                    {selectedVisible.region}
                  </span>
                </p>
                <p className="flex justify-between gap-2">
                  <span>Năm</span>
                  <span className="text-[var(--text-primary)]">{selectedVisible.year ?? "—"}</span>
                </p>
                <p className="flex justify-between gap-2">
                  <span>Dải đơn giá</span>
                  <span className="text-[var(--text-primary)] text-right">
                    {selectedVisible.band_label ? `${selectedVisible.band_label} tr/m²` : "—"}
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

    </BentoCard>
  );
}
