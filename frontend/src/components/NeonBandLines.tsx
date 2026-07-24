"use client";
import { hexToRgba } from "@/lib/color";
import CountUp from "./CountUp";

/** Phân bổ dải đơn giá — 4 đường line NEON: gradient theo màu dải + glow 3 lớp,
 *  draw-in stagger từ trái, vệt sáng quét lặp + tip pulse ở đầu line.
 *  Số n + đơn giá TB tính từ KPI③ (publish layer Supabase). */

export interface NeonBandItem {
  label: string;
  n: number;
  avg: number | null;
  color: string;
}

export default function NeonBandLines({
  title, items,
}: { title: string; items: NeonBandItem[] }) {
  const maxN = Math.max(1, ...items.map((i) => i.n));
  const total = items.reduce((s, i) => s + i.n, 0);

  return (
    <div className="relative overflow-hidden rounded-xl bg-[var(--bg-raised)] border border-[var(--border-glass)] p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-xs font-bold tracking-widest uppercase text-[var(--text-primary)]">{title}</p>
        <p className="text-[11px] text-[var(--muted-ink)]">
          <span className="font-mono-num font-bold text-sm text-[var(--text-primary)]">{total}</span> dự án
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {items.map((it, i) => (
          <div key={it.label} className="group flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0 font-head font-bold" style={{ color: it.color }}>
              {it.label}
            </span>
            <span className="neon-track relative h-[7px] flex-1 rounded-full">
              {it.n > 0 ? (
                <span
                  className="neon-line absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${(it.n / maxN) * 100}%`,
                    animationDelay: `${i * 130}ms`,
                    background: `linear-gradient(90deg, ${hexToRgba(it.color, 0.72)}, ${it.color})`,
                    boxShadow: `0 0 6px ${hexToRgba(it.color, 0.55)},
                                0 0 16px ${hexToRgba(it.color, 0.32)},
                                0 0 30px ${hexToRgba(it.color, 0.16)}`,
                  }}
                >
                  <span className="neon-clip absolute inset-0 overflow-hidden rounded-full">
                    <span className="neon-sweep" style={{ animationDelay: `${i * 400}ms` }} />
                  </span>
                  <span
                    className="neon-tip"
                    style={{
                      animationDelay: `${i * 130}ms`,
                      boxShadow: `0 0 4px #fff, 0 0 10px ${it.color}, 0 0 18px ${hexToRgba(it.color, 0.7)}`,
                    }}
                  />
                </span>
              ) : (
                <span className="absolute inset-y-0 left-0 w-1.5 rounded-full bg-[rgba(14,21,38,0.12)]" />
              )}
            </span>
            <span className="w-5 shrink-0 text-right font-head font-mono-num text-base font-extrabold text-[var(--text-primary)]">
              <CountUp value={it.n} />
            </span>
            <span className="w-16 shrink-0 text-right text-[11px] font-semibold text-[var(--text-muted)] opacity-80 transition-opacity group-hover:opacity-100">
              {it.avg != null ? `TB ${it.avg.toFixed(2)}` : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
