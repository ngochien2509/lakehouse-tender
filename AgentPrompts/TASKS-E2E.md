# TASKS E2E — HUB Tra cứu Đơn giá (2026-07-23)

> Chuyển từ ROADMAP GATE 4. Mỗi task: ít file, test độc lập, có acceptance criteria (AC).
> Ràng buộc phát hiện khi lập task: (a) Superset chưa nối được Supabase (thiếu DB password —
> publishable key không dùng cho JDBC) → embed card = placeholder cấu hình được; (b) OAuth
> Higgsfield sống trong Claude Code session, backend không có token → generate thật chạy qua
> MCP trong phiên Claude, backend chỉ build prompt (đúng approval-gate của MEDIA-STUDIO-SPEC).

## Backend (FastAPI, port 8000, thư mục backend/)

### BE-1 Scaffold + config
Files: `backend/requirements.txt`, `backend/.env`, `backend/app/{__init__,config,main}.py`
AC: `uvicorn app.main:app` chạy; `GET /api/health` → 200 JSON; CORS chỉ cho FRONTEND_ORIGIN.

### BE-2 Supabase client + KPI service (logic v_kpi1..4 + gate in-code)
Files: `backend/app/{supabase_client,kpi_service}.py`, `backend/tests/fixtures/*.json`, `backend/tests/test_kpi_service.py`
AC (pytest, fixture = data THẬT đã tải 2026-07-23):
- kpi1 LUÔN đúng 3 dòng thứ tự Bắc/Trung/Nam; với fixture: 2/0/3; Σ=5
- kpi2 full lưới 4 band × 3 vùng × 2 loại hình = 24 dòng; Σ so_du_an = 5
- kpi3: mỗi loại hình có ≥1 dòng CAO và ≥1 THẤP; hang ≤ 5
- kpi4: đúng 7 dòng required × 2 loại hình; cặp NA/NA bị loại; "Khác" is_required=false
- gate: 7 check, fixture → 6 PASS + publish_tuoi_24h tùy thời điểm (mock now)

### BE-3 Routes KPI + health
Files: `backend/app/routes_kpi.py`, `backend/tests/test_routes.py`
AC: `/api/kpi/1..4` KHÔNG BAO GIỜ 404/500 — Supabase down → scaffold đủ dòng (0/NULL) +
header `X-Data-Status: degraded`; `/api/health` gồm supabase/superset status + published_at + gate.

### BE-4 Superset guest-token + Media prompt
Files: `backend/app/{routes_superset,routes_media}.py`
AC: `/api/superset/guest-token` — chưa cấu hình SUPERSET_DASHBOARD_ID → 503 JSON lý do rõ;
`/api/media/prompt-preview?kind=image|video` → prompt chứa SỐ THẬT (n_bac=2, n_trung=0, n_nam=3,
dgm2 4.29–7.19); `/api/media/generate` → 501 + hướng dẫn chạy qua MCP.

## Frontend (Next.js 15 + Tailwind + ECharts, port 3000, thư mục frontend/)

### FE-1 Scaffold + design tokens
Files: create-next-app + `src/app/globals.css` (tokens MASTER §3 blue), `src/app/layout.tsx` (fonts)
AC: `npm run dev` render shell nền `#080D1A`, fonts Space Grotesk/Inter/JetBrains Mono.

### FE-2 API client + hooks
Files: `src/lib/api.ts`, `src/lib/useKpi.ts`
AC: `tsc` pass; hook poll published_at 60s, refetch khi đổi.

### FE-3 ECharts theme + 4 KPI components + bento page
Files: `src/lib/theme.hub.ts`, `src/components/{Kpi1Regions,Kpi2Heatmap,Kpi3TopBars,Kpi4Table,BentoCard}.tsx`, `src/app/page.tsx`
AC: 4 thành phần render số thật qua backend; API degraded → scaffold 0/NULL vẫn đủ dòng,
KHÔNG ẩn card; theme xanh đúng tokens; hover không layout-shift; KPI① có tiles + bar
(map VN = nâng cấp vòng sau, ghi chú trong code).

### FE-4 Media Studio + Superset embed placeholder
Files: `src/components/{MediaStudio,SupersetEmbed}.tsx`
AC: Media Studio hiện prompt số thật từ `/api/media/prompt-preview`, nút generate mở confirm
và hiển thị hướng dẫn MCP; SupersetEmbed hiện placeholder + link http://localhost:8088 khi
chưa có `NEXT_PUBLIC_SUPERSET_DASHBOARD_ID`.

## VÒNG SAU (ghi nhận 2026-07-23 cuối phiên)

