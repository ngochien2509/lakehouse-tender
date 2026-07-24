"use client";
import { useEffect, useState } from "react";

import { fetchMediaPrompt, MediaPrompt } from "@/lib/api";
import BentoCard from "./BentoCard";

/** MEDIA-STUDIO-SPEC.md §4 — backend build sẵn prompt data-driven;
 *  UI chỉ hiện tóm tắt sạch, prompt kỹ thuật gấp trong <details>. */
export default function MediaStudio() {
  const [kind, setKind] = useState<"image" | "video">("image");
  const [prompt, setPrompt] = useState<MediaPrompt | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    fetchMediaPrompt(kind).then(setPrompt).catch(() => setPrompt(null));
  }, [kind]);

  const snap = prompt?.data_snapshot;

  return (
    <BentoCard
      tag="MEDIA STUDIO"
      title="Tạo ảnh / video từ số liệu dự án"
      insight="AI dựng poster & video ambient theo đúng số liệu đang hiển thị."
      accent="amber"
      id="media"
      className="col-span-12 lg:col-span-4"
    >
      <div className="flex flex-col gap-3 h-full">
        <div className="flex gap-2">
          {(["image", "video"] as const).map((k) => (
            <button key={k} onClick={() => { setKind(k); setConfirming(false); }}
              className={`chip ${kind === k ? "chip-active" : ""}`}>
              {k === "image" ? "Ảnh poster" : "Video ambient"}
            </button>
          ))}
        </div>

        {snap ? (
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Dự án nhúng vào ảnh</p>
              <p className="font-mono-num text-[var(--text-primary)]">
                Bắc {snap.n_bac} · Trung {snap.n_trung} · Nam {snap.n_nam}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Dải đơn giá</p>
              <p className="font-mono-num text-[var(--accent-amber)]">
                {snap.min_dgm2}–{snap.max_dgm2} tr/m²
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">Đang tải cấu hình…</p>
        )}

        <p className="text-sm text-[var(--text-muted)] flex-1">
          {kind === "image"
            ? "Poster bản đồ Việt Nam data-art: cụm tháp sáng theo vùng, cột sáng theo dải đơn giá — phối xanh/amber trên nền đen."
            : "Video loop 8–12s: camera bay chậm qua bản đồ hạt sáng, cột dữ liệu mọc theo 3 vùng — dùng làm nền hero."}
        </p>

        <details className="text-xs">
          <summary className="cursor-pointer text-[var(--muted-ink)] hover:text-[var(--text-muted)]">
            Xem prompt kỹ thuật (backend tự sinh)
          </summary>
          <pre className="mt-2 overflow-auto rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3 whitespace-pre-wrap text-[var(--text-muted)] max-h-40">
            {prompt?.prompt ?? "—"}
          </pre>
        </details>

        {!confirming ? (
          <button onClick={() => setConfirming(true)}
            className="cursor-pointer rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-deep)] transition-colors duration-200 py-2 font-medium text-white">
            Tạo {kind === "image" ? "ảnh" : "video"}
          </button>
        ) : (
          <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 p-3 text-xs text-[var(--text-muted)]">
            <p className="mb-1 text-[var(--warning)] font-medium">Xác nhận tiêu credit Higgsfield</p>
            Lệnh generate chạy qua Higgsfield MCP (phiên Claude Code đã OAuth) —
            kết quả lưu về <code>frontend/public/media/</code> và tự hiển thị.
            <button onClick={() => setConfirming(false)}
              className="cursor-pointer mt-2 block underline">Đóng</button>
          </div>
        )}
      </div>
    </BentoCard>
  );
}
