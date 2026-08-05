"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronUp, ExternalLink, Maximize2, Minimize2 } from "lucide-react";
import { embedDashboard } from "@superset-ui/embedded-sdk";

import { API } from "@/lib/api";
import { emitBimFilter } from "@/lib/bimBus";
import { readHubSession } from "@/lib/hubAuth";
import { SUPERSET_LABELS, wgToNtc } from "@/lib/ntcMap";
import { usePublishedAt } from "@/lib/usePublished";
import BentoCard from "./BentoCard";

const DASHBOARD_ID = process.env.NEXT_PUBLIC_SUPERSET_DASHBOARD_ID ?? "1";

type ViewMode = "normal" | "expanded" | "collapsed";

/** Superset bám hostname trình duyệt — máy LAN mở qua IP thì localhost sai. */
function supersetDomain() {
  const h =
    typeof window === "undefined" ? "localhost" : window.location.hostname;
  return process.env.NEXT_PUBLIC_SUPERSET_URL ?? `http://${h}:8088`;
}

interface GuestTokenResponse {
  token: string;
  superset_url: string;
  dashboard_uuid: string;
  allowed_charts: number[];
}

/** ĐỊNH DẠNG 2 — dashboard MOBILE 1 cột (Superset không có adaptive layout,
 *  GitHub #20734): màn hẹp nhúng dashboard id=2 thay vì bóp bản desktop. */
const MOBILE_UUID =
  process.env.NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID_MOBILE ?? "";

/** Xin guest token per-user: backend đọc role/chart_ids MỚI NHẤT từ Supabase
 *  mỗi lần gọi (SDK tự refresh ~5 phút) → đổi quyền trên Supabase ăn ngay. */
async function fetchGuestData(uuid?: string): Promise<GuestTokenResponse> {
  const s = readHubSession();
  const qs = uuid ? `?dashboard_uuid=${encodeURIComponent(uuid)}` : "";
  const r = await fetch(`${API}/api/superset/guest-token${qs}`, {
    headers: s ? { Authorization: `Bearer ${s.token}` } : {},
    cache: "no-store",
  });
  if (r.status === 401) throw new Error("Phiên hết hạn — đăng xuất rồi đăng nhập lại");
  if (!r.ok) throw new Error(`Không lấy được guest token (${r.status})`);
  return r.json();
}

/** Bề ngang "desktop" cố định cho dashboard bên trong iframe — lưới Superset
 *  KHÔNG responsive, dưới cỡ này chart bị bóp vỡ (bug mobile 2026-07-24). */
const EMBED_DESKTOP_W = 1280;

/** Lệch ≤ ngần này px thì coi như KHÔNG đổi — chặn nhiễu ±vài px (scrollbar,
 *  subpixel, chart vẽ lại) kích hoạt một vòng đo-rồi-đổi-khung mới. */
const HEIGHT_DEAD_ZONE = 24;
/** Số nhịp đo liên tiếp không đổi thì coi dashboard đã load xong → dừng đo.
 *  3 nhịp × 3s = ~9s đứng yên. */
const STABLE_TICKS = 3;

/** Mount dashboard embedded-sdk vào 1 div — guest token per-user, chart không
 *  được cấp quyền bị RLS 1=0 + security manager chặn (hiện trống, GIỮ vị trí).
 *  MOBILE: iframe luôn render ở EMBED_DESKTOP_W rồi transform scale vừa
 *  container (giữ nguyên bố cục chart); xoay ngang → ResizeObserver tính lại
 *  scale → hình to lên, không vỡ. */
