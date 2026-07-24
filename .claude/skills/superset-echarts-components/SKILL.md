---
name: superset-echarts-components
description: Quy trình lấy BẤT KỲ example nào từ echarts.apache.org/examples, tham số hóa thành component tái sử dụng với giá trị tùy biến (props → option), theme theo design-system HUB, và nối dữ liệu thật từ Superset 6.1 (REST API / MCP execute_sql). Dùng khi cần thêm chart/component ECharts vào HUB, custom sâu chart Superset embed, hoặc chuyển demo ECharts thành component production.
---

# superset-echarts-components

Mục tiêu: **học từng component từ kho demo ECharts → bóc ra → tham số hóa → hiển thị giá trị tùy biến từ dữ liệu Superset.**

## 0. Nguồn tra cứu

| Nguồn | URL | Dùng để |
|---|---|---|
| Gallery examples | `https://echarts.apache.org/examples/en/index.html` | duyệt danh mục demo |
| Editor 1 demo | `https://echarts.apache.org/examples/en/editor.html?c=<id>` | xem code sống của demo `<id>` (vd `line-gradient`, `bar-race`, `gauge-grade`) |
| Source demo (raw) | repo GitHub `apache/echarts-examples` → `public/examples/ts/<id>.ts` | fetch code gốc bằng WebFetch khi cần chính xác |
| Option reference | `https://echarts.apache.org/en/option.html` | tra từng field của `option` |

Quy ước: id demo chính là tham số `c=` trên URL editor. Ví dụ user gửi link example → lấy id từ `c=`.

### 0b. Tra cứu bằng MCP (verified 2026-07-23)

| Cần gì | MCP tool | Cách gọi |
|---|---|---|
| Docs/option reference + code mẫu | **Context7** `resolve-library-id` → `query-docs` | libraryId tốt nhất: **`/apache/echarts-doc`** (benchmark 82, 4k snippets); handbook: `/websites/echarts_apache_handbook_en`. Query 1 chủ đề/lần, cụ thể (vd "yAxis breaks breakArea configuration") |
| Tìm demo id chưa biết tên | **Firecrawl** `firecrawl_search` | `site:echarts.apache.org inurl:examples <từ khóa>` |
| **Source .ts của MỌI demo** (không cần GitHub) | **Firecrawl** `firecrawl_scrape` hoặc WebFetch | `https://echarts.apache.org/examples/examples/ts/<id>.ts` — Apache tự host directory index toàn bộ source; duyệt danh sách tại `.../examples/examples/ts/` |
| Data thật cho chart | **Superset MCP** :5008 | `execute_sql` (xem B4); server down lúc mở session → POST JSON-RPC thẳng `localhost:5008/mcp` |

Thứ tự khuyên dùng khi custom chart: (1) lấy source demo qua URL `examples/examples/ts/<id>.ts` → (2) tra field lạ bằng Context7 `/apache/echarts-doc` → (3) Firecrawl search khi không biết demo tên gì.

## 1. Pipeline 5 bước (BẮT BUỘC theo thứ tự)

### B1 — Bóc option gốc
- WebFetch editor URL (hoặc raw GitHub) của demo → chép nguyên `option`.
- Xóa phần data giả lập (mảng số cứng, `Math.random`) — đánh dấu chỗ đó là **data slot**.

### B2 — Tham số hóa (contract của component)
Mỗi component xuất ra file `components/charts/<PascalName>.tsx` với props chuẩn:

```ts
type ChartDatum = Record<string, string | number | null>;
interface Props {
  data: ChartDatum[];          // dữ liệu thật (từ Superset)
  xKey: string;                // cột trục X / category
  yKeys: string[];             // 1..n cột giá trị (multi-series)
  title?: string;
  height?: number;             // px, default 320 — PHẢI reserve trước (no content-jumping)
  palette?: string[];          // default: series palette trong design-system/MASTER.md §3
  extra?: Partial<EChartsOption>; // escape-hatch: deep-merge cuối cùng vào option
}
```

- Mọi giá trị "magic" trong demo (màu, gradient, số ngưỡng gauge, format label…) → chuyển thành prop có default = giá trị demo. **Không chôn cứng.**
- `extra` deep-merge SAU CÙNG để user tùy biến sâu mà không sửa component.

### B3 — Theme hóa theo design-system
- Đọc `design-system/MASTER.md` §3 (tokens) + §7 (data-viz rules). Page override thắng Master.
- Tạo/tái dùng 1 file theme duy nhất `components/charts/theme.hub.ts` (đăng ký `echarts.registerTheme('hub', …)`):
  - `backgroundColor: 'transparent'` (nền glass hiện qua)
  - series palette = §3, text = `--text-muted`, tooltip nền `#0F172A/95` viền glass
