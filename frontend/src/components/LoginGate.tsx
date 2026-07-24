"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import AnimatedSignIn, { type SignInValues } from "@/components/ui/animated-sign-in";
import { hubLogin, readHubSession, saveHubSession } from "@/lib/hubAuth";

function subscribeAuth(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readAuthed() {
  return readHubSession() !== null;
}

/** Gate đăng nhập HUB — xác thực THẬT qua backend /api/auth/login
 *  (bảng hub_users trên Supabase, role + chart_ids chỉnh ngay trên đó).
 *  Phiên {token, user} lưu sessionStorage; "Ghi nhớ đăng nhập" thêm
 *  localStorage. Token được SupersetEmbed dùng xin guest token per-user
 *  → mỗi tài khoản chỉ thấy chart được cấp trong dashboard. */
export default function LoginGate({ children }: { children: ReactNode }) {
  const storedAuth = useSyncExternalStore(subscribeAuth, readAuthed, () => false);
  const [sessionAuth, setSessionAuth] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit({ username, password, rememberMe }: SignInValues) {
    setBusy(true);
    setError("");
    try {
      const session = await hubLogin(username.trim(), password);
      saveHubSession(session, rememberMe);
      setSessionAuth(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không kết nối được máy chủ");
    } finally {
      setBusy(false);
    }
  }

  if (storedAuth || sessionAuth) return <>{children}</>;

  return (
    <AnimatedSignIn
      logoSrc="/brand/logo.png"
      title="HUB Tra cứu Đơn giá Đấu thầu"
      subtitle="Đăng nhập để xem dashboard"
      usernameLabel="Tài khoản"
      passwordLabel="Mật khẩu"
      submitLabel="Vào xem dashboard"
      busyLabel="Đang kiểm tra…"
      busy={busy}
      error={error}
      onSubmit={onSubmit}
    />
  );
}
