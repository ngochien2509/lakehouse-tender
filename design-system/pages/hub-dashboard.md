# Page Override — hub-dashboard

> Kế thừa `design-system/MASTER.md`; các mục dưới đây GHI ĐÈ Master cho trang HUB chính.

## Layout Bento cụ thể (grid 12 cột, desktop 1440px)

> Nội dung 4 thành phần THEO HỢP ĐỒNG `AgentPrompts/DATA-CONTRACT-DASHBOARD.md` §5
> (dashboard "Tra cứu Đơn giá Đấu thầu" — 4 chỉ số bất biến, data từ `/api/kpi/1..4`).

```
┌─────────────────────┬──────────┬──────────────┐
│ ① Bản đồ VN 3 vùng  │ ① tiles  │ ① tiles      │  map ECharts (morph map↔bar)
│    số dự án (6×2)   │ Bắc/Trung│ Nam + tổng   │  + 3 stat tiles
├─────────────────────┼──────────┴──────────────┤
│ ② Phân bổ band      │ ③ Top CAO/THẤP theo     │  ② heatmap band×loại hình
│    đơn giá/m² (6×2) │    loại hình (6×2)      │  ③ bar ngang 2 chiều
├─────────────────────┴─────────────────────────┤
│ ④ Bảng TB đơn giá/m² theo đầu mục lớn (12×2)  │  7 dòng bắt buộc + "Khác" mờ
├───────────────────────────────┬───────────────┤
│ Superset embed (8×3)          │ 🎬 Media      │  embed filter sync ·
│ "Tra cứu đơn giá đấu thầu"    │ Studio (4×3)  │  MEDIA-STUDIO-SPEC.md §4
└───────────────────────────────┴───────────────┘
```

- Mobile (<768px): stack 1 cột, hero KPI trước, Superset embed thu thành card có nút "Mở toàn màn hình".
- Sidebar trái 64px icon-only (Lucide), expand 240px on hover — glass raised `--bg-raised`.

## Riêng trang này

- Superset embed card: KHÔNG blur phía sau iframe (double-blur làm mờ chart) — nền đặc `#0F172A`, chỉ viền + radius theo Master.
- ECharts hero sparkline: gradient fill từ `--accent-data` 35% → 0%, line width 2.
- Auto-refresh dữ liệu 60s — dùng cross-fade opacity 200ms, KHÔNG remount chart (Superset 6.1 đã hỗ trợ refresh không flicker, giữ nguyên hành vi đó).
- Filter bar dính top (z-20): chip filter đồng bộ 2 chiều với native filter của dashboard Superset qua embedded-sdk `urlParams`.
