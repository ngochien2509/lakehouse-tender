"use client";
import { animate } from "framer-motion";
import { useEffect, useRef } from "react";

/** Count-up khi mount (MASTER §5) — hỗ trợ số lẻ qua decimals.
 *  Luôn animate (hiệu ứng chữ ký HUB — không gate reduced-motion, xem scroll-scenes). */
export default function CountUp({
  value, decimals = 0, className = "",
}: { value: number; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const controls = animate(0, value, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate: (v) => { el.textContent = v.toFixed(decimals); },
    });
    return () => controls.stop();
  }, [value, decimals]);

  return <span ref={ref} className={className}>0</span>;
}
