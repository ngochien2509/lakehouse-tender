"use client";
import { useEffect, useRef, useState } from "react";
import { Boxes, ChevronUp, Loader2, Maximize2, Minimize2 } from "lucide-react";

import { API, type Kpi4Row } from "@/lib/api";
import { emitBimFilter, onBimFilter, type BimFilter } from "@/lib/bimBus";
import { readHubSession } from "@/lib/hubAuth";
import { ntcToWg, SUPERSET_LABELS, wgToNtc } from "@/lib/ntcMap";
import { useKpi } from "@/lib/useKpi";
import BentoCard from "./BentoCard";

/** Autodesk Viewer v7 — script/css load runtime từ CDN Autodesk (bắt buộc,
 *  ToS không cho self-host SVF2). Model dịch sẵn qua Model Derivative
 *  (backend/scripts: upload IFC → job svf2), URN lấy từ /api/aps/models. */
const VIEWER_JS =
  "https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/viewer3D.min.js";
const VIEWER_CSS =
  "https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/style.min.css";

/* ── Shim tối thiểu cho SDK Autodesk (không có @types chính chủ) ── */
interface ApsProperty {
  displayName: string;
  displayValue: string | number;
  displayCategory: string;
}
interface ApsPropResult {
  dbId: number;
  name?: string;
  externalId?: string;
  properties: ApsProperty[];
}
interface ApsInstanceTree {
  getRootId(): number;
  enumNodeChildren(dbId: number, cb: (child: number) => void): void;
}
interface ApsBulkProp {
  dbId: number;
  properties: { displayName: string; displayValue: string | number }[];
}
interface ApsModel {
  getInstanceTree(): ApsInstanceTree | undefined;
  getBulkProperties(
    dbIds: number[],
    propNames: string[],
    onOk: (r: ApsBulkProp[]) => void,
  ): void;
}
interface ApsViewer {
  start(): number;
  finish(): void;
  model?: ApsModel;
  addEventListener(type: string, cb: (ev: { dbIdArray?: number[] }) => void): void;
  getProperties(dbId: number, onOk: (r: ApsPropResult) => void): void;
  loadDocumentNode(doc: unknown, node: unknown): Promise<unknown>;
  isolate(dbIds: number[]): void;
  fitToView(dbIds?: number[]): void;
  resize(): void;
}
interface ApsViewingNS {
  Initializer(opts: Record<string, unknown>, cb: () => void): void;
  GuiViewer3D: new (el: HTMLElement) => ApsViewer;
  Document: {
    load(
      urn: string,
      onOk: (doc: {
        getRoot(): { getDefaultGeometry(): unknown };
      }) => void,
      onErr: (code: number, msg: string) => void,
    ): void;
  };
  SELECTION_CHANGED_EVENT: string;
}
type AutodeskNS = { Viewing: ApsViewingNS };

/** viewer3D.min.js nặng ~3,5 MB tải thẳng từ CDN Autodesk. Mạng ở đây hay
 *  stall giữa chừng: khi đó <script> KHÔNG bắn onload lẫn onerror, Promise
 *  treo vĩnh viễn và card đứng ở "Đang nạp SDK viewer…". Nên mỗi lần thử phải
 *  có hạn giờ riêng, hết giờ thì bỏ thẻ script đó và thử lại. Tải xong 1 lần
 *  là trình duyệt cache, các lần sau vào thẳng. */
const SDK_TRY_MS = 45_000;
const SDK_TRIES = 3;

