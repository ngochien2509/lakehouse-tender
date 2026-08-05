/** Bus chọn lọc BIM — kênh liên kết 2 chiều giữa dashboard (Kpi4Table /
 *  Superset embed) và BimViewer. Dashboard phát BimFilter → viewer isolate
 *  cấu kiện khớp mã NTC; nút "Hiện tất cả" phát reset. */

export interface BimFilter {
  /** Nhãn hiển thị trên viewer, vd "Kết cấu · Móng" */
  label: string;
  /** Đầu mục đơn giá gốc (group_l1/group_l2 KPI④) — để panel tra đơn giá */
  l1?: string;
  l2?: string;
  /** Lọc NTC_BoMon (T1), vd ["ST"] */
  t1?: string[];
  /** Lọc NTC_CauKien (T4), vd ["PIL","FND"] */
  t4?: string[];
  /** "Khác": loại trừ các T4 đã có đầu mục riêng */
  t4Exclude?: string[];
  /** Lọc đúng 1 mã NTC_Code đầy đủ */
  code?: string;
  /** true = bỏ lọc, hiện toàn bộ model */
  reset?: boolean;
}

type Listener = (f: BimFilter) => void;
const listeners = new Set<Listener>();

export function onBimFilter(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function emitBimFilter(f: BimFilter): void {
  for (const cb of listeners) cb(f);
}
