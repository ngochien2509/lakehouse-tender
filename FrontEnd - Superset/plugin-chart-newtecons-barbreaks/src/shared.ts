/** Helpers dùng chung cho bộ viz Newtecons (pie/finance/minibars). */
export const HUB_SERIES = [
  '#0B4FD9', '#0E9FD8', '#E09C00', '#0EAA6E',
  '#5C6795', '#08428C', '#D9538C', '#8A93A6',
];

export function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  // eslint-disable-next-line no-bitwise
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function barGradient(c: string) {
  return {
    type: 'linear' as const,
    x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [
      { offset: 0, color: c },
      { offset: 1, color: hexToRgba(c, 0.45) },
    ],
  };
}

/** Tên cột trong data rows: string giữ nguyên; adhoc column object → label. */
export function colName(c: unknown): string {
  if (typeof c === 'string') return c;
  const o = c as { label?: string; sqlExpression?: string } | null;
  return o?.label ?? o?.sqlExpression ?? '';
}

/** Watermark NEWTECONS lát nghiêng toàn chart — port demo `watermark`
 *  (canvas pattern xoay, nền trong suốt nên không che card). */
export function watermarkPattern():
  | { image: HTMLCanvasElement; repeat: 'repeat' }
  | undefined {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 130;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.globalAlpha = 0.055;
  ctx.font = "600 14px 'Space Grotesk', 'Inter', sans-serif";
  ctx.fillStyle = '#0E1526';
  ctx.translate(90, 65);
  ctx.rotate(-Math.PI / 6);
  ctx.textAlign = 'center';
  ctx.fillText('NEWTECONS', 0, 0);
  return { image: canvas, repeat: 'repeat' };
}

export const CORNER_MARK = {
  type: 'text' as const,
  right: 16,
  bottom: 8,
  z: 100,
  silent: true,
  style: {
    text: 'NEWTECONS',
    font: "600 14px 'Space Grotesk', 'Inter', sans-serif",
    fill: 'rgba(15, 23, 42, 0.10)',
  },
};