- Component gọi `echarts.init(el, 'hub')` — KHÔNG style rời rạc từng chart.

### B4 — Nối dữ liệu Superset (chọn 1 trong 3, ưu tiên từ trên xuống)
1. **Dataset có sẵn** → REST `POST /api/v1/chart/data` (query_context JSON) — đúng RBAC, có cache.
2. **Ad-hoc SQL** → MCP tool `execute_sql` (server `superset` trong `.mcp.json`, endpoint `http://localhost:5008/mcp`) — dùng lúc dev/khám phá; production chuyển về (1).
3. **Backend FastAPI proxy** → route `/api/charts/<name>` gọi (1) bằng service account, cache 60s — dùng cho trang public/guest.

Adapter bắt buộc: hàm thuần `toChartData(rows) → {data, xKey, yKeys}` — tách riêng, unit-test được, KHÔNG nhét fetch vào component chart.

### B5 — Ráp vào HUB + checklist
- Bọc trong bento card theo `design-system/pages/hub-dashboard.md`; 1 câu insight phía trên chart.
- Resize: dùng `ResizeObserver` → `chart.resize()` (bento card đổi span).
- Auto-refresh: cross-fade opacity 200ms, `setOption(option, {notMerge:false})` — KHÔNG remount/dispose.
- `prefers-reduced-motion` → `animation: false` trong option.
- Skeleton đúng height trước khi có data.

## 2. Template component chuẩn (rút gọn)

```tsx
'use client';
import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { hubTheme } from './theme.hub';

echarts.registerTheme('hub', hubTheme);

export default function LineGradient({ data, xKey, yKeys, height = 320, palette, extra }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = echarts.init(ref.current!, 'hub');
    const option = buildOption({ data, xKey, yKeys, palette });   // B2: option gốc đã tham số hóa
    chart.setOption(deepMerge(option, extra ?? {}));
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(ref.current!);
    return () => { ro.disconnect(); chart.dispose(); };
  }, []);
  useEffect(() => {                                               // data đổi → KHÔNG remount
    echarts.getInstanceByDom(ref.current!)?.setOption(buildOption({ data, xKey, yKeys, palette }));
  }, [data]);
  return <div ref={ref} style={{ height }} />;
}
```

## 3. Custom sâu chart NẰM TRONG Superset embed (6.1)

### 3a. BA MỨC thêm/custom chart Superset — đánh giá & chọn (verified 2026-07-23)

