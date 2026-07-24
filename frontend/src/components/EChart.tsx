"use client";
import { useEffect, useRef } from "react";
import * as echarts from "echarts";

import { hubTheme } from "@/lib/theme.hub";

echarts.registerTheme("hub", hubTheme);

// LUÔN animate — quyết định user 2026-07-23 (Windows máy user bật Reduced Motion
// làm mọi hiệu ứng gated prefers-reduced-motion câm lặng; đồng bộ MotionConfig
// reducedMotion="never" của scroll-scenes + shader hero).
const ANIMATE = true;

// Watermark chéo mờ kiểu demo echarts.apache.org/examples ?c=watermark
function watermark() {
  const els = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      els.push({
        type: "text" as const,
        left: `${8 + i * 34}%`, top: `${16 + j * 46}%`,
        rotation: 0.4, silent: true, z: -10,
        style: {
          text: "NEWTECONS", fontSize: 15, fontWeight: 700,
          fill: "rgba(14, 21, 38, 0.05)",
        },
      });
    }
  }
  return els;
}

/** Wrapper chuẩn theo skill superset-echarts-components:
 *  theme hub · ResizeObserver · setOption khi data đổi (KHÔNG remount) · reserve height.
 *  renderer theo handbook canvas-vs-svg: 'canvas' (default) cho data lớn/hiệu ứng blur;
 *  'svg' cho chart tĩnh ít điểm cần nét khi resize/high-DPI (geo map, gauge…). */
export default function EChart({
  option,
  height = 320,
  renderer = "canvas",
  onClick,
  onReady,
}: {
  option: echarts.EChartsOption;
  height?: number;
  renderer?: "canvas" | "svg";
  /** Click vào series item (marker/label) — bind qua ref, không remount chart. */
  onClick?: (params: echarts.ECElementEvent) => void;
  /** Nhận instance sau init — cho chart cần dispatchAction/event riêng (vd axis breaks). */
  onReady?: (chart: ReturnType<typeof echarts.init>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const optionRef = useRef(option);
  const onClickRef = useRef(onClick);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    optionRef.current = option;
    onClickRef.current = onClick;
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    const el = ref.current!;
    const chart = echarts.init(el, "hub", { renderer });
    chart.setOption({
      animation: ANIMATE,
      graphic: watermark(),
      ...optionRef.current,
    });
    chart.on("click", (params) => onClickRef.current?.(params));
    onReadyRef.current?.(chart);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [renderer]);

  useEffect(() => {
    const chart = echarts.getInstanceByDom(ref.current!);
    chart?.setOption({ animation: ANIMATE, graphic: watermark(), ...option });
  }, [option]);

  return <div ref={ref} style={{ height }} />;
}
