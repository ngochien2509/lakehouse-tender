import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import ApsPreconnect from "@/components/ApsPreconnect";
import "./globals.css";

/** Trình duyệt nội bộ (Zalo/Messenger…) TIÊM script riêng vào trang — script
 *  Zalo tham chiếu `zaloJSV2` chưa định nghĩa → ReferenceError → overlay dev
 *  Next che luôn màn đăng nhập trên điện thoại (bug 2026-07-24). Stub biến đó
 *  + nuốt error/unhandledrejection phát ra từ script KHÔNG thuộc origin app
 *  (filename rỗng hoặc khác host) ngay ở capture phase. */
const IAB_GUARD = `
window.zaloJSV2 = window.zaloJSV2 || {};
(function () {
  var ours = function (src) {
    return src && src.indexOf(window.location.host) !== -1;
  };
  window.addEventListener('error', function (e) {
    if (!ours(e.filename)) e.stopImmediatePropagation();
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var st = e.reason && e.reason.stack;
    if (st && st.indexOf(window.location.host) === -1)
      e.stopImmediatePropagation();
  }, true);
})();
`;

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-space-grotesk",
});
const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "HUB Tra cứu Đơn giá Đấu thầu",
  description:
    "Dashboard tra cứu suất đầu tư /m² — lakehouse Newtecons × MindX (Supabase → FastAPI → Next.js + Superset 6.1 embedded)",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="vi"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="iab-guard" strategy="beforeInteractive">
          {IAB_GUARD}
        </Script>
        <ApsPreconnect />
        {children}
      </body>
    </html>
  );
}