function loadOnce(timeoutMs: number, attempt: number): Promise<AutodeskNS> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as { Autodesk?: AutodeskNS };
    if (w.Autodesk?.Viewing) return resolve(w.Autodesk);
    if (!document.querySelector("link[data-aps-viewer]")) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = VIEWER_CSS;
      link.setAttribute("data-aps-viewer", "1");
      document.head.appendChild(link);
    }
    const s = document.createElement("script");
    let done = false;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      fn();
    };
    const timer = setTimeout(
      () =>
        finish(() => {
          s.remove(); // huỷ lần tải treo, lần sau xin thẻ mới
          reject(new Error("timeout"));
        }),
      timeoutMs,
    );
    // Gỡ thẻ <script> KHÔNG huỷ request đang treo trong Chrome: thẻ mới cùng
    // URL bị gộp vào đúng kết nối chết đó, retry thành vô nghĩa. Đổi query để
    // trình duyệt coi là tài nguyên khác → mở kết nối mới, bốc thăm lại thật.
    s.src = attempt === 1 ? VIEWER_JS : `${VIEWER_JS}?hub_retry=${attempt}`;
    s.onload = () =>
      finish(() =>
        w.Autodesk
          ? resolve(w.Autodesk)
          : reject(new Error("SDK viewer không nạp được")),
      );
    s.onerror = () =>
      finish(() => {
        s.remove();
        reject(new Error("Không tải được script viewer (cần internet)"));
      });
    document.head.appendChild(s);
  });
}

async function loadViewerSdk(note?: (msg: string) => void): Promise<AutodeskNS> {
  for (let i = 1; i <= SDK_TRIES; i++) {
    note?.(
      i === 1
        ? "Đang nạp SDK viewer… (3,5 MB từ Autodesk)"
        : `Mạng chậm — đang thử lại lần ${i}/${SDK_TRIES}…`,
    );
    try {
      return await loadOnce(SDK_TRY_MS, i);
    } catch (e) {
      const last = i === SDK_TRIES;
      if (last || (e instanceof Error && e.message === "SDK viewer không nạp được")) {
        throw last
          ? new Error(
              `Không nạp được SDK viewer sau ${SDK_TRIES} lần — mạng tới developer.api.autodesk.com đang chập chờn. Thử tải lại trang.`,
            )
          : e;
      }
    }
  }
  throw new Error("Không nạp được SDK viewer");
}

function authHeaders(): Record<string, string> {
  const s = readHubSession();
  return s ? { Authorization: `Bearer ${s.token}` } : {};
}

/** Mã NTC đọc từ property element (shared param export theo IFC). */
interface NtcInfo {
  boMon?: string;
  khoi?: string;
  viTri?: string;
  cauKien?: string;
  vatLieu?: string;
}
interface SelectedInfo {
  name: string;
  guid: string;
  ntc: NtcInfo;
  code: string | null;
}

const NTC_KEYS: Record<string, keyof NtcInfo> = {
  NTC_BoMon: "boMon",
  NTC_Khoi: "khoi",
  NTC_ViTri: "viTri",
  NTC_CauKien: "cauKien",
  "NTC_VatLieu/CongTac": "vatLieu",
  NTC_VatLieu: "vatLieu",
};

/** Ghép NTC_Code chuẩn: BoMon-Khoi-ViTri-CauKien-VatLieu (vd ST-ZZZ-POD-SLB-CONC)
 *  — khóa join với bảng đơn giá trên Supabase. */
function composeCode(n: NtcInfo): string | null {
  const parts = [n.boMon, n.khoi, n.viTri, n.cauKien, n.vatLieu];
  return parts.every(Boolean) ? parts.join("-") : null;
}

/** Chuẩn hóa tên viewer "Structural Columns : M_Concrete-Rectangular-Column :
 *  300x1600mm [id]" → "Cột 300x1600" (category VN + kích thước type). */
const CAT_VN: Record<string, string> = {
  "Structural Columns": "Cột",
  "Structural Framing": "Dầm",
  "Structural Foundations": "Móng",
  Floors: "Sàn",
  Walls: "Tường",
  Stairs: "Cầu thang",
  Ceilings: "Trần",
  Roofs: "Mái",
};
function prettyName(raw: string): string {
  const parts = raw.split(":").map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return raw;
  const vn = CAT_VN[parts[0]] ?? parts[0];
  const type = parts[parts.length - 1]
    .replace(/\s*\[\d+\]\s*$/, "") // bỏ đuôi [elementId]
    .replace(/mm\b/gi, "")
    .trim();
  return type ? `${vn} ${type}` : `${vn} ${parts[1] ?? ""}`.trim();
}

/** Bản ghi NTC của 1 node lá trong model — index client-side để dashboard
 *  lọc tức thì (không round-trip). */
interface NtcRecord {
  dbId: number;
  t1?: string;
  t4?: string;
  code: string | null;
}

