import type { ReactNode } from "react";
import { GlassFilter } from "@/components/ui/liquid-radio";

export type Accent = "blue" | "cyan" | "amber" | "emerald" | "white" | "none";

const TAG_COLOR: Record<Accent, string> = {
  blue: "text-[var(--accent-data)]",
  cyan: "text-[var(--accent-data)]",
  amber: "text-[var(--accent-amber)]",
  emerald: "text-[var(--accent-emerald)]",
  white: "text-[var(--text-primary)]",
  none: "text-[var(--text-muted)]",
};

interface BentoCardProps {
  tag: string;
  title: string;
  insight?: string;
  accent?: Accent;
  id?: string;
  className?: string;
  /** Lớp nền media phủ toàn card (vd GalaxyBackdrop) — nằm dưới header + children. */
  backdrop?: ReactNode;
  /** Header kiểu "giọt nước nổi": pill liquid-glass bồng bềnh, viền nước bóp méo
   *  bằng SVG displacement (#radio-glass) + 2 giọt vệ tinh. */
  liquidTitle?: boolean;
  children: ReactNode;
}

export default function BentoCard({
  tag, title, insight, accent = "none", id, className = "", backdrop,
  liquidTitle = false, children,
}: BentoCardProps) {
  const glass = accent !== "none" ? `glass-${accent}` : "";
  const headerBody = (
    <>
      <p className={`font-mono-num text-xs tracking-widest uppercase ${TAG_COLOR[accent]}`}>
        {tag}
      </p>
      <h2 className="font-head text-lg font-semibold text-[var(--text-primary)]">
        {title}
      </h2>
      {insight ? (
        <p className="text-sm text-[var(--text-muted)]">{insight}</p>
      ) : null}
    </>
  );
  return (
    <section id={id}
             className={`bento ${glass} relative overflow-hidden p-5 flex flex-col gap-3 ${className}`}>
      {backdrop ? (
        <div aria-hidden className="absolute inset-0 pointer-events-none">{backdrop}</div>
      ) : null}
      {liquidTitle ? (
        <header className="relative">
          <div className="liquid-drop relative inline-block max-w-full rounded-2xl px-4 py-2.5">
            {/* Lớp nước: gradient bị #radio-glass bóp méo → mép pill lỏng như giọt nước */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 overflow-hidden rounded-2xl"
              style={{ filter: 'url("#radio-glass")' }}
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/80 via-white/40 to-[rgba(14,159,216,0.14)]" />
            </div>
            {/* Vành kính: khối inset shadow tạo rim sáng/tối quanh mép giọt */}
            <div
              aria-hidden
              className="absolute inset-0 rounded-2xl border border-white/60 backdrop-blur-[3px] shadow-[0_0_6px_rgba(14,21,38,0.04),0_6px_16px_rgba(14,21,38,0.10),inset_3px_3px_0.5px_-3px_rgba(14,21,38,0.65),inset_-3px_-3px_0.5px_-3px_rgba(14,21,38,0.55),inset_1px_1px_1px_-0.5px_rgba(14,21,38,0.35),inset_-1px_-1px_1px_-0.5px_rgba(14,21,38,0.35),inset_0_0_6px_6px_rgba(14,21,38,0.06),inset_0_0_2px_2px_rgba(14,21,38,0.03),0_0_14px_rgba(255,255,255,0.6)]"
            />
            {/* Vệt neon xanh lá chạy vòng quanh viền giọt nước */}
            <div aria-hidden className="liquid-neon-ring pointer-events-none absolute inset-0 rounded-2xl" />
            {/* Đốm phản quang trên-trái như mặt cong giọt nước */}
            <div aria-hidden className="pointer-events-none absolute left-3 top-1.5 h-2.5 w-12 rounded-full bg-white/85 blur-[3px]" />
            {/* 2 giọt vệ tinh bồng bềnh cạnh pill */}
            <span aria-hidden className="liquid-drop-sat pointer-events-none absolute -right-2.5 top-1 h-3.5 w-3.5 rounded-full border border-white/70 bg-white/55 shadow-[inset_1px_1px_1px_-0.5px_rgba(14,21,38,0.45),inset_-1px_-1px_1px_-0.5px_rgba(14,21,38,0.35),0_2px_5px_rgba(14,21,38,0.14)]" />
            <span aria-hidden className="liquid-drop-sat2 pointer-events-none absolute -right-5 bottom-1 h-2 w-2 rounded-full border border-white/70 bg-white/55 shadow-[inset_1px_1px_1px_-0.5px_rgba(14,21,38,0.4),0_1px_3px_rgba(14,21,38,0.12)]" />
            {/* Pill chỉ chứa 2 dòng: tag + tiêu đề in đậm; mô tả nằm ngoài pill */}
            <div className="relative z-10">
              <p className={`font-mono-num text-xs tracking-widest uppercase ${TAG_COLOR[accent]}`}>
                {tag}
              </p>
              <h2 className="font-head text-lg font-bold text-[var(--text-primary)]">
                {title}
              </h2>
            </div>
          </div>
          {insight ? (
            <p className="mt-2 text-sm text-[var(--text-muted)]">{insight}</p>
          ) : null}
          <GlassFilter />
        </header>
      ) : (
        <header className="relative">{headerBody}</header>
      )}
      <div className="flex-1 min-h-0 relative">{children}</div>
    </section>
  );
}
