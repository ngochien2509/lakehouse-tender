---
name: newtecons-charts
description: CATALOG toàn bộ chart custom Newtecons hiện có (HUB components + Superset plugin preset 5 viz) — tên viz_type, demo gốc, contract dữ liệu, đang áp ở chart nào, props/controls chỉnh được. Dùng khi cần biết "đã có chart gì", chọn viz cho data mới, chỉnh chart đang chạy, hoặc quyết định thêm viz mới (đọc kèm superset-plugin cho pipeline build).
---

# newtecons-charts — Catalog chart custom Newtecons (2026-07-23)

Quy trình build/deploy/3-mức: xem skill `superset-plugin`. Lấy demo mới: `superset-echarts-components`.

## A. Superset plugin preset — package `@superset-ui/plugin-chart-newtecons-barbreaks`

Source: `FrontEnd - Superset/plugin-chart-newtecons-barbreaks/src/` · echarts ^6.1.0 riêng ·
helpers chung `shared.ts` (HUB_SERIES, barGradient, colName, watermarkPattern, CORNER_MARK).
Contract chung: **groupby[0] = trục chính · groupby[1] = chiều phụ (tuỳ chọn) · metrics[0] = giá trị**;
adhoc SQL column dùng được ở mọi vị trí groupby (key data = label).

