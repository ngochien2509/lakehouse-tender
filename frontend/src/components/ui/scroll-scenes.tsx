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

/** Section bay vào vị trí khi cuộn tới: từ sâu (nhỏ + nghiêng + thấp) → chuẩn. */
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
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [110, 0]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [10, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.25, 1]);

  return (
    <MotionConfig reducedMotion="never">
      <div ref={ref} className={className} style={{ perspective: 1200 }}>
        <motion.div
          style={{ scale, y, rotateX, opacity, transformOrigin: "50% 0%" }}
        >
          {children}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
