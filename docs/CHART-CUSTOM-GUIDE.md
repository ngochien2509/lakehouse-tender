# Hướng dẫn Custom Chart Newtecons — HUB & Superset

> Tài liệu cho người dùng/dev. Phần quy trình chi tiết cho AI agent nằm ở
> `.claude/skills/superset-echarts-components/` và `.claude/skills/superset-plugin/`.

## 1. Bức tranh tổng — chart Newtecons sống ở 3 nơi

| Nơi | Công nghệ | Điểm mạnh | Khi nào dùng |
|---|---|---|---|
| **HUB** (`frontend/`, :3000) | Next.js + ECharts 6, theme `hub` + watermark NEWTECONS | Đẹp nhất, đủ hiệu ứng (gradient, axis breaks, hover glow, elasticOut, tooltip giàu) | Chart trang chủ, hiệu ứng cao |
| **Superset Explore/Dashboard** (:8088) | Superset 6.1, custom 3 mức | Người dùng cuối tự khám phá, RBAC, embed | Dashboard nghiệp vụ |
| **Plugin Superset** (`FrontEnd - Superset/plugin-chart-newtecons-barbreaks/`) | viz_type riêng `newtecons_barbreaks` | Chart hiệu ứng ĐẦY ĐỦ ngay trong Explore | Khi Superset cần chart mà Explore chuẩn không làm được |

## 2. Cách yêu cầu (nói với Claude — quy trình có sẵn, không cần giải thích lại)

Ví dụ câu lệnh mẫu:

- "Lấy demo `bar-race` trên echarts.apache.org làm component HUB" → component mới trong
  `frontend/src/components/charts/`, tham số hóa props, theme hub, nối data Superset/FastAPI.
- "Custom chart ② trong Superset: đổi màu / đổi trục / sort lại" → sửa qua API (mức 1), thấy ngay.
- "Table Superset xấu, làm đẹp" → dashboard CSS `NEWTECONS-POLISH` (mức 1).
- "Thêm watermark/animation cho mọi chart Superset" → theme overrides (mức 2, restart 10s).
- "Đưa demo `sankey-energy` vào Superset thành viz_type mới" → nhân bản pipeline plugin (mức 3).

Nguồn demo: `https://echarts.apache.org/examples` — id demo = tham số `c=` trên URL editor;
source gốc mọi demo: `https://echarts.apache.org/examples/examples/ts/<id>.ts`.

## 3. Ba mức custom Superset (tóm tắt — chi tiết trong skill `superset-plugin`)

1. **API, ăn ngay** — sửa chart/params (= màn Edit chart), `label_colors` (màu series),
   layout, dashboard `css` (đẹp table). Script mẫu: `FrontEnd - Superset/*.py`.
2. **Code config → restart 10s** — `superset_config.py` → `THEME_DEFAULT.token.
   echartsOptionsOverrides(ByChartType)`: watermark, elasticOut, `yAxis.minInterval`,
   `barMaxWidth`. KHÔNG đổi được màu/gradient series ở mức này.
3. **Custom viz plugin** — build `superset-frontend` 6.1.0 từ source + plugin in-tree:
   - Source plugin: `FrontEnd - Superset/plugin-chart-newtecons-barbreaks/`
   - Build: `FrontEnd - Superset/build-plugin.ps1` (docker node:22, log `build-plugin.log`)
   - Deploy: `FrontEnd - Superset/deploy-plugin.ps1` (Dockerfile COPY assets → compose build/up)
   - Tạo chart: `python FrontEnd - Superset/create_barbreaks_chart.py`

## 4. Quy tắc thẩm mỹ (mặc định, không cần nhắc)

- Palette HUB: `#0B4FD9 #0E9FD8 #E09C00 #0EAA6E …` (`frontend/src/lib/theme.hub.ts`,
  đã validate colorblind-safe). Màu theo entity cố định, không xoay vòng.
- Watermark NEWTECONS chìm mọi chart. Motion `elasticOut` đồng bộ HUB ↔ Superset.
- Table: header `#EAF1FE`/chữ `#08306B`/underline `#0B4FD9`, sọc chẵn, tabular-nums.
- Mọi thay đổi verify bằng screenshot (chrome-headless-shell, chạy 2 lần) trước khi báo xong.

## 5. File map nhanh

```
frontend/src/components/EChart.tsx            wrapper theme hub + watermark + onReady
frontend/src/components/charts/BarBreaks.tsx  component mẫu chuẩn (bar-breaks-simple)
frontend/src/lib/theme.hub.ts                 palette + theme tokens
frontend/src/app/charts-lab/page.tsx          sân thử component (2 cấu hình)
FrontEnd - Superset/superset_config.py        theme overrides mức 2
FrontEnd - Superset/plugin-chart-newtecons-barbreaks/   plugin mức 3 (source of truth)
FrontEnd - Superset/{build,deploy}-plugin.ps1 pipeline build/deploy plugin
.claude/skills/superset-echarts-components/   skill: demo ECharts → component
.claude/skills/superset-plugin/               skill: 3 mức + bài học đã-thử-và-vỡ
```
