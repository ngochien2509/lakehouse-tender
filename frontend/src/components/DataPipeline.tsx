"use client";

import { forwardRef, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { AnimatedBeam } from "@/components/ui/animated-beam";
import { ShineBorder } from "@/components/ui/shine-border";

/* Sơ đồ E2E dataflow theo tầng — bám docs/TECHNICAL.md §1 + orchestration/monitoring.
   INTERACTIVE: bấm 1 node → BFS xuôi (downstream) + ngược (upstream) trên EDGES
   để soi trọn luồng dữ liệu đi qua node đó; node/beam ngoài luồng mờ đi.
   Bấm nền (hoặc bấm lại node) → hiện tất cả. */

type NodeId =
  | "sharepoint" | "ifc" | "airflow" | "spark" | "trino"
  | "lhpg" | "supabase" | "fastapi" | "superset" | "grafana" | "aps" | "hub";

interface Edge {
  from: NodeId;
  to: NodeId;
  curvature?: number;
  startYOffset?: number;
  endYOffset?: number;
  delay?: number;
  gradientStartColor: string;
  gradientStopColor: string;
}

/* Gradient beam theo tokens v3 */
const BLUE = { gradientStartColor: "#0b4fd9", gradientStopColor: "#0e9fd8" };
const EMERALD = { gradientStartColor: "#0eaa6e", gradientStopColor: "#0e9fd8" };
const AMBER = { gradientStartColor: "#e09c00", gradientStopColor: "#0e9fd8" };
const TEAL = { gradientStartColor: "#017cee", gradientStopColor: "#0eaa6e" };

/* Đồ thị luồng dữ liệu — mỗi cạnh là 1 bước truyền thật */
const EDGES: Edge[] = [
  // Luồng chính: SharePoint → Spark → lh-postgres → Supabase → FastAPI → HUB
  { from: "sharepoint", to: "spark", curvature: -30, endYOffset: -4, ...BLUE },
  { from: "spark", to: "lhpg", delay: 0.5, ...BLUE },
  { from: "lhpg", to: "supabase", delay: 1, ...EMERALD },
  { from: "supabase", to: "fastapi", curvature: -25, delay: 1.5, ...BLUE },
  { from: "fastapi", to: "hub", curvature: -30, endYOffset: -4, delay: 2, ...BLUE },
  // Điều phối: Airflow trigger DAG bronze/silver/gold trên Spark
  { from: "airflow", to: "spark", curvature: -30, delay: 0.3, ...TEAL },
  // Nhánh phân tích: Iceberg → Trino → Superset · mirror Supabase → Superset → HUB embed
  { from: "spark", to: "trino", curvature: -35, delay: 0.8, ...EMERALD },
  { from: "trino", to: "superset", curvature: 40, delay: 1.3,
    gradientStartColor: "#dd00a1", gradientStopColor: "#e09c00" },
  { from: "supabase", to: "superset", delay: 1.8, ...AMBER },
  { from: "superset", to: "hub", curvature: 25, endYOffset: 4, delay: 2.3, ...AMBER },
  // Monitoring: Trino → Grafana (SQL datasource · health/metrics)
  { from: "trino", to: "grafana", curvature: 70, delay: 2.6,
    gradientStartColor: "#dd00a1", gradientStopColor: "#f46800" },
  // Nhánh BIM 3D: IFC (mã NTC) → APS dịch SVF2 → viewer stream vào HUB;
  // FastAPI cấp token viewables:read cho viewer
  { from: "ifc", to: "aps", curvature: 55, delay: 0.6,
    gradientStartColor: "#e09c00", gradientStopColor: "#0b4fd9" },
  { from: "fastapi", to: "aps", curvature: 30, delay: 1.9, ...AMBER },
  { from: "aps", to: "hub", curvature: 60, endYOffset: 6, delay: 2.5,
    gradientStartColor: "#e09c00", gradientStopColor: "#0e9fd8" },
  // Giao thức Superset ↔ APS viewer: click chart/dataMask + "Xem 3D"
  // (postMessage ntc-bim-view3d) → soi cấu kiện theo NTC_Code
  { from: "superset", to: "aps", curvature: -45, delay: 2.7,
    gradientStartColor: "#20a7c9", gradientStopColor: "#e09c00" },
  // BIM ↔ dữ liệu: element (NTC_Code) → tra đơn giá trong Supabase publish
  // (panel "Đơn giá tính toán" qua /api/kpi/4). Bấm IFC/APS sáng cả Supabase.
  { from: "aps", to: "supabase", curvature: 55, delay: 3.0,
    gradientStartColor: "#e09c00", gradientStopColor: "#3ecf8e" },
];

/* BFS xuôi + ngược từ 1 node → tập node thuộc luồng đi qua nó */
function reachSet(start: NodeId): Set<NodeId> {
  const walk = (dir: "down" | "up") => {
    const seen = new Set<NodeId>([start]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const e of EDGES) {
        const [a, b] = dir === "down" ? [e.from, e.to] : [e.to, e.from];
        if (seen.has(a) && !seen.has(b)) { seen.add(b); grew = true; }
      }
    }
    return seen;
  };
  return new Set<NodeId>([...walk("down"), ...walk("up")]);
}

