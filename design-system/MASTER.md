# Design System — Lakehouse HUB (MASTER · Source of Truth)

> Sinh theo workflow ui-ux-pro-max Step 1+2 (2026-07-23). Mọi page tuân theo file này;
> override riêng đặt tại `design-system/pages/<page>.md` (page file thắng Master).

## 1. Product Pattern

- **Loại:** Centralized Management HUB — analytics/BI console nhúng Superset 6.1 + ECharts custom.
- **Người dùng:** kỹ sư/QS nội bộ Newtecons, dùng hằng ngày, màn hình lớn (1440px+), cần mật độ thông tin cao nhưng không rối.
- **Ưu tiên:** đọc số nhanh → hierarchy số liệu > trang trí. Hiệu ứng chỉ phục vụ định hướng chú ý.

## 2. Style — "Glass Bento Console" (dark-first)

- **Layout:** Modular Bento Grid — CSS Grid 12 cột, gap 16px, card span linh hoạt (1×1, 2×1, 2×2). KHÔNG masonry, KHÔNG layout template 3-cột đều nhau (anti-generic, gemini-king-mode).
- **Glassmorphism kỷ luật:** chỉ áp cho card/panel nổi trên nền — `bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] rounded-2xl`. Tối đa 2 lớp glass chồng nhau; nội dung chart KHÔNG đặt trên glass mờ 2 lớp (repaint cost).
- **Asymmetry có chủ đích:** 1 hero-metric card lớn lệch trái, các card vệ tinh nhỏ hơn — không lưới đều tăm tắp.

## 3. Color Tokens — CHỦ ĐẠO XANH DƯƠNG (guideline user 2026-07-23)

> Nguồn: bảng phối màu user cung cấp — 5 mốc: `#0B4FD9` (electric royal), `#0D518C` (deep ocean),
> `#41C0F2` (sky cyan), `#5C6795` (slate indigo), `#08428C` (classic deep blue).
> Tinh thần reference: dark cinematic sản phẩm (0B4FD9/0D518C trên nền gần đen) + light futuristic
> (41C0F2 trên trắng). HUB dark-first, nền ngả xanh-đen thay vì xám thuần.

### Dark (default)
| Token | Giá trị | Nguồn/Dùng cho |
|---|---|---|
| `--bg-base` | `#080D1A` | nền app — xanh-đen (không xám thuần) |
| `--bg-raised` | `#0C1428` | sidebar/topbar |
| `--surface-glass` | `rgba(65,192,242,0.05)` + blur 24px | bento card — glass phớt xanh |
| `--border-glass` | `rgba(92,103,149,0.25)` | viền card (từ #5C6795) |
| `--primary` | `#0B4FD9` | CTA, active nav, focus ring |
| `--primary-deep` | `#08428C` | gradient anchor, pressed state, nền hero |
| `--accent-data` | `#41C0F2` | số KPI highlight, sparkline, hover |
| `--accent-ocean` | `#0D518C` | panel nhấn, stage sản phẩm, band nền chart |
| `--muted-ink` | `#5C6795` | text muted, chip phụ, viền input |
| `--success` | `#34D399` | trạng thái đạt (giữ semantic) |
| `--warning` | `#FBBF24` | cảnh báo — điểm nhấn ấm DUY NHẤT trên nền xanh |
| `--danger` | `#F87171` | lỗi/vượt ngưỡng |
| `--text-primary` | `#F2F6FC` | heading, số KPI (trắng ngả xanh) |
| `--text-muted` | `#9AA6C4` | label, chú thích (đủ 4.5:1 trên bg-base) |

Gradient hero chuẩn: `linear-gradient(135deg, #08428C → #0B4FD9)`; glow nhấn: `#41C0F2` alpha 20%.

### Light mode (theo reference #41C0F2 — futuristic trắng-xanh)
- Nền `#F4F8FD`, card `bg-white/85+`, border `#D6E4F5`.
- Primary giữ `#0B4FD9`; text body `#0E1A33`, muted tối thiểu `#46536F`. Contrast ≥ 4.5:1.
- `#41C0F2` chỉ làm accent đồ họa/hover trên nền trắng — KHÔNG làm màu chữ (contrast thấp).

### Chart series palette (blue-led, vẫn phân biệt được — ECharts theme `hub` + Superset THEME)
`#0B4FD9 → #41C0F2 → #5C6795 → #FBBF24 → #34D399 → #0D518C → #F472B6 → #9AA6C4`

### Sequential scale (heatmap KPI② band × loại hình)
`#0A1A38 → #08428C → #0B4FD9 → #41C0F2` (thấp → cao)

## 4. Typography

| Vai trò | Font | Ghi chú |
|---|---|---|
| Heading / KPI số lớn | **Space Grotesk** | 600–700, tracking-tight; KPI dùng tabular-nums |
| Body / UI | **Inter** | 400/500, ≥16px, line-height 1.5–1.6 |
| Số liệu bảng / code | **JetBrains Mono** | tabular-nums cho cột số |

Scale: 12 / 14 / 16 / 20 / 28 / 40 / 56. KPI hero 40–56px.

## 5. Motion (Framer Motion)

- Micro-interaction 150–300ms, `ease-out`. Card hover: đổi `border-color` + shadow glow nhẹ — **KHÔNG scale** (layout shift).
- Page/section enter: stagger 40ms/card, translateY 8px + fade. Chỉ `transform`/`opacity`.
- Số KPI: count-up 400ms lần đầu vào viewport, 1 lần duy nhất.
- Tôn trọng `prefers-reduced-motion` → tắt count-up + stagger.

## 6. Iconography & chi tiết

- Icon: **Lucide** SVG, viewBox 24, `w-5 h-5` (nav) / `w-4 h-4` (inline). CẤM emoji làm icon.
- Mọi element click được: `cursor-pointer` + hover feedback + focus ring (`ring-2` màu `--primary` #0B4FD9 alpha 60%).
- Z-index scale: 10 (card float) / 20 (topbar) / 30 (drawer) / 50 (modal-toast).
- Navbar float: `top-4 left-4 right-4`, content chừa padding tương ứng.

## 7. Data-viz rules

- ECharts: theme JSON dùng đúng tokens mục 3; grid trong suốt để nền glass hiện qua; tooltip nền `#0F172A/95` border glass.
- Superset embed: iframe bọc trong bento card cùng radius/viền; ẩn header Superset (embedded mode); đồng bộ theme qua Superset 6.1 THEME (brandAppName token) + CSS template.
- Mỗi chart: 1 câu insight ngắn bên trên (không chỉ vẽ); bảng data thay thế cho a11y khi cần.
- Skeleton (không spinner) khi chờ dữ liệu; reserve chiều cao chart tránh content jumping.

## 8. Anti-patterns (CẤM)

- Purple-black gradient tràn trang kiểu "AI slop"; glow neon mọi nơi.
- Glass chồng glass >2 lớp; blur trên vùng scroll dài (perf).
- Emoji icon; hover scale gây shift; spinner toàn trang.
- Layout 3 cột đều + hero căn giữa mặc định (template-look).
- Light mode chữ xám nhạt (< slate-600) trên nền trắng.
