/** Hex #RRGGBB → rgba(...) — glow/halo neon theo màu miền/dải không cần color-mix.
 *  Input lạ (miền/dải mới chưa map màu) → fallback xám thép, không crash render. */
export function hexToRgba(hex: string | undefined, alpha: number): string {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return `rgba(90, 100, 120, ${alpha})`;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