const Node = forwardRef<
  HTMLDivElement,
  {
    className?: string; children?: React.ReactNode; label: string; sub?: string;
    dimmed?: boolean; selected?: boolean; onClick?: () => void;
  }
>(({ className, children, label, sub, dimmed, selected, onClick }, ref) => {
  return (
    <div
      className={cn(
        "z-10 flex cursor-pointer flex-col items-center gap-1.5",
        "transition-all duration-500",
        dimmed && "opacity-25 saturate-0",
      )}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      title="Bấm để soi luồng dữ liệu qua node này"
    >
      <div
        ref={ref}
        className={cn(
          "flex size-12 items-center justify-center rounded-full border",
          "border-[var(--border-glass)] bg-white p-2.5",
          "shadow-[0_4px_18px_rgba(14,21,38,0.12)]",
          selected && "ring-2 ring-[var(--primary)] ring-offset-2",
          className,
        )}
      >
        {children}
      </div>
      <div className="text-center leading-tight">
        <p className="font-mono-num text-[10px] tracking-wider text-[var(--text-primary)]">
          {label}
        </p>
        {sub && (
          <p className="font-mono-num text-[9px] text-[var(--muted-ink)]">{sub}</p>
        )}
      </div>
    </div>
  );
});
Node.displayName = "Node";

/* Khung 1 tầng: viền neon glass-* + ShineBorder (vệt sáng chạy quanh viền)
   + tiêu đề trong khung */
function Tier({
  title, glow, shine, children,
}: { title: string; glow: string; shine: string[]; children: React.ReactNode }) {
  return (
    <ShineBorder
      borderRadius={16}
      borderWidth={2}
      duration={8}
      color={shine}
      className={cn("flex flex-col rounded-2xl border bg-white/55 px-2 pb-4 pt-3", glow)}
    >
      <p className="mb-4 w-full text-center font-mono-num text-[10px] tracking-[0.2em] text-[var(--muted-ink)]">
        {title}
      </p>
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-8">
        {children}
      </div>
    </ShineBorder>
  );
}

const stroke = {
  fill: "none", strokeWidth: 2,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
};

const Icons = {
  cloud: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </svg>
  ),
  wind: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </svg>
  ),
  flame: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  ),
  search: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  database: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14a9 3 0 0 0 18 0V5" />
      <path d="M3 12a9 3 0 0 0 18 0" />
    </svg>
  ),
  zap: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  chart: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  ),
  gauge: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <path d="m12 14 4-4" />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </svg>
  ),
  box: (color: string) => (
    <svg viewBox="0 0 24 24" width="100%" height="100%" {...stroke} stroke={color}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
};