| Mức | Cách làm | Effort | Khi nào dùng |
|---|---|---|---|
| **1. Thêm/sửa chart bằng API** (không cần restart) | Session login `/login/` + csrf HTML → `X-CSRFToken` → POST/PUT `/api/v1/chart` + `/api/v1/dashboard/{id}` (position_json, json_metadata, **css**). Instance này BỎ QUA JWT Bearer — bắt buộc session. Pattern script: `fix_kpi2_superset.py`, `create_vn_map_chart.py`, `apply_dashboard_css.py` | ~phút | Thêm chart mới vào dashboard, sửa form_data/params (= màn Edit chart), **màu series qua label_colors** (solid — cách DUY NHẤT đổi màu series), layout, **đẹp hóa TABLE viz qua dashboard `css`** (marker `/* NEWTECONS-POLISH */` idempotent: header #EAF1FE + chữ #08306B + underline #0B4FD9 + sọc chẵn #F7FAFF). Lỗi hay gặp: sort alphabet → trục X đổi thành adhoc SQL `sort_key \|\| '. ' \|\| label`; data API GET `?force=true` trả 400 → verify bằng screenshot standalone=3 (chụp NGAY sau restart sẽ dính "Waiting on Lakehouse Mirror" — chạy lại lần nữa) |
| **2. Custom dưới code → đẩy lên lại** (restart ~10s) | Sửa `FrontEnd - Superset/superset_config.py` → `THEME_DEFAULT.token.echartsOptionsOverrides(ByChartType)` → `docker restart superset` → poll `/health` (healthy ~5-10s) | ~phút | CHỈ các key **option-level**: `yAxis.minInterval` (VERIFIED — chart bar ngang có yAxis category tự bỏ qua), `barMaxWidth`, watermark `graphic`, `animationEasing/Duration`. ⚠ **KHÔNG làm được (đã thử 2026-07-23, ĐỪNG lặp lại)**: (a) `color` palette top-level KHÔNG ăn — Superset gán `itemStyle.color` từng series bằng JS scheme đè palette; (b) `series: [...]` bị **REPLACE nguyên array, không merge index-wise → bar chart TRẮNG TRƠN**. Muốn đổi màu series → label_colors (mức 1); muốn gradient/hiệu ứng series thật → mức 3 hoặc đặt chart ở HUB |
| **3. Custom viz plugin thật sự** | Viết plugin `@superset-ui/plugin-chart-*` (React+ECharts, có thể port nguyên BarBreaks.tsx) → đăng ký MainPreset.js → build lại superset-frontend → build docker image riêng | ~ngày, cần Node build chain + source đúng version | Khi cần chart dạng hoàn toàn mới xuất hiện như viz_type trong Explore cho mọi user (axis breaks, tooltip dự án…). Chưa làm trong project này — cân nhắc chỉ khi mức 1+2 không đủ |

Quy tắc chọn: **mức 1 trước** (đa số nhu cầu = data/trục/màu/layout) → **mức 2** khi đụng option ECharts → **mức 3** chỉ khi cần viz_type mới toanh. Chart hiệu ứng đầy đủ (gradient + elasticOut + hover glow + tooltip giàu) LUÔN có sẵn ở HUB (`components/charts/`) — cân nhắc đặt chart đó ở HUB thay vì ép Superset.

Khi cần đổi style chart bên trong dashboard Superset nhúng (không phải ECharts tự vẽ):
- **Theme system 6.1**: Settings → Themes (hoặc `THEME_DEFAULT`/`THEME_DARK` trong `superset_config.py`) — token màu/`fontUrls`/`brandAppName`. Superset 6.1 bỏ `APP_NAME`/`CUSTOM_FONT_URLS` cũ.
- **CSS template**: Settings → CSS Templates, gán vào dashboard — selector ổn định: `.dashboard-grid`, `.dashboard-component-chart-holder`, `.header-title`. Đồng bộ màu với tokens §3.
- **ECharts option editor (mới 6.1)**: trong chart editor của Superset có tab sửa trực tiếp ECharts option — dùng cho tinh chỉnh từng chart mà THEME không với tới.
- Embed bằng `@superset-ui/embedded-sdk`: `uiConfig: { hideTitle: true, hideTab: true, filters: { expanded: false } }`; đồng bộ filter qua `urlParams`.

## 4. Danh mục demo hay dùng cho HUB (id → mục đích)

| id | Component | Ghi chú tùy biến chính |
|---|---|---|
| `line-gradient` | sparkline/trend hero KPI | gradient fill 35%→0% từ `--accent-data` |
| `area-stack-gradient` | sản lượng theo hệ MEP | stack theo `yKeys` |
| `bar-race` | so sánh gói thầu theo thời gian | `animationDuration` prop |
| `gauge-grade` | % hoàn thành BOQ | ngưỡng màu = success/warning/danger tokens |
| `pie-doughnut` (`pie-borderRadius`) | cơ cấu chi phí | borderRadius 8, legend phải |
| `sunburst-drink` | drill-down category BOQ | depth prop |
| `heatmap-cartesian` | mật độ clash/khối lượng theo tầng | visualMap dùng palette tuần tự |
| `sankey-energy` | dòng chi phí thầu | node/link từ adapter |
| `candlestick-brush` | biến động giá vật tư | chỉ khi có OHLC |

### Nhóm GEO/Map (KPI① — bản đồ VN 3 vùng theo số dự án)

| id | Component | Ghi chú tùy biến chính |
|---|---|---|
| `map-usa` | choropleth số dự án theo vùng | thay geoJSON US → **Việt Nam**; visualMap = sequential scale MASTER §3 |
| `effectScatter-map` | điểm dự án nhấp nháy trên bản đồ | tọa độ tỉnh của từng project, symbolSize theo don_gia_m2 |
| `map-HK` | mật độ (khi có data tỉnh) | visualMap continuous |
| `map-bar-morph` | morph bản đồ ↔ bar chart | dùng cho KPI① đổi chế độ xem — hiệu ứng đắt giá |

ECharts KHÔNG kèm bản đồ VN: tải GeoJSON Việt Nam (nguồn public, vd repo `vietnam-geojson`),
gộp 63 tỉnh → 3 vùng Bắc/Trung/Nam theo mapping tỉnh→vùng của silver, rồi
`echarts.registerMap('VN3', geojson)`. Lưu file tại `frontend/public/geo/vn-regions.json`.

## 5. Definition of Done (mỗi component)

- [ ] Không còn data cứng của demo; mọi magic value thành prop có default.
- [ ] Dùng theme `hub` chung, không inline màu lệch tokens.
- [ ] Adapter `toChartData` tách riêng + test với rows thật từ Superset.
- [ ] Resize + refresh không remount, không flicker; reduced-motion OK.
- [ ] Có story/preview với 2 bộ giá trị tùy biến khác nhau chứng minh "customizable values".