| viz_type | Demo gốc | Hiệu ứng | Đang áp | Controls riêng |
|---|---|---|---|---|
| `newtecons_barbreaks` | bar-breaks-simple + bar-gradient + bar-background | axis breaks click-mở, gradient cột, hover glow/blur, elasticOut stagger, minInterval khi số nguyên, All/Inv, watermark góc | **Chart ② id=2** (x=`band_key\|\|'. '\|\|band_label`, series=building_type, SUM so_du_an) | gradient · auto_breaks · show_values · bar_max_width |
| `newtecons_finance` | mix-timeline-finance "Finance Indices 2002" | timeline autoplay theo groupby[1] (năm), bar gradient + markLine TB + markPoint max/min, ≤1 mốc → chart tĩnh | **Chart ③ id=3** (x=`project_name\|\|' · '\|\|region`, timeline=year, **MAX** don_gia_m2 — MAX để khử trùng CAO/THẤP) | play_interval |
| `newtecons_pie` | watermark + pie special/rich label + pie-parliament-transition + **pie-nest** | donut rich label (tên+số+%), watermark lát nghiêng canvas-pattern, **1 cột dim → morph pie↔nghị viện** (universalTransition, chu kỳ toggle_interval), **2 cột dim → pie-nest** (vòng trong tổng nhóm, vòng ngoài chi tiết màu cha nhạt dần, morph tắt); **labelLayout `clampFor(radiusPct, centerYPct)`** kẹp label rìa vào canvas (dọc) + **NÉ HÌNH TRÒN pie** (label đáy bị đẩy lên mà chạm vòng tròn → trượt ngang ra ngoài mép tròn theo nửa bề ngang tại cao độ đó, labelLinePoints dời cả dx+dy — fix 2026-07-24 "THUẬN ĐẠO đè lát xanh"); **nest vòng ngoài: vùng ≥4 dự án chỉ hiện label TOP 2** (sort desc), lát 3 = `… +N dự án`, còn lại ẩn label/line (tooltip vẫn đủ); labelLine 18/12px width 1.5 + avoidLabelOverlap | **Chart ① id=1** (dataset kpi3: inner=region, outer=project_name, COUNT_DISTINCT project_id) | donut · parliament · toggle_interval · color_assign (JSON tên→màu, default 3 vùng) |
| `newtecons_minibars` | matrix-mini-bar-data-collection (ECharts 6 matrix) | bảng hàng×cột, mỗi ô mini bar + giá trị + unit sau số; **chips FILTER NHÓM trong chart** (Tất cả/Kết cấu/Kết cấu thép/Hoàn thiện — graphic text clickable `onclick` + state instance `uiGroup/uiSort` + refresh setOption) + **chips SORT** (Nhóm ưu-tiên-Kết-cấu→Hoàn-thiện / Giá ↓ / Giá ↑); nhóm = prefix trước " · " của nhãn hàng; **dòng Σ SUM mỗi nhóm theo từng cột** (group mode chèn cuối block, value mode dồn cuối bảng; NGUYÊN dòng highlight — 3 màu Σ nhóm user chốt `SUB_STYLE` #80ED99/#FF758F/#FFD60A theo thứ tự Kết cấu/thép/Hoàn thiện, nền bar 0.13 + chữ tint đậm; nhãn dòng lấy qua `params.dataIndex` vì `api.value(1)` trên category = ordinal số) + **dòng Σ TỔNG cuối bảng** (tự cộng mọi nhóm per cột, chỉ hiện khi filter Tất cả; nền xanh nhạt + bar #0B4FD9 cao 18px + chữ 11px bold, clamp maxW vì extent không tính Σ TỔNG); **số không lòi khung**: chừa 56px sau bar + bar chạm mép → số vẽ TRONG bar align right (trắng trên xanh tổng, đen trên pastel) | **Chart ④ id=4** (row=`group_l1\|\|' · '\|\|group_l2`, col=building_type, MAX don_gia_m2) | decimals · unit · **sort_mode** (SelectControl group/value_desc/value_asc) |
| `newtecons_stackline` | **bar-stack + multiple-y-axis** | cột chồng gradient theo groupby[1] + **line tăng trưởng cam trên trục Y PHẢI riêng** (trục tô màu theo line); line = metrics[1] nếu có, không thì TỔNG stack; x sort theo tổng desc; nhãn x xoay 30° interval 0 (9+ hạng mục — 2 dòng ngang bị đè chữ); tên trục phải "Tổng" = `nameLocation: 'middle'` + `nameRotate: -90` + `nameGap: 34` + `grid.right: 36` (fix 2026-07-24: nameLocation 'end' mặc định đặt tên ĐỈNH trục đè nút All/Inv, padding chỉ dịch vài px không thoát; containLabel KHÔNG tính axis name nên phải nới grid.right) | **Chart ⑤ "Cơ cấu đơn giá theo hạng mục — Stack + Line"** (x=hạng mục, stack=building_type, MAX don_gia_m2) — script `create_stackline_chart.py` | show_total_line · unit |

Đổi chart sang viz các preset / chỉnh config: script mẫu `scratchpad/switch_charts_to_preset.py`
(mức 1 API — PUT params + datasource_id nếu đổi dataset, `query_context: None`).

## B. HUB Next.js components — `frontend/src/components/`

| Component | Nguồn/demo | Dùng ở |
|---|---|---|
| `charts/BarBreaks.tsx` | bar-breaks-simple (bản gốc của plugin, thêm tooltip dự án·giá·năm qua `extra`) | KPI② `Kpi2BandBar.tsx` |
| `VnProjectMap.tsx` | effectScatter-map + geoJSON VN | Card GEO KPI① |
| `Kpi3TopBars.tsx`, `Kpi4Table.tsx`, `OverviewBento.tsx` | bar ngang / bảng / bento stat | Trang chủ |
| `EChart.tsx` | wrapper: theme `hub` + watermark tiled + `onReady` + LUÔN animate | mọi chart HUB |
| Sân thử | `/charts-lab` (2 cấu hình BarBreaks) | dev |

## C. Trang trí Superset ngoài plugin

- Dashboard 1 `css` block `/* NEWTECONS-POLISH */` — table viz đẹp (header #EAF1FE, underline #0B4FD9, sọc).
- `label_colors`: Bắc #E09C00 · Trung #34D399 · Nam #41C0F2 (+ 2 loại hình khi cần solid).
- THEME overrides (`superset_config.py`): watermark + elasticOut mọi chart, `yAxis.minInterval` + `barMaxWidth` cho `echarts_timeseries_bar`, callout tỉnh cho `country_map`.
- Dataset kpi4 đã có verbose_name tiếng Việt.

## D. Muốn thêm viz mới vào preset

1. Tạo `src/<tên>/{Chart.tsx, plugin.ts}` (PureComponent + ChartPlugin, theo mẫu pie/finance/minibars).
2. Export trong `src/index.ts` + thêm registration vào `patch_superset_src.py` (guard idempotent mới).
3. `build-plugin.ps1` → `deploy-plugin.ps1` → switch chart qua API → screenshot verify
   (console check `--enable-logging=stderr` nếu trắng chart).
Bài học cấm-lặp-lại: skill `superset-plugin` §mức-3.