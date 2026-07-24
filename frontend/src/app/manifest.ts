import type { MetadataRoute } from "next";

/** PWA manifest — điện thoại "Thêm vào màn hình chính" chạy toàn màn hình
 *  như app (không cần build native). Next tự link vào <head>. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HUB Tra cứu Đơn giá Đấu thầu",
    short_name: "HUB Đơn giá",
    description:
      "Suất đầu tư /m² theo loại hình và vùng — đồng bộ từ tầng publish Supabase.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F8FF",
    theme_color: "#0B4FD9",
    icons: [
      { src: "/brand/logo.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/logo.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
