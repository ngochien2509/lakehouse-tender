"use client";

import { RefObject, useEffect, useId, useState } from "react";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

export interface AnimatedBeamProps {
  className?: string;
  /* React 19: useRef<T>(null) trả RefObject<T | null> nên props phải nhận null */
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  pathColor?: string;
  pathWidth?: number;
  pathOpacity?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
  delay?: number;
  duration?: number;
  /* Nghỉ giữa 2 vòng lặp pulse — dùng để dàn nhịp relay tuần tự nhiều beam */
  repeatDelay?: number;
  startXOffset?: number;
  startYOffset?: number;
  endXOffset?: number;
  endYOffset?: number;
}

export const AnimatedBeam: React.FC<AnimatedBeamProps> = ({
  className,
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false, // Include the reverse prop
  duration = Math.random() * 3 + 4,
  delay = 0,
  repeatDelay = 0,
  pathColor = "gray",
  pathWidth = 2,
  pathOpacity = 0.2,
  gradientStartColor = "#ffaa40",
  gradientStopColor = "#9c40ff",
  startXOffset = 0,
  startYOffset = 0,
  endXOffset = 0,
  endYOffset = 0,
}) => {
  const id = useId();
  const [pathD, setPathD] = useState("");
  const [svgDimensions, setSvgDimensions] = useState({ width: 0, height: 0 });
  const [coords, setCoords] = useState({ sx: 0, sy: 0, ex: 0, ey: 0 });

  /* Gradient bám theo vector start→end của từng beam (thay vì quét ngang toàn khung
     như bản gốc Magic UI) — nhờ vậy neon chạy đúng hướng cả trên đường chéo/đứng. */
  const dx = coords.ex - coords.sx;
  const dy = coords.ey - coords.sy;
  const atX = (t: number) => `${coords.sx + dx * t}`;
  const atY = (t: number) => `${coords.sy + dy * t}`;
  const gradientCoordinates = reverse
    ? {
        x1: [atX(0.9), atX(-0.1)],
        x2: [atX(1), atX(0)],
        y1: [atY(0.9), atY(-0.1)],
        y2: [atY(1), atY(0)],
      }
    : {
        x1: [atX(0.1), atX(1.1)],
        x2: [atX(0), atX(1)],
        y1: [atY(0.1), atY(1.1)],
        y2: [atY(0), atY(1)],
      };

  useEffect(() => {
    const updatePath = () => {
      if (containerRef.current && fromRef.current && toRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        const rectA = fromRef.current.getBoundingClientRect();
        const rectB = toRef.current.getBoundingClientRect();

        const svgWidth = containerRect.width;
        const svgHeight = containerRect.height;
        setSvgDimensions({ width: svgWidth, height: svgHeight });

        const startX =
          rectA.left - containerRect.left + rectA.width / 2 + startXOffset;
        const startY =
          rectA.top - containerRect.top + rectA.height / 2 + startYOffset;
        const endX =
          rectB.left - containerRect.left + rectB.width / 2 + endXOffset;
        const endY =
          rectB.top - containerRect.top + rectB.height / 2 + endYOffset;
        setCoords({ sx: startX, sy: startY, ex: endX, ey: endY });

        const controlY = startY - curvature;
        const d = `M ${startX},${startY} Q ${
          (startX + endX) / 2
        },${controlY} ${endX},${endY}`;
        setPathD(d);
      }
    };

    // Initialize ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      updatePath();
    });

    // Observe the container element
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    // Call the updatePath initially to set the initial path
    updatePath();

    // Clean up the observer on component unmount
    return () => {
      resizeObserver.disconnect();
    };
  }, [
    containerRef,
    fromRef,
    toRef,
    curvature,
    startXOffset,
    startYOffset,
    endXOffset,
    endYOffset,
  ]);

  return (
    <svg
      fill="none"
      width={svgDimensions.width}
      height={svgDimensions.height}
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        "pointer-events-none absolute left-0 top-0 transform-gpu stroke-2",
        className,
      )}
      viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`}
    >
      <path
        d={pathD}
        stroke={pathColor}
        strokeWidth={pathWidth}
        strokeOpacity={pathOpacity}
        strokeLinecap="round"
      />
      {/* Lớp glow — cùng gradient, nét to + gaussian blur → pulse phát sáng
          loang ra như dòng điện truyền trong dây */}
      <path
        d={pathD}
        strokeWidth={pathWidth * 4}
        stroke={`url(#${id})`}
        strokeOpacity="0.55"
        strokeLinecap="round"
        filter={`url(#${id}-glow)`}
      />
      <path
        d={pathD}
        strokeWidth={pathWidth}
        stroke={`url(#${id})`}
        strokeOpacity="1"
        strokeLinecap="round"
      />
      <defs>
        <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation={pathWidth * 2.5} />
        </filter>
        <motion.linearGradient
          /* key theo coords: khi tọa độ thật được đo xong (hoặc resize) thì
             remount gradient → animation LUÔN restart với keyframes đúng.
             Không có key này, framer giữ animation cũ từ lúc coords còn 0
             (gradient vector zero-length → pulse trong suốt, line thành màu trơn) */
          key={`${coords.sx}-${coords.sy}-${coords.ex}-${coords.ey}-${reverse}`}
          className="transform-gpu"
          id={id}
          gradientUnits={"userSpaceOnUse"}
          initial={{
            x1: "0",
            x2: "0",
            y1: "0",
            y2: "0",
          }}
          animate={{
            x1: gradientCoordinates.x1,
            x2: gradientCoordinates.x2,
            y1: gradientCoordinates.y1,
            y2: gradientCoordinates.y2,
          }}
          transition={{
            delay,
            duration,
            ease: [0.16, 1, 0.3, 1], // https://easings.net/#easeOutExpo
            repeat: Infinity,
            repeatDelay,
          }}
        >
          {/* Đầu pulse TRẮNG NÓNG như tia điện, đuôi chuyển màu gradient rồi tắt dần */}
          <stop stopColor="#ffffff" stopOpacity="0"></stop>
          <stop offset="2.5%" stopColor="#ffffff"></stop>
          <stop offset="12%" stopColor={gradientStartColor}></stop>
          <stop offset="32.5%" stopColor={gradientStopColor}></stop>
          <stop
            offset="100%"
            stopColor={gradientStopColor}
            stopOpacity="0"
          ></stop>
        </motion.linearGradient>
      </defs>
    </svg>
  );
};
