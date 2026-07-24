/** Phiên đăng nhập HUB — xác thực bảng hub_users trên Supabase qua backend.
 *  Token HMAC của backend được gửi kèm mọi lần xin guest token Superset →
 *  per-chart auth (role/chart_ids chỉnh trực tiếp trên Supabase). */
import { API } from "@/lib/api";

export interface HubUser {
  username: string;
  display_name: string | null;
  role: "admin" | "chuyen_vien";
  chart_ids: number[];
}

export interface HubSession {
  token: string;
  user: HubUser;
}

const KEY = "hub_session";

export function readHubSession(): HubSession | null {
  try {
    const raw = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HubSession) : null;
  } catch {
    return null; // SSR / Safari private — coi như chưa đăng nhập
  }
}

export function saveHubSession(s: HubSession, remember: boolean): void {
  try {
    const json = JSON.stringify(s);
    sessionStorage.setItem(KEY, json);
    sessionStorage.setItem("hub_auth", "1"); // cờ cũ — script E2E/CDP còn dùng
    if (remember) {
      localStorage.setItem(KEY, json);
      localStorage.setItem("hub_auth", "1");
    }
  } catch {
    // storage bị chặn — phiên chỉ sống trong state React
  }
}

export function clearHubSession(): void {
  try {
    for (const st of [sessionStorage, localStorage]) {
      st.removeItem(KEY);
      st.removeItem("hub_auth");
    }
  } catch {
    // storage bị chặn — reload sẽ quay về màn đăng nhập
  }
}

export async function hubLogin(
  username: string,
  password: string,
): Promise<HubSession> {
  const r = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 401) throw new Error("Sai tài khoản hoặc mật khẩu");
  if (!r.ok) throw new Error("Máy chủ xác thực đang lỗi — thử lại sau");
  return r.json();
}
