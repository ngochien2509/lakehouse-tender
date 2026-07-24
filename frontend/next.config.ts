import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Mở HUB qua LAN (http://192.168.100.23:3000): Next dev CHẶN cross-origin
  // request /_next/* → trang hiện HTML nhưng React KHÔNG hydrate (nút chết,
  // login không chạy). Phải khai origin LAN ở đây.
  // LƯU Ý: wildcard chỉ khớp 1 CẤP — "*.ts.net" KHÔNG khớp
  // bim02.tail2d2fb4.ts.net (2 cấp) → phải khai wildcard theo tailnet
  allowedDevOrigins: [
    "192.168.100.23",
    "100.78.215.48",
    "bim02.tail2d2fb4.ts.net",
    "*.tail2d2fb4.ts.net",
  ],
};

export default nextConfig;
