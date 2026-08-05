"use client";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Gauge, BarChart3, Workflow, LogOut,
  FileSpreadsheet, Flame, Wind, Database, Cloud, Zap, Boxes,
} from "lucide-react";

import { UserProfileSidebar } from "@/components/ui/menu";
import { BorderRotate } from "@/components/ui/animated-gradient-border";
import { type HealthInfo } from "@/components/OverviewBento";

import { API, Kpi1Row, Kpi3Row, KpiFilters } from "@/lib/api";
import { useKpi } from "@/lib/useKpi";
import { usePublishedAt } from "@/lib/usePublished";
import LoginGate from "@/components/LoginGate";
import { clearHubSession, readHubSession, type HubUser } from "@/lib/hubAuth";
import VnProjectMap from "@/components/VnProjectMap";
// MediaShowcase đã gỡ khỏi trang theo yêu cầu 2026-07-23 (media vẫn dùng làm nền hero)
import { AnimatedBackground } from "@/components/ui/animated-blur-blob-background";
import WelcomeHero from "@/components/ui/animated-shader-hero";
import { InteractiveRobotSpline } from "@/components/ui/interactive-3d-robot";
import { type TimelineItem } from "@/components/ui/radial-orbital-timeline";
import { FlyIn, HeroScene } from "@/components/ui/scroll-scenes";
import VaporizeTextCycle, { Tag } from "@/components/ui/vapour-text-effect";
import DataPipeline from "@/components/DataPipeline";
import MobileNav from "@/components/MobileNav";
import Reveal from "@/components/Reveal";
import SupersetEmbed from "@/components/SupersetEmbed";
import BimViewer from "@/components/BimViewer";

type Health = HealthInfo;

// Robot 3D Spline hero trái — nhìn theo con trỏ chuột (scene Whobee, 21st.dev)
const ROBOT_SCENE_URL = "https://prod.spline.design/PyzDhpQ9E5f1E3MT/scene.splinecode";

// Tech orbit hero phải — công nghệ pipeline E2E xoay quanh lõi (đúng thứ tự tầng),
// color = brand color từng công nghệ (node/halo/label nhuộm theo)
const TECH_ORBIT: TimelineItem[] = [
  {
    id: 1, title: "SharePoint BOQ", date: "Nguồn", category: "Source",
    content: "Excel BOQ dự án tập trung trên SharePoint — điểm khởi đầu pipeline.",
    icon: FileSpreadsheet, relatedIds: [2], status: "completed", energy: 100,
    color: "#12B5BC", // SharePoint teal
  },
  {
    id: 2, title: "Spark + Iceberg", date: "Lakehouse", category: "Transform",
    content: "Chuẩn hóa bronze → silver → gold trên Iceberg lakehouse.",
    icon: Flame, relatedIds: [1, 3], status: "completed", energy: 95,
    color: "#E8632B", // Spark orange
  },
  {
    id: 3, title: "Airflow", date: "Điều phối", category: "Orchestration",
    content: "DAG điều phối E2E + gate chất lượng 7/7 trước khi publish.",
    icon: Wind, relatedIds: [2, 4], status: "completed", energy: 90,
    color: "#3FB1F5", // Airflow sky blue
  },
  {
    id: 4, title: "Trino", date: "SQL engine", category: "Query",
    content: "SQL phân tán trên Iceberg — nguồn truy vấn cho tầng publish.",
    icon: Database, relatedIds: [3, 5], status: "completed", energy: 88,
    color: "#E060B8", // Trino magenta
  },
  {
    id: 5, title: "Supabase", date: "Publish", category: "Publish",
    content: "Publish layer đồng bộ từ gold — RLS anon read-only.",
    icon: Cloud, relatedIds: [4, 6], status: "completed", energy: 92,
    color: "#3ECF8E", // Supabase green
  },
  {
    id: 6, title: "FastAPI", date: "API :8000", category: "Serve",
    content: "KPI API cache 60s, poll published_at, gate health 7/7.",
    icon: Zap, relatedIds: [5, 7], status: "completed", energy: 94,
    color: "#0BB4A2", // FastAPI teal
  },
  {
    id: 7, title: "Superset", date: "BI :8088", category: "BI",
    content: "Dashboard embed guest-token + plugin Newtecons BarBreaks.",
    icon: BarChart3, relatedIds: [6, 8], status: "completed", energy: 90,
    color: "#20A7C9", // Superset cyan
  },
  {
    id: 8, title: "Next.js HUB", date: "Web :3000", category: "Frontend",
    content: "HUB bento + ECharts custom — trang bạn đang xem.",
    icon: LayoutDashboard, relatedIds: [7, 9], status: "in-progress", energy: 85,
    color: "#E2E8F0", // Next.js neutral trắng xám
  },
  {
    id: 9, title: "APS BIM 3D", date: "CDE", category: "3D",
    content: "IFC (mã NTC) → SVF2 → viewer 3D liên kết 2 chiều đơn giá qua NTC_Code.",
    icon: Boxes, relatedIds: [8], status: "in-progress", energy: 82,
    color: "#E09C00", // Autodesk amber
  },
];