### AUTH-1 SSO gate trước khi vào HUB
Dùng **Supabase Auth** (project DE01 đã có, publishable key sẵn): `@supabase/supabase-js` +
`@supabase/ssr` — trang `/login` (OAuth Google/Microsoft hoặc email-magic-link), Next.js
middleware chặn `/` khi chưa có session, backend verify JWT Supabase trong header
(`Authorization: Bearer`) cho các route `/api/*`. Nút logout ở sidebar.
AC: vào `/` chưa đăng nhập → redirect `/login`; đăng nhập xong vào HUB; API từ chối token thiếu/sai.

### MEDIA-1 Higgsfield (GPT Image + Seedance 2.0) — NGAY KHI MỞ PHIÊN MỚI
Tool MCP `higgsfield` (user scope, đã OAuth) chỉ nạp ở phiên mới. Lệnh phiên mới:
"Dùng Higgsfield MCP: (1) `balance` kiểm credit, (2) generate ảnh theo
GET :8000/api/media/prompt-preview?kind=image → lưu `frontend/public/media/hero-visual.png`,
(3) generate video Seedance theo ?kind=video → `frontend/public/media/ambient-loop.mp4`.
Web tự hiển thị, không sửa code."

### BUG-1 Superset list API trả rỗng — ✅ RESOLVED 2026-07-23 (root cause + workaround)
Root cause: JWT Bearer từ `/api/v1/security/login` bị **bỏ qua khi resolve user** →
`/api/v1/me/` trả `is_anonymous: true` → mọi list/get chạy quyền Public (Gamma-like) →
RBAC filter rỗng/404 (login 200 + csrf 200 đánh lừa vì các endpoint đó cho anonymous).
Workaround CHUẨN: dùng MCP superset :5008 (`list_charts`/`update_chart`/`get_chart_data` —
map vào MCP_DEV_USERNAME=admin nội bộ, không qua JWT) — đã dùng đổi chart ③ thành công.
Nếu MCP server down lúc mở session → tool không nạp: gọi thẳng JSON-RPC
`POST http://localhost:5008/mcp` (stateless, không cần Mcp-Session-Id).

### CHART-2 Custom ECharts hiệu ứng TRONG Superset — ✅ DONE 2026-07-23
Cơ chế thật (không phải tab option editor): theme token 6.1 hỗ trợ
`echartsOptionsOverrides` (global) + `echartsOptionsOverridesByChartType` (per viz_type),
merge vào option MỌI ECharts chart lúc render. Đã set trong
`FrontEnd - Superset/superset_config.py` → `THEME_DEFAULT.token`: watermark graphic
NEWTECONS (góc phải-dưới, rgba .10) + `animationEasing: elasticOut` + barMaxWidth 28.
Verified bằng screenshot: watermark hiện trên chart ①②③.

### EMBED-2 Superset anonymous sâu — ✅ DONE 2026-07-23
Root cause 302 standalone: `PUBLIC_ROLE_LIKE="Gamma"` cấp quyền UI nhưng Gamma KHÔNG có
`datasource_access` → `raise_for_dashboard_access` chặn → redirect login. Fix: grant
Public role 8 quyền (database/schema/datasource_access `[Lakehouse Mirror]` — cả
v_map_provinces) qua SQL insert `ab_permission_view_role` + restart superset.
`query_context` đã rebuild ĐÚNG viz hiện tại cho cả 5 charts (trước đó chart ③ giữ qc
table cũ → data API trả columns thô). Anonymous standalone render đủ 5 charts — verified.

### DASHBOARD LAYOUT (2026-07-23)
`dashboards.position_json` trước đó NULL (auto-layout) — đã dựng bento v2: hàng A
pie(4)+bar②(8) h50, hàng B chart③ full-width h72 (mở rộng), hàng C map VN(5)+table④(7) h78.
Chart ③ final: horizontal bar, x=SQL `project_name || ' · ' || region` (miền nằm trong
nhãn), MAX(don_gia_m2), filter chieu='CAO', `x_axis_sort="Đơn giá"` + `x_axis_sort_asc=true`
→ cao nhất TRÊN CÙNG (lưu ý: control sort chỉ áp dụng khi KHÔNG có groupby/series —
groupby region cũ làm sort bị vô hiệu, đã bỏ groupby).

## E2E-1 Verify + production build
AC: pytest ALL PASS; `npm run build` PASS; curl spot-check: kpi1 Σ=5 (2/0/3), kpi2 24 dòng,
kpi4 14 dòng required; dev servers chạy song song 8000+3000, trang chính hiển thị 4 thành phần.
