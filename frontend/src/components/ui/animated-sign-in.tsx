"use client";

import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff, Sun, Moon } from "lucide-react";

/* lucide-react đã gỡ icon thương hiệu — dùng inline SVG (simple-icons paths). */
const GithubIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);
const XIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);
const LinkedinIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
  </svg>
);

/** Giá trị form trả về qua onSubmit — LoginGate nối với Superset auth. */
export interface SignInValues {
  username: string;
  password: string;
  rememberMe: boolean;
}

interface AnimatedSignInProps {
  title?: string;
  subtitle?: string;
  logoSrc?: string;
  usernameLabel?: string;
  passwordLabel?: string;
  submitLabel?: string;
  busyLabel?: string;
  busy?: boolean;
  error?: string;
  /** Bật validate định dạng email cho ô tài khoản (mặc định tắt — Superset dùng username). */
  validateAsEmail?: boolean;
  /** Social/signup là UI trang trí (chưa nối OAuth) — mặc định ẩn. */
  showSocial?: boolean;
  showSignup?: boolean;
  footer?: ReactNode;
  onSubmit?: (values: SignInValues) => void | Promise<void>;
}

const EMAIL_RE =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

export default function AnimatedSignIn({
  title = "Welcome",
  subtitle = "Please sign in to continue",
  logoSrc,
  usernameLabel = "Email Address",
  passwordLabel = "Password",
  submitLabel = "Sign In",
  busyLabel = "Signing in…",
  busy = false,
  error = "",
  validateAsEmail = false,
  showSocial = false,
  showSignup = false,
  footer,
  onSubmit,
}: AnimatedSignInProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isUserFocused, setIsUserFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [isUserValid, setIsUserValid] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const userRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  const handleUserChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    setIsUserValid(
      !validateAsEmail || !e.target.value || EMAIL_RE.test(e.target.value.toLowerCase())
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Autofill KHÔNG bắn onChange → state rỗng dù ô có chữ; đọc DOM làm nguồn thật
    const u = userRef.current?.value ?? username;
    const p = passRef.current?.value ?? password;
    if (!u || !p || busy) return;
    if (validateAsEmail && !EMAIL_RE.test(u.toLowerCase())) return;
    void onSubmit?.({ username: u, password: p, rememberMe });
  };

  // Mặc định LUÔN NỀN SÁNG (yêu cầu 2026-07-24 — máy LAN bật OS dark làm
  // login tối om). User vẫn đổi tay được bằng nút mặt trăng.

  // Particles nền — vẽ trên canvas phủ toàn màn, đổi màu theo theme.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const setCanvasSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setCanvasSize();
    window.addEventListener("resize", setCanvasSize);

    class Particle {
      x = Math.random() * canvas!.width;
      y = Math.random() * canvas!.height;
      size = Math.random() * 3 + 1;
      speedX = (Math.random() - 0.5) * 0.5;
      speedY = (Math.random() - 0.5) * 0.5;
      color = isDarkMode
        ? `rgba(120, 170, 255, ${Math.random() * 0.25})`
        : `rgba(11, 79, 217, ${Math.random() * 0.2})`;

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas!.width) this.x = 0;
        if (this.x < 0) this.x = canvas!.width;
        if (this.y > canvas!.height) this.y = 0;
        if (this.y < 0) this.y = canvas!.height;
      }

      draw() {
        ctx!.fillStyle = this.color;
        ctx!.beginPath();
        ctx!.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    const particles: Particle[] = [];
    const particleCount = Math.min(
      100,
      Math.floor((canvas.width * canvas.height) / 15000)
    );
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());

    let raf = 0;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.update();
        p.draw();
      }
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", setCanvasSize);
    };
  }, [isDarkMode]);

  return (
    <div className={`login-container ${isDarkMode ? "login-dark" : ""}`}>
      <canvas ref={canvasRef} className="particles-canvas" aria-hidden="true" />

      <button
        type="button"
        className="theme-toggle"
        onClick={() => setIsDarkMode(!isDarkMode)}
        aria-label={isDarkMode ? "Chuyển nền sáng" : "Chuyển nền tối"}
      >
        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="login-card">
        <div className="login-card-inner">
          <div className="login-header">
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoSrc} alt="" className="login-logo" />
            ) : null}
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div
              className={`form-field ${isUserFocused || username ? "active" : ""} ${
                !isUserValid && username ? "invalid" : ""
              }`}
            >
              <input
                ref={userRef}
                type={validateAsEmail ? "email" : "text"}
                id="login-username"
                value={username}
                placeholder=" "
                autoComplete="username"
                onChange={handleUserChange}
                onFocus={() => setIsUserFocused(true)}
                onBlur={() => setIsUserFocused(false)}
                required
              />
              <label htmlFor="login-username">{usernameLabel}</label>
              {!isUserValid && username && (
                <span className="error-message">Email không hợp lệ</span>
              )}
            </div>

            <div
              className={`form-field ${isPasswordFocused || password ? "active" : ""}`}
            >
              <input
                ref={passRef}
                type={showPassword ? "text" : "password"}
                id="login-password"
                value={password}
                placeholder=" "
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setIsPasswordFocused(true)}
                onBlur={() => setIsPasswordFocused(false)}
                required
              />
              <label htmlFor="login-password">{passwordLabel}</label>
              <button
                type="button"
                className="toggle-password"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="form-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={() => setRememberMe(!rememberMe)}
                />
                <span className="checkmark"></span>
                Ghi nhớ đăng nhập
              </label>
            </div>

            {error ? <p className="login-error">{error}</p> : null}

            <button type="submit" className="login-button" disabled={busy}>
              {busy ? busyLabel : submitLabel}
            </button>
          </form>

          {showSocial && (
            <>
              <div className="separator">
                <span>hoặc tiếp tục với</span>
              </div>
              <div className="social-login">
                <button type="button" className="social-button" aria-label="GitHub">
                  <GithubIcon size={18} />
                </button>
                <button type="button" className="social-button" aria-label="X">
                  <XIcon size={18} />
                </button>
                <button type="button" className="social-button" aria-label="LinkedIn">
                  <LinkedinIcon size={18} />
                </button>
              </div>
            </>
          )}

          {showSignup && (
            <p className="signup-prompt">
              Chưa có tài khoản? <a href="#">Đăng ký</a>
            </p>
          )}

          {footer ? <p className="signup-prompt">{footer}</p> : null}
        </div>
      </div>
    </div>
  );
}