function EmbedFrame({
  className,
  autoHeight = true,
}: {
  className: string;
  /** true: kéo container cao đúng bằng nội dung dashboard (getScrollSize)
   *  → KHÔNG còn scroll nội bộ iframe, cả trang cuộn thống nhất, sidebar
   *  sticky bám theo. false: giữ chiều cao cố định (overlay fullscreen). */
  autoHeight?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [dashH, setDashH] = useState<number | null>(null);
  const [err, setErr] = useState("");
  // Chọn định dạng LÚC MOUNT: màn hẹp + có uuid mobile → dashboard 1 cột
  // (không scale); ngược lại bản desktop (scale-to-fit khi bị bóp ngang).
  const variantRef = useRef<"desktop" | "mobile">("desktop");

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const update = () => {
      if (variantRef.current === "mobile") {
        setScale(1);
        return;
      }
      const w = el.clientWidth;
      setScale(w > 0 && w < EMBED_DESKTOP_W
        ? Math.max(0.28, w / EMBED_DESKTOP_W)
        : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let disposed = false;
    let handle: { unmount: () => void } | undefined;
    let sizeTimer: ReturnType<typeof setInterval> | undefined;
    (async () => {
      try {
        const mobile = !!MOBILE_UUID && window.innerWidth < 1024;
        variantRef.current = mobile ? "mobile" : "desktop";
        if (mobile) setScale(1);
        const first = await fetchGuestData(mobile ? MOBILE_UUID : undefined);
        if (disposed || !ref.current) return;
        handle = await embedDashboard({
          id: first.dashboard_uuid,
          supersetDomain: supersetDomain(),
          mountPoint: ref.current,
          // refresh (~5 phút) phải xin token cùng dashboard đang nhúng
          fetchGuestToken: async () =>
            (await fetchGuestData(mobile ? MOBILE_UUID : undefined)).token,
          // emitDataMasks: Superset 6.1 phát cross-filter/native-filter ra
          // host (PR #31331) — nghe qua observeDataMask bên dưới
          dashboardUiConfig: { hideTitle: true, ...({ emitDataMasks: true } as object) },
        });
        // Click chart trong dashboard (vd "Kết cấu · Móng") → map đầu mục →
        // mã NTC → BimViewer isolate cấu kiện (bus bimBus). Debounce vì
        // dataMask bắn dày khi user thao tác filter.
        const evented = handle as unknown as {
          observeDataMask?: (cb: (dm: Record<string, unknown>) => void) => void;
        };
        let maskTimer: ReturnType<typeof setTimeout> | undefined;
        evented.observeDataMask?.((dm) => {
          clearTimeout(maskTimer);
          maskTimer = setTimeout(() => {
            const payload = JSON.stringify(dm);
            const hit = SUPERSET_LABELS.find((x) => payload.includes(x.needle));
            if (!hit) return;
            const f = wgToNtc(hit.l1, hit.l2);
            if (f) emitBimFilter(f);
          }, 300);
        });
        // SDK tạo iframe kích thước mặc định — ép phủ kín container
        const iframe = ref.current.querySelector("iframe");
        if (iframe) {
          iframe.style.width = "100%";
          iframe.style.height = "100%";
          iframe.style.border = "0";
        }
        // Đo chiều cao THẬT của dashboard (getScrollSize qua Switchboard) —
        // poll vì chart load dần làm nội dung cao lên theo thời gian.
        //
        // ⚠️ VÒNG LẶP TỰ PHÌNH (bug 2026-08-05): bản cũ đặt khung = đo + 24 mà
        // iframe lại cao 100% khung, nên lần đo kế tiếp trả về đúng (đo + 24)
        // → khung cộng thêm 24px mỗi nhịp, vô hạn, đẩy mọi khối bên dưới
        // (card BIM) tụt xuống dù user không chạm chuột. Ba chốt chặn:
        //   1. Khung = ĐÚNG số đo, không cộng thêm → điểm bất động, hết cộng dồn
        //   2. Vùng chết: lệch ≤ 24px thì bỏ qua, nhiễu vài px không kích vòng mới
        //   3. Đứng yên 3 nhịp liên tiếp → dashboard load xong, dừng đo hẳn
        if (autoHeight) {
          const sized = handle as unknown as {
            getScrollSize?: () => Promise<{ width: number; height: number }>;
          };
          let lastH = 0;
          let stable = 0;
          const stop = () => {
            if (sizeTimer) clearInterval(sizeTimer);
            sizeTimer = undefined;
          };
          const poll = async () => {
            try {
              const s = await sized.getScrollSize?.();
              if (disposed || !s?.height || s.height <= 400) return;
              const h = Math.ceil(s.height);
              if (Math.abs(h - lastH) > HEIGHT_DEAD_ZONE) {
                lastH = h;
                stable = 0;
                setDashH(h);
                return;
              }
              if (++stable >= STABLE_TICKS) stop();
            } catch {
              /* iframe chưa sẵn sàng — lần poll sau */
            }
          };
          poll();
          sizeTimer = setInterval(poll, 3000);
        }
      } catch (e) {
        if (!disposed)
          setErr(e instanceof Error ? e.message : "Không nhúng được dashboard");
      }
    })();
    return () => {
      disposed = true;
      if (sizeTimer) clearInterval(sizeTimer);
      handle?.unmount?.();
    };
  }, [autoHeight]);

  return (
    <div
      ref={outerRef}
      className={`${className} overflow-hidden`}
      style={
        // KHÔNG cộng thêm padding ở đây — xem chú thích vòng lặp tự phình trên.
        autoHeight && dashH ? { height: Math.ceil(dashH * scale) } : undefined
      }
    >
      {err ? (
        <p className="p-6 text-sm text-[var(--warning)]">⚠ {err}</p>
      ) : null}
      <div
        ref={ref}
        className={scale < 1 ? undefined : "h-full w-full"}
        style={
          scale < 1
            ? {
                width: EMBED_DESKTOP_W,
                height: `${100 / scale}%`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }
            : undefined
        }
      />
    </div>
  );
}

/** Embed dashboard Superset 6.1 qua @superset-ui/embedded-sdk (guest token
 *  per-user — phân quyền từng chart theo tài khoản HUB, 1 dashboard duy nhất).
 *  Có nút Mở rộng (fullscreen thật) và Thu gọn (chỉ còn header card). */
export default function SupersetEmbed() {
  const [mode, setMode] = useState<ViewMode>("normal");
  const expanded = mode === "expanded";
  const collapsed = mode === "collapsed";
  const overlayRef = useRef<HTMLDivElement>(null);

  // Supabase sync (publishedAt đổi) → REMOUNT EmbedFrame qua key: phiên embed
  // mới hoàn toàn (guest token + chart query + đo lại chiều cao). Lần đầu chỉ
  // ghi baseline — không remount thừa lúc load trang.
  const publishedAt = usePublishedAt();
  const [embedGen, setEmbedGen] = useState(0);
  const baselineRef = useRef<string | null>(null);
  const seededRef = useRef(false);
  useEffect(() => {
    if (publishedAt == null) return;
    if (!seededRef.current) {
      seededRef.current = true;
      baselineRef.current = publishedAt;
      return;
    }
    if (publishedAt !== baselineRef.current) {
      baselineRef.current = publishedAt;
      setEmbedGen((g) => g + 1);
    }
  }, [publishedAt]);

  // Mở rộng = FULLSCREEN THẬT (Fullscreen API) — ESC hoặc "Thu nhỏ" để thoát
  useEffect(() => {
    if (mode !== "expanded") return;
    overlayRef.current?.requestFullscreen?.().catch(() => {});
    const onFsChange = () => {
      if (!document.fullscreenElement) setMode("normal");
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [mode]);

  const btn =
    "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-glass)] " +
    "bg-[var(--bg-raised)] px-2.5 py-1 text-xs text-[var(--text-muted)] " +
    "hover:text-[var(--text-primary)] hover:border-[var(--accent-data)] transition-colors";

  return (
    <>
      <BentoCard
        tag="SUPERSET 6.1"
        title="Dashboard Tra cứu đơn giá đấu thầu"
        accent="blue"
        id="superset"
        className="col-span-12 relative"
        liquidTitle
      >
        {/* Nút điều khiển — góc phải trên, ngang hàng tiêu đề.
            Icon link mở bản Superset đầy đủ (tab mới) — không kèm chữ. */}
        <div className="absolute top-4 right-5 z-10 flex items-center gap-2">
          <a
            className={btn}
            href={`${supersetDomain()}/superset/dashboard/${DASHBOARD_ID}/`}
            target="_blank"
            rel="noreferrer"
            title="Mở bản Superset đầy đủ"
            aria-label="Mở bản Superset đầy đủ"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <button className={btn} onClick={() => setMode("expanded")}>
            <Maximize2 className="h-3.5 w-3.5" aria-hidden /> Mở rộng
          </button>
          <button
            className={btn}
            onClick={() => setMode(collapsed ? "normal" : "collapsed")}
          >
            <ChevronUp
              className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
              aria-hidden
            />
            {collapsed ? "Hiện dashboard" : "Thu gọn"}
          </button>
        </div>
        {/* Cao theo màn hình: 13" hết cuộn thừa, 24" không hụt (auto-scale inch) */}
        {!collapsed && (
          <EmbedFrame key={`dash-${embedGen}`}
                      className="h-[clamp(700px,85vh,1400px)] -mx-5 -mb-3" />
        )}
      </BentoCard>

      {/* Fullscreen thật: element này được requestFullscreen — chiếm trọn màn hình */}
      {expanded && (
        <div ref={overlayRef}
             className="fixed inset-0 z-[90] bg-white flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-glass)]">
            <p className="font-head font-semibold text-[var(--text-primary)]">
              Superset — Tra cứu đơn giá đấu thầu
            </p>
            <button className={btn} onClick={() => setMode("normal")}>
              <Minimize2 className="h-3.5 w-3.5" aria-hidden /> Thu nhỏ (ESC)
            </button>
          </div>
          <EmbedFrame key={`full-${embedGen}`} className="flex-1" autoHeight={false} />
        </div>
      )}
    </>
  );
}
