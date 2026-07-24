"use client";
import { useRef } from "react";
import {
  motion, useMotionTemplate, useMotionValue, useSpring,
} from "framer-motion";

import { hexToRgba } from "@/lib/color";
import CountUp from "./CountUp";

/** Tile miền 3D — tilt theo con trỏ (perspective + rotateX/Y spring) + zoom hover,
 *  emblem landmark neon Higgsfield (gpt_image_2 + remove_background) nổi translateZ,
 *  glare quét theo cursor, viền/glow theo màu miền. Reduced-motion → tắt tilt. */

interface RegionTile3DProps {
  region: string;
  count: number;
  color: string;
  /** Emblem landmark neon — miền mới chưa có ảnh → bỏ lớp watermark. */
  emblem?: string;
  active: boolean;
  onClick: () => void;
}

const TILT_X = 14;
const TILT_Y = 16;

export default function RegionTile3D({
  region, count, color, emblem, active, onClick,
}: RegionTile3DProps) {
  const ref = useRef<HTMLButtonElement>(null);
  // KHÔNG gate useReducedMotion — Windows user bật Animation effects OFF
  // làm cờ này true vĩnh viễn → tilt chết (convention dự án: LUÔN animate).

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 260, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 260, damping: 18 });
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const glare = useMotionTemplate`radial-gradient(130px circle at ${mx}% ${my}%, ${hexToRgba(color, 0.24)}, transparent 72%)`;

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Chỉ tilt với chuột — touch drag (scroll trang) không được kéo nghiêng tile
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * TILT_Y);
    rx.set(-(py - 0.5) * TILT_X);
    mx.set(px * 100);
    my.set(py * 100);
  };
  const handleLeave = () => {
    rx.set(0); ry.set(0); mx.set(50); my.set(50);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      aria-pressed={active}
      style={{
        rotateX, rotateY,
        transformPerspective: 900,
        "--neon-b": hexToRgba(color, 0.55),
        "--neon-g": hexToRgba(color, 0.4),
        "--neon-s": hexToRgba(color, 0.2),
      } as React.CSSProperties}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      className={`tile-3d group relative overflow-hidden rounded-2xl p-3 text-center cursor-pointer
                  bg-[var(--bg-raised)] border
                  ${active ? "tile-active border-[var(--border-glass)]" : "border-[var(--border-glass)]"}`}
    >
      {/* Halo + emblem ĐÃ BỎ theo yêu cầu user — nền tile sạch, số rõ tuyệt đối */}

      {/* Nội dung pop translateZ */}
      <span className="tile-content relative block">
        <span className="text-xs text-[var(--text-muted)] flex items-center justify-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full"
                style={{ background: color, boxShadow: `0 0 7px ${hexToRgba(color, 0.9)}` }} />
          {region}
        </span>
        <span className="block" style={{ color }}>
          <CountUp value={count}
                   className="font-head font-mono-num text-3xl font-extrabold" />
        </span>
        <span className="block text-[10px] text-[var(--text-muted)] mt-0.5">
          {active ? "đang lọc · bấm bỏ" : "bấm để lọc + chi tiết"}
        </span>
      </span>

      {/* Glare theo con trỏ — CHỈ hiện khi hover (lúc nghỉ nền sạch) */}
      <motion.span aria-hidden
                   className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                   style={{ background: glare }} />
    </motion.button>
  );
}