export default function DataPipeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  /* eslint-disable react-hooks/rules-of-hooks -- số lượng ref cố định, thứ tự không đổi */
  const refs: Record<NodeId, React.RefObject<HTMLDivElement | null>> = {
    sharepoint: useRef(null), ifc: useRef(null), airflow: useRef(null),
    spark: useRef(null), trino: useRef(null), lhpg: useRef(null),
    supabase: useRef(null), fastapi: useRef(null), superset: useRef(null),
    grafana: useRef(null), aps: useRef(null), hub: useRef(null),
  };
  /* eslint-enable react-hooks/rules-of-hooks */

  const [active, setActive] = useState<NodeId | null>(null);
  const reach = useMemo(() => (active ? reachSet(active) : null), [active]);

  /* Thứ tự step của từng cạnh trong luồng đang soi: depth dài-nhất từ gốc luồng
     (relaxation trên DAG nhỏ) → beam step k chạy sau step k-1 đúng 1 nhịp DUR */
  const flow = useMemo(() => {
    if (!reach) return null;
    const edges = EDGES.filter((e) => reach.has(e.from) && reach.has(e.to));
    const depth = new Map<NodeId, number>();
    for (const n of reach) depth.set(n, 0);
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of edges) {
        const d = (depth.get(e.from) ?? 0) + 1;
        if ((depth.get(e.to) ?? 0) < d) { depth.set(e.to, d); changed = true; }
      }
    }
    const edgeStep = new Map(
      edges.map((e) => [`${e.from}-${e.to}`, depth.get(e.from) ?? 0]),
    );
    const maxStep = Math.max(0, ...edgeStep.values());
    return { edgeStep, maxStep };
  }, [reach]);

  const STEP_DUR = 1.2; // giây / 1 step relay

  const nodeDim = (id: NodeId) => (reach ? !reach.has(id) : false);
  const edgeDim = (e: Edge) =>
    reach ? !(reach.has(e.from) && reach.has(e.to)) : false;
  const toggle = (id: NodeId) => setActive((cur) => (cur === id ? null : id));

  const nodeProps = (id: NodeId) => ({
    ref: refs[id],
    dimmed: nodeDim(id),
    selected: active === id,
    onClick: () => toggle(id),
  });

  return (
    <div className="w-full overflow-x-auto">
      <div ref={containerRef} className="relative min-w-[820px] py-1"
           onClick={() => setActive(null)}>
        <div className="grid grid-cols-5 items-stretch gap-3">
          <Tier title="NGUỒN" glow="glass-blue" shine={["#0b4fd9", "#ffffff", "#0e9fd8"]}>
            <Node {...nodeProps("sharepoint")} label="SHAREPOINT" sub="BOQ Excel · Graph API">
              {Icons.cloud("#0078d4")}
            </Node>
            <Node {...nodeProps("ifc")} label="IFC MODEL" sub="Revit export · mã NTC">
              {Icons.box("#e09c00")}
            </Node>
          </Tier>

          <Tier title="LAKEHOUSE" glow="glass-amber" shine={["#e09c00", "#ffffff", "#e25a1c"]}>
            <Node {...nodeProps("airflow")} label="AIRFLOW" sub="orchestration · DAGs">
              {Icons.wind("#017cee")}
            </Node>
            <Node {...nodeProps("spark")} label="SPARK · ICEBERG" sub="bronze → silver → gold">
              {Icons.flame("#e25a1c")}
            </Node>
            <Node {...nodeProps("trino")} label="TRINO" sub="SQL analytics">
              {Icons.search("#dd00a1")}
            </Node>
          </Tier>

          <Tier title="PUBLISH" glow="glass-emerald" shine={["#0eaa6e", "#ffffff", "#34d399"]}>
            <Node {...nodeProps("lhpg")} label="LH-POSTGRES" sub=":5433 · publish_public">
              {Icons.database("#0b4fd9")}
            </Node>
            <Node {...nodeProps("supabase")} label="SUPABASE" sub="sync + RLS anon RO">
              {Icons.database("#0eaa6e")}
            </Node>
          </Tier>

          <Tier title="SERVING · BI" glow="glass-cyan" shine={["#0e9fd8", "#ffffff", "#0b4fd9"]}>
            <Node {...nodeProps("fastapi")} label="FASTAPI" sub=":8000 · cache 60s">
              {Icons.zap("#0b4fd9")}
            </Node>
            <Node {...nodeProps("superset")} label="SUPERSET 6.1" sub=":8088 · embed SDK">
              {Icons.chart("#e09c00")}
            </Node>
            <Node {...nodeProps("grafana")} label="GRAFANA" sub="monitoring · metrics">
              {Icons.gauge("#f46800")}
            </Node>
            <Node {...nodeProps("aps")} label="APS CLOUD" sub="IFC → SVF2 · BIM viewer">
              {Icons.box("#0b4fd9")}
            </Node>
          </Tier>

          <Tier title="FRONTEND" glow="glass-blue" shine={["#0b4fd9", "#ffffff", "#0e9fd8"]}>
            <Node {...nodeProps("hub")} label="HUB" sub=":3000 · Next.js 16" className="size-24 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.png" alt="HUB" className="max-h-full w-auto" />
            </Node>
          </Tier>
        </div>

        {EDGES.map((e) => {
          const key = `${e.from}-${e.to}`;
          const hl = flow != null && !edgeDim(e);
          const step = flow?.edgeStep.get(key) ?? 0;
          return (
            <AnimatedBeam
              /* key đổi theo node đang chọn → remount để restart animation
                 với nhịp relay mới ngay khi click */
              key={`${key}-${active ?? "all"}`}
              containerRef={containerRef}
              fromRef={refs[e.from]}
              toRef={refs[e.to]}
              curvature={e.curvature}
              startYOffset={e.startYOffset}
              endYOffset={e.endYOffset}
              /* Luồng được soi: nền chuyển xanh neon lá + pulse relay theo step */
              pathColor={hl ? "#0eaa6e" : "gray"}
              pathOpacity={hl ? 0.7 : 0.2}
              pathWidth={hl ? 2.5 : 2}
              gradientStartColor={hl ? "#0eaa6e" : e.gradientStartColor}
              gradientStopColor={hl ? "#34d399" : e.gradientStopColor}
              delay={hl ? step * STEP_DUR : e.delay}
              duration={hl ? STEP_DUR : undefined}
              repeatDelay={hl && flow ? flow.maxStep * STEP_DUR : 0}
              className={cn(
                "transition-opacity duration-500",
                edgeDim(e) && "opacity-[0.06]",
                /* Luồng đang soi: line glow neon lá liên tục như ống neon có điện */
                hl && "drop-shadow-[0_0_6px_rgba(14,170,110,0.75)]",
              )}
            />
          );
        })}
      </div>

      <p className="mt-2 text-center font-mono-num text-[10px] text-[var(--muted-ink)]">
        💡 Bấm vào một node để soi trọn luồng dữ liệu đi qua nó (upstream + downstream) —
        bấm nền hoặc bấm lại node để hiện tất cả
      </p>
    </div>
  );
}