const NAV_ITEMS = [
  { id: "stats", label: "Tổng quan", Icon: LayoutDashboard },
  { id: "kpi", label: "Bản đồ & dự án", Icon: Gauge },
  { id: "superset", label: "Superset dashboard", Icon: BarChart3 },
  { id: "bim", label: "Mô hình BIM 3D", Icon: Boxes },
  { id: "pipeline", label: "Pipeline dữ liệu", Icon: Workflow },
  { id: "mirror", label: "Mirror Supabase", Icon: Cloud },
] as const;

// Supabase brand green — border neon card "Cập nhật dữ liệu" + section Mirror
const SB_GREEN = "#3ECF8E";

/** "2026-07-24T09:08:21" → "24/07/26 09:08:21" (DD/MM/YY — ngày sync Supabase). */
const fmtNgay = (iso?: string | null) => {
  if (!iso) return "—";
  const [d, t] = iso.split("T");
  const [y, m, day] = (d ?? "").split("-");
  return day && m && y ? `${day}/${m}/${y.slice(2)} ${t ?? ""}`.trim() : iso;
};

type MirrorInfo = {
  source: string;
  published_at: string | null;
  status: string;
  sync_mode: string;
  tables: { table: string; rows: number; desc: string }[];
};

export default function Home() {
  const [health, setHealth] = useState<Health | null>(null);
  const [mirror, setMirror] = useState<MirrorInfo | null>(null);
  const scrollToId = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const [buildingType, setBuildingType] = useState<string | undefined>();
  const [region, setRegion] = useState<string | undefined>();
  const [activeSection, setActiveSection] = useState("stats");
  const [collapsed, setCollapsed] = useState(false);
  const filters: KpiFilters = { building_type: buildingType, region };

  const logout = () => {
    clearHubSession();
    window.location.reload();
  };

  // User đang đăng nhập (bảng hub_users Supabase) — set sau mount để khỏi
  // lệch hydration (SSR không đọc được storage)
  const [hubUser, setHubUser] = useState<HubUser | null>(null);
  useEffect(() => {
    setHubUser(readHubSession()?.user ?? null);
  }, []);

  // Scroll-spy: highlight mục menu theo section đang xem. Tính TRỰC TIẾP theo
  // scroll position (không dùng IntersectionObserver — section Superset
  // auto-height cao vài nghìn px làm IO không bắn event khi cuộn BÊN TRONG
  // section → sidebar kẹt ở mục cũ). Active = section CUỐI CÙNG có mép trên
  // đã vượt qua vạch 35% viewport.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mark = window.innerHeight * 0.35;
        let current: string = NAV_ITEMS[0].id;
        for (const { id } of NAV_ITEMS) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= mark) current = id;
        }
        setActiveSection((prev) => (prev === current ? prev : current));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const k1 = useKpi<Kpi1Row>(1);
  const k3 = useKpi<Kpi3Row>(3);

  // Refetch khi Supabase sync (publishedAt đổi) — card "CẬP NHẬT DỮ LIỆU" +
  // section Mirror luôn hiện timestamp/gate mới, không cần F5
  const publishedAt = usePublishedAt();
  useEffect(() => {
    fetch(`${API}/api/health`).then((r) => r.json()).then(setHealth)
      .catch(() => setHealth(null));
    fetch(`${API}/api/mirror`).then((r) => r.json()).then(setMirror)
      .catch(() => setMirror(null));
  }, [publishedAt]);

  // Stat strip + insights tính từ data thật (5 dự án nhỏ → kpi3 phủ đủ)
  const stats = useMemo(() => {
    const projects = new Map<string, Kpi3Row>();
    for (const r of k3.data?.rows ?? []) projects.set(r.project_id, r);
    const list = [...projects.values()];
    const total = (k1.data?.rows ?? []).reduce((s, r) => s + r.so_du_an, 0);
    const avg = list.length
      ? list.reduce((s, r) => s + r.don_gia_m2, 0) / list.length : null;
    const max = list.length
      ? list.reduce((a, b) => (a.don_gia_m2 > b.don_gia_m2 ? a : b)) : null;
    const min = list.length
      ? list.reduce((a, b) => (a.don_gia_m2 < b.don_gia_m2 ? a : b)) : null;
    const lead = (k1.data?.rows ?? []).reduce(
      (a, b) => (b.so_du_an > (a?.so_du_an ?? -1) ? b : a), null as Kpi1Row | null);
    return { total, avg, max, min, lead };
  }, [k1.data, k3.data]);

  return (
    <LoginGate>
    <main className="hero-gradient min-h-screen relative overflow-x-clip">
      <AnimatedBackground />

      {/* ── Màn chào mừng WebGL shader — kéo xuống: camera fly-through (JS) ── */}
      <section className="relative z-10">
        <HeroScene>
          <WelcomeHero
            trustBadge={{
              text: "Newtecons × MindX — Data Engineer Capstone",
              icons: ["✨"],
              logoSrc: "/brand/logo-ngang-white.png",
            }}
            headline={{ line1: "HUB Tra cứu", line2: "Đơn giá Đấu thầu" }}
            headlineImage={{
              src: "/media/wordmark.png",
              alt: "HUB Tra cứu Đơn giá Đấu thầu",
              // intro/loop video Higgsfield ĐÃ BỎ (2026-07-23): nền đen video không
              // hòa trộn được trong wrapper tilt (stacking context chặn mix-blend);
              // Phase A JS lắp ghép từng chữ bằng code — alpha thật, đẹp hơn.
              flareSrc: "/media/flare.png",
              // NEWTECONS 3D (Higgsfield gpt_image_2) lắp ghép TRƯỚC → xong
              // mới tới wordmark HUB (sequencing 2026-07-24)
              preSrc: "/media/newtecons-wordmark.png",
            }}
            subtitle="Từ dữ liệu đến quyết định — suất đầu tư /m² theo loại hình và vùng, đồng bộ trực tiếp từ tầng publish Supabase."
            buttons={{
              primary: { text: "Khám phá tổng quan", onClick: () => scrollToId("kpi") },
              secondary: { text: "Dashboard Superset", onClick: () => scrollToId("superset") },
            }}
            techOrbit={TECH_ORBIT}
            leftSlot={
              // Mask radial: mép khung canvas tan dần vào nebula (robot giữa vẫn rõ) —
              // phòng khi nền scene không trong suốt được thì cạnh chữ nhật cũng biến mất
              <div
                className="h-full w-full"
                style={{
                  WebkitMaskImage:
                    "radial-gradient(ellipse 62% 58% at 50% 46%, #000 52%, transparent 87%)",
                  maskImage:
                    "radial-gradient(ellipse 62% 58% at 50% 46%, #000 52%, transparent 87%)",
                }}
              >
                <InteractiveRobotSpline scene={ROBOT_SCENE_URL} className="h-full w-full" />
              </div>
            }
          />
        </HeroScene>
      </section>

      <div className="relative z-10 flex gap-4 px-4 lg:px-6 py-4 pb-24 lg:pb-4">
        {/* ── Sidebar (desktop): ui/menu UserProfileSidebar — thu gọn/mở rộng,
               click hoặc scroll đều sync mục đang xem (scroll-spy) ── */}
        <aside className={`hidden lg:block shrink-0 sticky top-4 h-fit transition-[width] duration-300 ${collapsed ? "w-[4.25rem]" : "w-64"}`}>
          <UserProfileSidebar
            className="bento glass-white"
            user={{
              name: hubUser?.display_name ?? "Newtecons HUB",
              email: hubUser
                ? `${hubUser.username} · ${hubUser.role === "admin" ? "Admin" : "Chuyên viên"}`
                : "claude.v1@newtecons.vn",
              avatarUrl: "/brand/logo.png",
            }}
            navItems={NAV_ITEMS.map(({ id, label, Icon }) => ({
              href: `#${id}`,
              label,
              icon: <Icon className="h-full w-full" aria-hidden="true" />,
            }))}
            activeHref={`#${activeSection}`}
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onNavigate={(href) => {
              // bấm cái nào tô cái đó NGAY (scroll-spy chỉ cập nhật khi cuộn tay)
              const id = href.slice(1);
              setActiveSection(id);
              scrollToId(id);
            }}
            logoutItem={{
              label: "Đăng xuất",
              icon: <LogOut className="h-full w-full" aria-hidden="true" />,
              onClick: logout,
            }}
          >
            {/* Card sync Supabase — border neon xanh lá nổi (Supabase green) */}
            <div
              className="mt-4 rounded-xl bg-[var(--bg-raised)] border-2 p-3"
              style={{
                borderColor: "rgba(62, 207, 142, 0.65)",
                boxShadow:
                  "0 0 14px rgba(62, 207, 142, 0.35), " +
                  "0 4px 18px rgba(0, 0, 0, 0.18), " +
                  "inset 0 0 10px rgba(62, 207, 142, 0.08)",
              }}
            >
              <p className="text-xs tracking-wide text-[var(--muted-ink)]">
                CẬP NHẬT DỮ LIỆU
              </p>
              <p className="font-mono-num text-sm font-bold" style={{ color: SB_GREEN }}>
                {fmtNgay(health?.published_at)}
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                sync từ Supabase publish layer
              </p>
              <p className={`text-xs mt-1 ${health?.status === "ok" ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>
                ● {health ? `${health.status.toUpperCase()} · gate ${health.gate_summary}` : "backend offline"}
              </p>
            </div>
          </UserProfileSidebar>
        </aside>

        {/* ── Nội dung chính ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* ── Khối đầu (header + stat strip) — bay vào sau hero (FlyIn) ── */}
          <FlyIn>
          <div className="flex flex-col gap-4">
          {/* ── Border header HUB = BorderRotate GOLD (animated-gradient-border):
                viền conic 2 cung gold đối xứng xoay liên tục, glow amber ngoài ── */}
          <BorderRotate
            animationSpeed={6}
            borderWidth={2}
            borderRadius={16}
            gradientColors={{ primary: "#8a6a1c", secondary: "#e0b23c", accent: "#ffe9a8" }}
            backgroundColor="#ffffff"
            style={{ boxShadow: "0 0 24px rgba(224,156,0,0.3), 0 2px 16px rgba(14,21,38,0.06)" }}
          >
          <header id="stats" className="relative overflow-hidden rounded-[14px] px-5 py-4">
            {/* Texture Higgsfield light-bg mờ sau header */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/light-bg.png" alt="" aria-hidden
                 className="absolute inset-0 h-full w-full object-cover opacity-50 pointer-events-none" />
            {/* Vành liquid-glass + sheen cạnh trên (giữ chất kính công nghệ) */}
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[14px] border border-white/60 shadow-[inset_2px_2px_1px_-2px_rgba(14,21,38,0.55),inset_-2px_-2px_1px_-2px_rgba(14,21,38,0.45),inset_0_0_8px_6px_rgba(14,21,38,0.05)]" />
            <div aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent" />
            <div className="relative flex items-center gap-4 flex-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.png" alt="Newtecons" className="h-7 w-auto lg:hidden" />
              <div className="flex-1 min-w-52">
                {/* Tiêu đề particle vaporize xoay vòng (vapour-text-effect) */}
                <div className="h-10">
                  <VaporizeTextCycle
                    texts={["HUB TRA CỨU ĐƠN GIÁ ĐẤU THẦU", "TỪ DỮ LIỆU ĐẾN QUYẾT ĐỊNH", "NEWTECONS × MINDX"]}
                    font={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif", fontSize: "24px", fontWeight: 700 }}
                    color="rgb(11, 79, 217)"
                    spread={4}
                    density={6}
                    animation={{ vaporizeDuration: 1.8, fadeInDuration: 0.9, waitDuration: 2.2 }}
                    direction="left-to-right"
                    alignment="left"
                    tag={Tag.H1}
                  />
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Từ dữ liệu đến quyết định — suất đầu tư /m² theo loại hình · vùng
                </p>
              </div>
            </div>
          </header>
          </BorderRotate>

          {/* ── Overview bento 3 cột + lưới card dự án (bố cục theo reference) ── */}
          </div>
          </FlyIn>

          {/* ── "Page" tổng quan + bản đồ — bay & zoom vào vị trí khi cuộn tới ── */}
          <FlyIn>
          <div className="relative rounded-2xl overflow-clip">
            {/* Nền ambient Seedance 2.0 (MEDIA-1) chạy mờ sau lưới KPI */}
            <video autoPlay muted loop playsInline
              className="absolute inset-0 h-full w-full object-cover opacity-[0.06] pointer-events-none"
              src="/media/ambient-loop.mp4" />
          <div id="kpi" className="relative grid grid-cols-12 gap-4">
            {/* KPI① gộp vào card GEO MAP (tiles + pie + media Higgsfield + bản đồ) */}
            <Reveal className="col-span-12">
              <VnProjectMap filters={filters} onRegionSelect={setRegion}
                            onTypeSelect={setBuildingType} />
            </Reveal>
          </div>
          </div>
          </FlyIn>

          {/* ── "Page" Superset dashboard — bay & zoom vào sau tổng quan ── */}
          <FlyIn>
            <Reveal><SupersetEmbed /></Reveal>
          </FlyIn>

          {/* ── Mô hình BIM 3D (APS Viewer) — click cấu kiện ra mã NTC ── */}
          <FlyIn>
            <Reveal><BimViewer /></Reveal>
          </FlyIn>

          {/* ── Insights at a glance ── */}
          <FlyIn>
          <Reveal>
            <div className="bento glass-white p-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <p className="font-head font-semibold text-[var(--text-primary)]">INSIGHTS</p>
              <p className="text-[var(--text-muted)]">
                <span className="text-[var(--accent-emerald)]">▲</span>{" "}
                {stats.lead ? `${stats.lead.region} chiếm ${stats.lead.so_du_an}/${stats.total} dự án` : "—"}
              </p>
              <p className="text-[var(--text-muted)]">
                <span className="text-[var(--accent-amber)]">◆</span>{" "}
                {stats.max ? `Đắt nhất: ${stats.max.project_id} — ${stats.max.don_gia_m2.toFixed(2)} tr/m²` : "—"}
              </p>
              <p className="text-[var(--text-muted)]">
                <span className="text-[var(--accent-data)]">◆</span>{" "}
                {stats.min ? `Rẻ nhất: ${stats.min.project_id} — ${stats.min.don_gia_m2.toFixed(2)} tr/m²` : "—"}
              </p>
            </div>
          </Reveal>
          </FlyIn>

          {/* ── Pipeline dữ liệu E2E theo tầng ── */}
          <FlyIn>
          <div id="pipeline" className="grid grid-cols-12 gap-4">
            <Reveal className="col-span-12" delay={0.08}>
              <section className="bento p-5 h-full flex flex-col justify-center gap-2">
                <p className="font-mono-num text-xs tracking-widest uppercase text-[var(--text-muted)]">
                  PIPELINE DỮ LIỆU — E2E THEO TẦNG
                </p>
                <DataPipeline />
                <p className="text-sm text-[var(--text-muted)]">
                  SharePoint BOQ Excel → Spark + Iceberg (bronze → silver → gold) →
                  publish lh-postgres :5433 → sync Supabase (RLS anon read-only) →
                  FastAPI :8000 (cache 60s, poll published_at) → HUB.
                  Airflow điều phối DAG · Trino SQL trên Iceberg ·
                  Superset 6.1 embed từ mirror tầng publish · Grafana monitoring.
                  {" "}Nhánh BIM 3D: IFC (mã NTC) → APS Model Derivative dịch SVF2 →
                  viewer stream vào HUB — liên kết 2 chiều với đơn giá Superset
                  qua NTC_Code (BoMon-Khoi-ViTri-CauKien-VatLieu).
                </p>
                <p className="font-mono-num text-xs text-[var(--muted-ink)]">
                  p_agg_project · p_agg_proj_wg · v_kpi1..4 · v_kpi_gate ·
                  bucket ntc-hub-bim-models (SVF2)
                </p>
              </section>
            </Reveal>
          </div>
          </FlyIn>

          {/* ── Mirror dữ liệu từ Supabase — tầng publish (dưới Pipeline) ── */}
          <FlyIn>
          <div id="mirror" className="grid grid-cols-12 gap-4">
            <Reveal className="col-span-12" delay={0.1}>
              <section
                className="bento p-5 flex flex-col gap-3 border-2"
                style={{
                  borderColor: "rgba(62, 207, 142, 0.55)",
                  boxShadow:
                    "0 0 18px rgba(62, 207, 142, 0.22), " +
                    "inset 0 0 14px rgba(62, 207, 142, 0.05)",
                }}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <p className="font-mono-num text-xs tracking-widest uppercase text-[var(--text-muted)]">
                    <Cloud className="inline h-4 w-4 mr-1.5 -mt-0.5" style={{ color: SB_GREEN }} aria-hidden="true" />
                    MIRROR DỮ LIỆU TỪ SUPABASE — TẦNG PUBLISH
                  </p>
                  <p className="font-mono-num text-xs font-bold" style={{ color: SB_GREEN }}>
                    Cập nhật dữ liệu ngày {fmtNgay(mirror?.published_at ?? health?.published_at)}
                  </p>
                </div>

                {mirror ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {mirror.tables.map((t) => (
                      <div
                        key={t.table}
                        className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3 flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                            {t.table}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.desc}</p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold"
                          style={{ background: "rgba(62, 207, 142, 0.14)", color: SB_GREEN }}
                        >
                          {t.rows} dòng
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">
                    Đang tải trạng thái mirror… (backend :8000)
                  </p>
                )}

                <p className="text-xs text-[var(--text-muted)]">
                  {mirror?.source ?? "Supabase publish layer — REST, RLS anon read-only"} ·{" "}
                  {mirror?.sync_mode ?? "Spark JDBC overwrite + verify từng ô (sync_supabase.py)"} ·
                  trạng thái{" "}
                  <span className={mirror?.status === "ok" ? "text-[var(--success)] font-bold" : "text-[var(--warning)] font-bold"}>
                    ● {(mirror?.status ?? "…").toUpperCase()}
                  </span>
                </p>
              </section>
            </Reveal>
          </div>
          </FlyIn>

          <footer className="pb-4 text-center text-xs text-[var(--muted-ink)]">
            Newtecons × MindX — Đồ án Data Engineer · Đấu thầu · 2026
          </footer>
        </div>
      </div>

      {/* Điều hướng MOBILE — bottom tabs (sidebar desktop ẩn dưới lg) */}
      <MobileNav
        items={NAV_ITEMS}
        activeId={activeSection}
        onNavigate={(id) => {
          setActiveSection(id);
          scrollToId(id);
        }}
      />
    </main>
    </LoginGate>
  );
}
