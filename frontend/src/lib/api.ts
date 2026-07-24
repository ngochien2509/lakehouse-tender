/** API host bám theo hostname trình duyệt — mở bằng localhost hay IP LAN
 *  (http://192.168.x.x:3000) đều gọi đúng FastAPI :8000 cùng máy chủ. */
const apiHost =
  typeof window === "undefined" ? "localhost" : window.location.hostname;
export const API = process.env.NEXT_PUBLIC_API_URL ?? `http://${apiHost}:8000`;

export interface Kpi1Row { thu_tu: number; region: string; so_du_an: number }
export interface Kpi2Row {
  band_key: number; band_label: string; building_type: string;
  region: string; so_du_an: number;
}
export interface Kpi3Row {
  project_id: string; project_name: string; building_type: string;
  region: string; year: number | null; don_gia_m2: number;
  band_label: string | null; chieu: "CAO" | "THẤP"; hang: number;
}
export interface Kpi4Row {
  thu_tu: number; group_l1: string; group_l2: string; is_required: boolean;
  building_type: string; don_gia_m2: number | null;
}
export interface KpiResponse<T> {
  kpi: number; rows: T[]; published_at: string | null; data_status: string;
}
export interface MediaPrompt {
  kind: string; prompt: string;
  data_snapshot: Record<string, number>;
  published_at: string | null; data_status: string;
}
export interface KpiFilters {
  building_type?: string;
  region?: string;
}

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${API}${path}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`${path} → ${r.status}`);
  return r.json();
}

export function fetchKpi<T>(n: number, filters: KpiFilters = {}) {
  const qs = new URLSearchParams();
  if (filters.building_type) qs.set("building_type", filters.building_type);
  if (filters.region) qs.set("region", filters.region);
  const suffix = qs.size ? `?${qs}` : "";
  return get<KpiResponse<T>>(`/api/kpi/${n}${suffix}`);
}
export const fetchPublishedAt = () =>
  get<{ published_at: string | null; data_status: string }>("/api/published-at");
export const fetchMediaPrompt = (kind: "image" | "video") =>
  get<MediaPrompt>(`/api/media/prompt-preview?kind=${kind}`);
export const fetchGuestToken = () =>
  get<{ token: string; superset_url: string; dashboard_uuid: string }>(
    "/api/superset/guest-token",
  );
