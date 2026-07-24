"use client";
import { useEffect, useRef } from "react";

/* Nền blob blur chuyển động (rAF thuần, không lib). Màu/kích thước đặt ở
   globals.css (.blob-wrapper / .blob-1..3) theo design tokens v3. */
const AnimatedBackground = () => {
  const blur1Ref = useRef<HTMLDivElement>(null);
  const blur2Ref = useRef<HTMLDivElement>(null);
  const blur3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const blurElements = [blur1Ref.current, blur2Ref.current, blur3Ref.current]
      .filter((el): el is HTMLDivElement => el !== null);

    let stopped = false;
    const rafIds = new Set<number>();
    const timerIds = new Set<number>();
    const raf = (cb: FrameRequestCallback) => {
      const id = requestAnimationFrame((t) => { rafIds.delete(id); cb(t); });
      rafIds.add(id);
    };
    const later = (cb: () => void) => {
      const id = window.setTimeout(() => { timerIds.delete(id); cb(); }, 0);
      timerIds.add(id);
    };

    const randomX = (direction = 1) => (Math.random() * 800 - 400) * direction;
    const randomY = (direction = 1) => (Math.random() * 400 - 200) * direction;
    const randomTime = () => Math.random() * 6 + 6;
    const randomTime2 = () => Math.random() * 1 + 5;
    const randomAngle = (direction = 1) => (Math.random() * 180 - 30) * direction;
    const easeInOut = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2;

    blurElements.forEach((blur) => {
      blur.style.transform =
        `translate(${randomX(-1)}px, ${randomX(1)}px) rotate(${randomAngle(-1)}deg)`;
    });

    const rotate = (target: HTMLElement, direction: number) => {
      const duration = randomTime2() * 1000;
      const angle = randomAngle(direction);
      const startTime = performance.now();
      const startAngle =
        parseFloat(target.style.transform.split("rotate(")[1]?.split("deg")[0] || "0");

      const animateRotation = (timestamp: number) => {
        if (stopped) return;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const currentAngle = startAngle + (angle - startAngle) * easeInOut(progress);

        const translateMatch = target.style.transform.match(/translate\((.*?),(.*?)\)/);
        const translateX = translateMatch ? translateMatch[1] : "0px";
        const translateY = translateMatch ? translateMatch[2] : "0px";
        target.style.transform =
          `translate(${translateX}, ${translateY}) rotate(${currentAngle}deg)`;

        if (progress < 1) raf(animateRotation);
        else later(() => rotate(target, direction * -1));
      };
      raf(animateRotation);
    };

    const moveX = (target: HTMLElement, direction: number) => {
      const duration = randomTime() * 1000;
      const targetX = randomX(direction);
      const startTime = performance.now();
      const startMatch = target.style.transform.match(/translate\((.*?),(.*?)\)/);
      const startX = parseFloat(startMatch ? startMatch[1] : "0");
      const currentY = startMatch ? startMatch[2] : "0px";

      const animateX = (timestamp: number) => {
        if (stopped) return;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const currentX = startX + (targetX - startX) * easeInOut(progress);

        const rotateMatch = target.style.transform.match(/rotate\((.*?)deg\)/);
        const rotation = rotateMatch ? rotateMatch[1] : "0";
        target.style.transform =
          `translate(${currentX}px, ${currentY}) rotate(${rotation}deg)`;

        if (progress < 1) raf(animateX);
        else later(() => moveX(target, direction * -1));
      };
      raf(animateX);
    };

    const moveY = (target: HTMLElement, direction: number) => {
      const duration = randomTime() * 1000;
      const targetY = randomY(direction);
      const startTime = performance.now();
      const startMatch = target.style.transform.match(/translate\((.*?),(.*?)\)/);
      const currentX = startMatch ? startMatch[1] : "0px";
      const startY = parseFloat(startMatch ? startMatch[2] : "0");

      const animateY = (timestamp: number) => {
        if (stopped) return;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const currentY = startY + (targetY - startY) * easeInOut(progress);

        const rotateMatch = target.style.transform.match(/rotate\((.*?)deg\)/);
        const rotation = rotateMatch ? rotateMatch[1] : "0";
        target.style.transform =
          `translate(${currentX}, ${currentY}px) rotate(${rotation}deg)`;

        if (progress < 1) raf(animateY);
        else later(() => moveY(target, direction * -1));
      };
      raf(animateY);
    };

    blurElements.forEach((blur) => {
      moveX(blur, 1);
      moveY(blur, -1);
      rotate(blur, 1);
    });

    return () => {
      stopped = true;
      rafIds.forEach((id) => cancelAnimationFrame(id));
      timerIds.forEach((id) => clearTimeout(id));
    };
  }, []);

  return (
    <section aria-hidden className="blob-wrapper">
      <div ref={blur1Ref} className="blob blob-1" />
      <div ref={blur2Ref} className="blob blob-2" />
      <div ref={blur3Ref} className="blob blob-3" />
    </section>
  );
};

export { AnimatedBackground };
