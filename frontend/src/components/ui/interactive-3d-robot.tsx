'use client';

import { Suspense, lazy } from 'react';
import type { Application } from '@splinetool/runtime';
const Spline = lazy(() => import('@splinetool/react-spline'));

interface InteractiveRobotSplineProps {
  scene: string;
  className?: string;
}

/** Dọn scene sau load:
 *  - setBackgroundColor alpha-0 → canvas WebGL (context alpha:true) trong suốt,
 *    robot nổi thẳng trên nebula hero; rgb dự phòng #101644 (navy nebula) phòng
 *    khi runtime bỏ qua kênh alpha thì nền vẫn gần màu hero.
 *  - pipeline.setWatermark(null) tắt logo "Built with Spline" — logo là texture
 *    vẽ TRONG canvas (logoOverlayPass), CSS không ẩn được.
 *  - retry vài nhịp vì watermark texture được set async sau khi scene init. */
function cleanSplineScene(app: Application) {
  const internals = app as unknown as {
    setBackgroundColor?: (color: string) => void;
    _renderer?: { pipeline?: { setWatermark?: (texture: null) => void } };
  };
  const clean = () => {
    try {
      internals.setBackgroundColor?.('rgba(16, 22, 68, 0)');
    } catch { /* scene chưa sẵn sàng — lần retry sau xử lý */ }
    try {
      internals._renderer?.pipeline?.setWatermark?.(null);
    } catch { /* private API — bản runtime khác có thể đổi tên */ }
  };
  clean();
  [300, 1000, 2500].forEach((ms) => setTimeout(clean, ms));
}

export function InteractiveRobotSpline({ scene, className }: InteractiveRobotSplineProps) {
  return (
    <Suspense
      fallback={
        <div className={`w-full h-full flex items-center justify-center bg-transparent text-white ${className}`}>
          <svg className="animate-spin h-5 w-5 text-white mr-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l2-2.647z"></path>
          </svg>
        </div>
      }
    >
      <Spline
        scene={scene}
        className={className}
        onLoad={cleanSplineScene}
      />
    </Suspense>
  );
}