export default function BimViewer() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Đang nạp SDK viewer…");
  const [err, setErr] = useState("");
  const [modelName, setModelName] = useState("");
  const [sel, setSel] = useState<SelectedInfo | null>(null);
  const [hl, setHl] = useState<{ label: string; count: number } | null>(null);
  // Đầu mục đơn giá đang soi (từ chip/chart/element click) → tra KPI④
  const [wg, setWg] = useState<{ l1: string; l2: string } | null>(null);
  // Mở rộng (fullscreen) / thu gọn card như SupersetEmbed
  const [mode, setMode] = useState<"normal" | "expanded" | "collapsed">("normal");
  const expanded = mode === "expanded";
  const collapsed = mode === "collapsed";
  const bodyRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ApsViewer | null>(null);
  const recordsRef = useRef<NtcRecord[]>([]);
  // Đơn giá tính toán thật — /api/kpi/4 (p_agg_proj_wg, Supabase publish layer)
  const { data: kpi4 } = useKpi<Kpi4Row>(4);

  useEffect(() => {
    let disposed = false;
    let viewer: ApsViewer | undefined;
    (async () => {
      try {
        const mr = await fetch(`${API}/api/aps/models`, {
          headers: authHeaders(),
          cache: "no-store",
        });
        if (mr.status === 401) throw new Error("Phiên hết hạn — đăng nhập lại");
        if (!mr.ok) throw new Error(`Không lấy được danh sách model (${mr.status})`);
        const { models } = (await mr.json()) as {
          models: { name: string; urn: string }[];
        };
        if (!models.length) throw new Error("Bucket chưa có model — chạy scripts/aps_upload.py");
        const model = models[0];
        setModelName(model.name);
        const adsk = await loadViewerSdk(setStatus);
        if (disposed || !mountRef.current) return;
        setStatus("Đang khởi tạo viewer…");

        await new Promise<void>((resolve) => {
          adsk.Viewing.Initializer(
            {
              env: "AutodeskProduction2",
              api: "streamingV2",
              getAccessToken: async (
                cb: (token: string, expiresIn: number) => void,
              ) => {
                const r = await fetch(`${API}/api/aps/token`, {
                  headers: authHeaders(),
                  cache: "no-store",
                });
                const t = (await r.json()) as {
                  access_token: string;
                  expires_in: number;
                };
                cb(t.access_token, t.expires_in);
              },
            },
            resolve,
          );
        });
        if (disposed || !mountRef.current) return;

        viewer = new adsk.Viewing.GuiViewer3D(mountRef.current);
        viewerRef.current = viewer;
        viewer.start();
        setStatus("Đang tải model…");

        // Index mã NTC toàn model (1 lần sau khi có object tree) — dashboard
        // click đầu mục là lọc NGAY trên index này, không round-trip.
        const buildIndex = () => {
          const m = viewer?.model;
          const tree = m?.getInstanceTree?.();
          if (disposed) return;
          if (!m || !tree) {
            setTimeout(buildIndex, 1200);
            return;
          }
          // QUÉT MỌI NODE (không chỉ lá): family instance (dầm, cột…) giữ
          // param NTC ở node CHA, node lá chỉ là "Body" không mang param —
          // chỉ quét lá sẽ sót toàn bộ dầm (bug "Dầm sàn chỉ ra sàn").
          const allIds: number[] = [];
          const walk = (id: number) => {
            allIds.push(id);
            tree.enumNodeChildren(id, walk);
          };
          walk(tree.getRootId());
          m.getBulkProperties(
            allIds,
            Object.keys(NTC_KEYS),
            (results) => {
              recordsRef.current = results
                .map((r) => {
                  const ntc: NtcInfo = {};
                  for (const p of r.properties) {
                    const key = NTC_KEYS[p.displayName];
                    if (key && p.displayValue !== "") ntc[key] = String(p.displayValue);
                  }
                  return {
                    dbId: r.dbId,
                    t1: ntc.boMon,
                    t4: ntc.cauKien,
                    code: composeCode(ntc),
                  };
                })
                .filter((r) => r.t1 || r.t4);
            },
          );
        };

        adsk.Viewing.Document.load(
          `urn:${model.urn}`,
          (doc) => {
            viewer
              ?.loadDocumentNode(doc, doc.getRoot().getDefaultGeometry())
              .then(() => {
                setStatus("");
                buildIndex();
              });
          },
          (code, msg) => setErr(`Model chưa dịch xong hoặc lỗi (${code}): ${msg}`),
        );

        // Click element → đọc property NTC_* → ghép NTC_Code (khóa join đơn giá)
        viewer.addEventListener(adsk.Viewing.SELECTION_CHANGED_EVENT, (ev) => {
          const dbId = ev.dbIdArray?.[0];
          if (!dbId) return setSel(null);
          viewer?.getProperties(dbId, (r) => {
            const ntc: NtcInfo = {};
            for (const p of r.properties) {
              const key = NTC_KEYS[p.displayName];
              if (key && p.displayValue) ntc[key] = String(p.displayValue);
            }
            setSel({
              name: prettyName(r.name ?? `Element ${r.dbId}`),
              guid: r.externalId ?? "—",
              ntc,
              code: composeCode(ntc),
            });
            // Mã NTC của element → đầu mục đơn giá → panel tra KPI④
            const wgHit = ntcToWg(ntc.boMon, ntc.cauKien);
            if (wgHit) setWg(wgHit);
          });
        });
      } catch (e) {
        if (!disposed)
          setErr(e instanceof Error ? e.message : "Không khởi tạo được viewer");
      }
    })();
    return () => {
      disposed = true;
      viewerRef.current = null;
      viewer?.finish();
    };
  }, []);

  // Dashboard (Kpi4Table / Superset dataMask) phát BimFilter → isolate + zoom
  useEffect(
    () =>
      onBimFilter((f: BimFilter) => {
        const v = viewerRef.current;
        if (!v) return;
        if (f.reset) {
          v.isolate([]);
          v.fitToView();
          setHl(null);
          setWg(null);
          return;
        }
        if (f.l1 && f.l2) setWg({ l1: f.l1, l2: f.l2 });
        const ids = recordsRef.current
          .filter((r) => {
            if (f.code) return r.code === f.code;
            if (f.t1 && (!r.t1 || !f.t1.includes(r.t1))) return false;
            if (f.t4 && (!r.t4 || !f.t4.includes(r.t4))) return false;
            if (f.t4Exclude && r.t4 && f.t4Exclude.includes(r.t4)) return false;
            return true;
          })
          .map((r) => r.dbId);
        setHl({ label: f.label, count: ids.length });
        if (ids.length) {
          v.isolate(ids);
          v.fitToView(ids);
        } else {
          v.isolate([]); // không khớp → hiện lại toàn bộ, tránh model trống
        }
      }),
    [],
  );

  // Menu chuột phải "Xem 3D" trong custom chart Newtecons (plugin Superset,
  // chạy trong iframe :8088) → window.parent.postMessage → soi model tại đây.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data as
        | { type?: string; l1?: string; l2?: string; reset?: boolean }
        | null;
      if (!d || d.type !== "ntc-bim-view3d") return;
      // chỉ nhận từ Superset (port 8088) — chặn message lạ
      if (!/:8088$/.test(new URL(e.origin).host) && !e.origin.includes(":8088"))
        return;
      if (d.reset) {
        emitBimFilter({ label: "", reset: true });
        return;
      }
      if (!d.l1) return;
      // l2 rỗng ("Σ Kết cấu") → soi cả bộ môn (lọc T1-only)
      const f = wgToNtc(d.l1, d.l2 || "");
      if (f) {
        if (!d.l2) f.label = d.l1;
        emitBimFilter(f);
        document.getElementById("bim")?.scrollIntoView({ behavior: "smooth" });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Mở rộng = FULLSCREEN THẬT trên chính div body (không re-parent → viewer
  // KHÔNG re-init). Vào/ra fullscreen + đổi mode → viewer.resize() để canvas
  // khớp khung mới (APS không tự resize theo container).
  useEffect(() => {
    if (mode !== "expanded") return;
    bodyRef.current?.requestFullscreen?.().catch(() => {});
    const onFs = () => {
      if (!document.fullscreenElement) setMode("normal");
      setTimeout(() => viewerRef.current?.resize(), 80);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [mode]);
  // Thu gọn/mở lại → resize sau khi layout ổn định
  useEffect(() => {
    const t = setTimeout(() => viewerRef.current?.resize(), 90);
    return () => clearTimeout(t);
  }, [mode]);

  const row = (label: string, value?: string) => (
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="font-mono-num font-semibold text-[var(--text-primary)] truncate">
        {value ?? "—"}
      </span>
    </div>
  );

  return (
    <BentoCard
      tag="NEWTECONS PLATFORM CDE"
      title="Mô hình BIM 3D — liên kết đơn giá"
      accent="amber"
      id="bim"
      className="col-span-12 relative"
      liquidTitle
    >
      {/* Nút Mở rộng (fullscreen thật) + Thu gọn — góc phải header */}
      <div className="absolute top-4 right-5 z-10 flex items-center gap-2">
        <button
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-amber)] transition-colors"
          onClick={() => setMode("expanded")}
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden /> Mở rộng
        </button>
        <button
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-amber)] transition-colors"
          onClick={() => setMode(collapsed ? "normal" : "collapsed")}
        >
          <ChevronUp
            className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
            aria-hidden
          />
          {collapsed ? "Hiện mô hình" : "Thu gọn"}
        </button>
      </div>

      {/* Body BIM — bọc trong bodyRef để requestFullscreen; thu gọn = ẩn (giữ
          viewer mounted, không re-init). Fullscreen = nền trắng + padding. */}
      <div
        ref={bodyRef}
        className={
          collapsed
            ? "hidden"
            : expanded
              ? "fixed inset-0 z-[90] bg-white p-4 flex flex-col overflow-auto"
              : ""
        }
      >
      {expanded && (
        <div className="flex items-center justify-between pb-2 mb-1">
          <p className="font-head font-semibold text-[var(--text-primary)]">
            Mô hình BIM 3D — liên kết đơn giá
          </p>
          <button
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            onClick={() => setMode("normal")}
          >
            <Minimize2 className="h-3.5 w-3.5" aria-hidden /> Thu nhỏ (ESC)
          </button>
        </div>
      )}
      {/* Đầu mục đơn giá (KPI④) → mã NTC — cùng mapping với click chart
          Superset (observeDataMask). Click chip = soi cấu kiện tương ứng. */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--text-muted)] mr-1">
          Soi theo đơn giá:
        </span>
        {SUPERSET_LABELS.map((x) => {
          const label = x.l2 === "(thép)" ? x.l1 : `${x.l1} · ${x.l2}`;
          const active = hl?.label === `${x.l1} · ${x.l2}`;
          return (
            <button
              key={label}
              onClick={() => {
                if (active) {
                  emitBimFilter({ label: "", reset: true });
                  return;
                }
                const f = wgToNtc(x.l1, x.l2);
                if (f) emitBimFilter(f);
              }}
              className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                active
                  ? "border-[var(--accent-amber)] bg-[var(--accent-amber)]/15 text-[var(--text-primary)] font-semibold"
                  : "border-[var(--border-glass)] bg-[var(--bg-raised)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-amber)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className={`grid grid-cols-12 gap-4 ${expanded ? "flex-1 min-h-0" : ""}`}>
        {/* Khung viewer — SVF2 stream từ cloud Autodesk */}
        <div className={`col-span-12 lg:col-span-9 relative rounded-xl overflow-hidden border border-[var(--border-glass)] bg-[var(--bg-raised)] ${
          expanded ? "h-[calc(100vh-140px)]" : "h-[clamp(480px,68vh,900px)]"
        }`}>
          <div ref={mountRef} className="absolute inset-0" />
          {/* Chip lọc từ dashboard — click "Kết cấu · Móng" bên bảng đơn giá */}
          {hl && (
            <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-[var(--accent-amber)]/50 bg-white/90 px-3 py-1.5 shadow">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {hl.label} — {hl.count} cấu kiện
              </p>
              <button
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                onClick={() => {
                  viewerRef.current?.isolate([]);
                  viewerRef.current?.fitToView();
                  setHl(null);
                }}
              >
                ✕ Hiện tất cả
              </button>
            </div>
          )}
          {(status || err) && (
            <div className="absolute inset-0 grid place-items-center bg-[var(--bg-raised)]/70 pointer-events-none">
              {err ? (
                <p className="px-6 text-sm text-[var(--warning)]">⚠ {err}</p>
              ) : (
                <p className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {status}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Panel thông tin element — mã NTC = khóa join bảng đơn giá Supabase */}
        <aside className="col-span-12 lg:col-span-3 flex flex-col gap-3">
          <div className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3">
            <p className="font-mono-num text-[10px] tracking-widest uppercase text-[var(--text-muted)]">
              <Boxes className="inline h-3.5 w-3.5 mr-1 -mt-0.5" aria-hidden /> Model
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)] break-all">
              {modelName || "…"}
            </p>
          </div>

          <div className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3 flex flex-col gap-1.5">
            <p className="font-mono-num text-[10px] tracking-widest uppercase text-[var(--text-muted)]">
              Cấu kiện đang chọn
            </p>
            {sel ? (
              <>
                <p className="text-sm font-semibold text-[var(--text-primary)] break-all">
                  {sel.name}
                </p>
                {row("Bộ môn (T1)", sel.ntc.boMon)}
                {row("Khu vực (T2)", sel.ntc.khoi)}
                {row("Vị trí (T3)", sel.ntc.viTri)}
                {row("Cấu kiện (T4)", sel.ntc.cauKien)}
                {row("Vật liệu/Công tác", sel.ntc.vatLieu)}
                <div className="mt-1 rounded-lg border border-[var(--accent-amber)]/40 bg-[var(--accent-amber)]/10 px-2.5 py-1.5">
                  <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    NTC_Code — khóa join đơn giá
                  </p>
                  <p className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                    {sel.code ?? "thiếu param — không ghép được"}
                  </p>
                </div>
                <p className="text-[10px] text-[var(--muted-ink)] break-all">
                  GlobalId: {sel.guid}
                </p>
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Click 1 cấu kiện trong model để xem mã NTC + liên kết đơn giá.
              </p>
            )}
          </div>

          {/* ĐƠN GIÁ TÍNH TOÁN — data thật p_agg_proj_wg (Supabase publish)
              qua /api/kpi/4, cùng nguồn với chart Superset KPI④ */}
          <div className="rounded-xl border-2 border-[var(--accent-emerald)]/50 bg-[var(--bg-raised)] p-3 flex flex-col gap-2"
               style={{ boxShadow: "0 0 14px rgba(62,207,142,0.18)" }}>
            <p className="font-mono-num text-[10px] tracking-widest uppercase text-[var(--text-muted)]">
              Đơn giá tính toán {wg ? `— ${wg.l1} · ${wg.l2}` : ""}
            </p>
            {wg ? (
              (() => {
                const rows = (kpi4?.rows ?? []).filter(
                  (r) =>
                    r.group_l1.trim() === wg.l1 &&
                    r.group_l2.trim() === wg.l2 &&
                    r.don_gia_m2 != null,
                );
                return rows.length ? (
                  <>
                    {rows.map((r) => (
                      <div key={r.building_type}
                           className="flex items-center justify-between gap-2 rounded-lg bg-white/60 border border-[var(--border-glass)] px-2.5 py-1.5">
                        <span className="text-xs text-[var(--text-muted)]">
                          {r.building_type}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[var(--accent-emerald)]">
                          {r.don_gia_m2!.toFixed(2)} tr/m²
                        </span>
                      </div>
                    ))}
                    <p className="text-[10px] text-[var(--muted-ink)]">
                      Nguồn: p_agg_proj_wg — Supabase publish layer (KPI④),
                      trung bình đơn giá/m² theo loại hình.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Chưa có dữ liệu đơn giá cho đầu mục này trong tầng publish.
                  </p>
                );
              })()
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Chọn đầu mục (chip phía trên) hoặc click cấu kiện — đơn giá
                thật từ Supabase hiện tại đây.
              </p>
            )}
          </div>
        </aside>
      </div>
      </div>
    </BentoCard>
  );
}
