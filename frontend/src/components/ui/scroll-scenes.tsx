"use client";
import { useRef, type ReactNode } from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";

/** Chuyển cảnh scroll kiểu camera fly/zoom bằng framer-motion (JS scroll-driven
 *  — chạy mọi browser, KHÔNG phụ thuộc animation-timeline CSS).
 *  reducedMotion="never": hiệu ứng chữ ký của HUB, chủ động bỏ qua cờ OS
 *  theo yêu cầu — các motion CSS khác vẫn tôn trọng prefers-reduced-motion. */

/** Màn hero: kéo xuống → camera bay xuyên qua (scale lên + mờ + blur).
 *  Blur/fade CHỈ bắt đầu sau 30% quãng cuộn — 30% đầu hero sạch nét
 *  (trước đây blur tuyến tính từ px cuộn đầu tiên → vừa cuộn nhẹ đã mờ cả màn). */
export function HeroScene({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.28]);
  const opacity = useTransform(scrollYProgress, [0, 0.35, 0.85, 1], [1, 1, 0.4, 0]);
  const blur = useTransform(
    scrollYProgress,
    (v) => `blur(${Math.max(0, (v - 0.3) / 0.7) * 10}px)`,
  );

  return (
    <MotionConfig reducedMotion="never">
      <div ref={ref} className="relative">
        <motion.div style={{ scale, opacity, filter: blur, transformOrigin: "50% 30%" }}>
          {children}
        </motion.div>
      </div>
    </MotionConfig>
  );
}

/** Section bay vào vị trí khi cuộn tới: từ sâu (nhỏ + nghiêng + thấp) → chuẩn.
 *  Quy tắc thoát (2026-07-24): cuộn tiếp xuống page dưới → section phía trên
 *  MỜ + PHAI DẦN + thu nhẹ (camera bỏ lại phía sau). Blur trả "none" khi
 *  section còn trong khung nhìn để không phá position:fixed con (fullscreen). */
export function FlyIn({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 95%", "start 40%"],
  });
  const scaleIn = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [110, 0]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [10, 0]);
  const opacityIn = useTransform(scrollYProgress, [0, 1], [0.25, 1]);

  // Pha THOÁT: đáy section đi từ 50% → 8% chiều cao viewport (tức section
  // gần trôi hết lên trên) → mờ dần về 0 + blur tăng dần + thu về 96%.
  const { scrollYProgress: exit } = useScroll({
    target: ref,
    offset: ["end 50%", "end 8%"],
  });
  const opacityOut = useTransform(exit, [0, 1], [1, 0]);
  const opacity = useTransform(
    [opacityIn, opacityOut] as const,
    ([a, b]) => (a as number) * (b as number),
  );
  const scaleOut = useTransform(exit, [0, 1], [1, 0.96]);
  const scale = useTransform(
    [scaleIn, scaleOut] as const,
    ([a, b]) => (a as number) * (b as number),
  );
  const exitFilter = useTransform(exit, (v) =>
    v < 0.02 ? "none" : `blur(${(v * 8).toFixed(1)}px)`,
  );

  return (
    <MotionConfig reducedMotion="never">
      <div ref={ref} className={className} style={{ perspective: 1200 }}>
        <motion.div
          style={{
            scale,
            y,
            rotateX,
            opacity,
            filter: exitFilter,
            transformOrigin: "50% 0%",
          }}
        >
          {children}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
