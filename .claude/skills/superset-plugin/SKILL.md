---
name: superset-plugin
description: 3 mức custom/thêm chart vào Superset 6.1 HUB (d:\59.DE01-BTL) — mức 1 API session+CSRF (chart/label_colors/dashboard css cho table), mức 2 theme overrides trong superset_config.py + docker restart, mức 3 custom viz plugin (build superset-frontend từ source, plugin-chart-newtecons-barbreaks). Dùng khi cần thêm chart mới vào dashboard Superset, đổi màu/style chart Superset, đẹp hóa table viz, hoặc tạo viz_type mới có gradient/axis-breaks/hiệu ứng mà Explore không hỗ trợ. Kèm danh sách ĐÃ-THỬ-VÀ-VỠ cấm lặp lại.
---

# superset-plugin — 3 mức custom chart Superset 6.1 (HUB)

Rule nền ([[feedback-superset-always-custom-echarts]]): **mọi task Superset mặc định
áp custom Newtecons cho đẹp — kể cả table.** Chart hiệu ứng đầy đủ luôn có sẵn ở HUB
(`frontend/src/components/charts/`); chỉ ép vào Superset khi user cần nó TRONG Superset.

Instance: `superset-lakehouse:6.1.0` (compose `FrontEnd - Superset/`), :8088 admin/admin,
**BỎ QUA JWT Bearer → bắt buộc session form login + CSRF**.

## Chọn mức

```
Cần data/trục/màu/layout/thêm chart/table đẹp?  → MỨC 1 (API, ăn ngay)
Cần key option-level ECharts mọi chart cùng loại? → MỨC 2 (config + restart 10s)
Cần viz_type MỚI (gradient series, axis breaks…)? → MỨC 3 (build frontend, ~1 buổi)
```

## MỨC 1 — API session+CSRF (không restart)

Auth pattern (mọi script):
```python
s = requests.Session()
html = s.get(f"{BASE}/login/").text                       # csrf_token trong HTML form
m = re.search(r'name="csrf_token"[^>]*value="([^"]+)"', html)
s.post(f"{BASE}/login/", data={"username":"admin","password":"admin","csrf_token":m.group(1)})
csrf = s.get(f"{BASE}/api/v1/security/csrf_token/", headers={"Accept":"application/json"}).json()["result"]
H = {"X-CSRFToken": csrf, "Content-Type": "application/json", "Referer": f"{BASE}/"}
```

Làm được: POST/PUT `/api/v1/chart` (form_data/params = màn Edit chart), `/api/v1/dashboard/{id}`
(`json_metadata.label_colors` — cách DUY NHẤT đổi màu series; `position_json`; **`css`**),
tạo dataset ảo. Script mẫu đã chạy: `fix_kpi2_superset.py`, `apply_dashboard_css.py`,
`restore_label_colors.py` (pattern trong scratchpad session 2026-07-23 + memory).

- **Table viz đẹp** = dashboard `css` block marker `/* NEWTECONS-POLISH */` (idempotent
  replace theo marker): thead `#EAF1FE`/chữ `#08306B`/underline 2px `#0B4FD9`, sọc chẵn
  `#F7FAFF`, hover `#EAF1FE`, `font-variant-numeric: tabular-nums`.
- **Sort trục category**: control sort của `echarts_timeseries_bar` VÔ HIỆU khi có
  groupby/series → đổi x_axis thành adhoc SQL `sort_key || '. ' || label` ("1. <5"…).
- Verify: KHÔNG dùng GET `/chart/{id}/data/?force=true` (400); screenshot
  `chrome-headless-shell` (ms-playwright `chromium_headless_shell-1228`) URL
  `/superset/dashboard/1/?standalone=3` `--virtual-time-budget=45000`, **chạy 2 lần**
  (lần 1 warm cache; ngay sau restart sẽ dính "Waiting on Lakehouse Mirror").
- **Verify TƯƠNG TÁC (click chips/graphic trong chart)**: không cần Playwright —
  chạy chrome-headless-shell nền với `--remote-debugging-port=9333`, Python
  `websockets` (có sẵn) nói CDP: `PUT /json/new?about:blank` → ws →
  `Page.navigate` → sleep 20s → `Input.dispatchMouseEvent` mousePressed+Released
  tại toạ độ chip (đo từ screenshot 1600×2400) → `Page.captureScreenshot`.
  Mẫu: `scratchpad/cdp_click_chips.py` (session e077d69c). HUB :3000 sau LoginGate:
  `Page.addScriptToEvaluateOnNewDocument` set `sessionStorage hub_auth=1` trước load.
- **Chart KHÔNG có trong position_json** (tạo qua API rồi chỉ gắn dashboard) →
  Superset render card mồ côi hẹp cuối trang ("dính lưới"). Fix: thêm node CHART
  vào position_json; xếp 2 card chồng dọc trong 1 cột = component
  `{"type":"COLUMN","children":[...],"meta":{"width":6}}` trong ROW
  (mẫu `scratchpad/relayout_row3.py`).

## MỨC 2 — `superset_config.py` theme overrides (restart ~10s)

`THEME_DEFAULT.token.echartsOptionsOverrides` (global) / `...ByChartType` (per viz_type)
→ `docker restart superset` → poll `/health`.

✅ VERIFIED ăn: `yAxis: {minInterval: 1}` (bar ngang có yAxis category tự bỏ qua),
`barMaxWidth`, `graphic` watermark, `animationEasing/Duration` elasticOut.

❌ **ĐÃ THỬ VÀ VỠ 2026-07-23 — CẤM LẶP LẠI:**
- `color` palette top-level: KHÔNG ăn (Superset gán `itemStyle.color` từng series bằng JS scheme).
- `series: [...]`: bị **REPLACE nguyên array → bar chart TRẮNG TRƠN**. Không merge index-wise.
- Per-type `graphic` THAY graphic global → phải kèm lại watermark trong per-type.

→ Màu series = label_colors (mức 1, solid only). Gradient/hiệu ứng series = mức 3.

## MỨC 3 — Custom viz plugin (build superset-frontend từ source)

Kết quả: **bộ preset 4 viz_type Newtecons** trong Explore:
- `newtecons_barbreaks` — bar axis breaks + gradient (demo bar-breaks-simple)
- `newtecons_finance` — timeline autoplay theo năm + markLine TB + markPoint max/min
  (demo mix-timeline-finance "Finance Indices 2002")
- `newtecons_pie` — donut special label + watermark canvas-pattern lát nghiêng (demo
  watermark) + **morph pie ↔ nghị viện** universalTransition cùng series id (demo
  pie-parliament-transition, setInterval trong component, clear khi unmount)
- `newtecons_minibars` — bảng matrix mini bars (demo matrix-mini-bar-data-collection,
  ECharts 6 `matrix` coordinate + custom series `api.layout([x,y]).rect`)
Contract chung: groupby[0] = trục chính, groupby[1] = chiều phụ (series/timeline/cột),
metrics[0] = giá trị; helpers dùng chung `src/shared.ts` (colName/gradient/watermarkPattern).

Source of truth: `FrontEnd - Superset/plugin-chart-newtecons-barbreaks/`
(package.json + src/{index.ts, types.ts, NewteconsBarBreaks.tsx, plugin/{buildQuery,controlPanel,transformProps}.ts, images/thumbnail.png}).

Pipeline (đã script hóa):
1. `git clone --depth 1 --branch 6.1.0 https://github.com/apache/superset D:\59.DE01-BTL\.superset-src`
2. `FrontEnd - Superset/build-plugin.ps1` — tự làm: robocopy plugin vào
   `superset-frontend/plugins/` → `patch_superset_src.py` (MainPreset.ts import+register,
   package.json dependency "*" — idempotent) → docker `node:22` (engines `^22.22.0`;
   **copy source VÀO container** bằng `docker cp`, đừng bind-mount — npm trên mount Windows
   cực chậm) → `npm ci` → `npm run build` (NODE_OPTIONS `--max-old-space-size=12288`) →
   `docker cp` assets ra `FrontEnd - Superset/custom-assets/`. Log: `build-plugin.log`;
   lỗi chi tiết trong container: `/tmp/ci.log`, `/tmp/build.log`.
3. Deploy: Dockerfile thêm `COPY custom-assets/ /app/superset/static/assets/` →
   `docker compose build superset && docker compose up -d superset` → tạo chart
   viz_type `newtecons_barbreaks` qua API mức 1 → screenshot verify.

Điểm chết cần nhớ:
- **`npm ci` FAIL sau khi thêm dependency plugin** — lock file chưa có package mới → EUSAGE.
  Dùng `npm install` (resolve workspace mới, cập nhật lock).
- **Exit code bị che**: `bash -lc "npm ... ; tail log"` trả exit của `tail` → fail ngầm
  "OK giả". Bắt buộc `'... > /tmp/x.log 2>&1; rc=$?; tail /tmp/x.log; exit $rc'`
  (PS: bọc chuỗi bash bằng NHÁY ĐƠN để `$?` không bị PS expand).
- **PS 5.1 + .ps1 UTF-8 không BOM**: ký tự em-dash "—" bị đọc ANSI thành smart-quote
  `"` → đứt chuỗi, parse error `&&`. Script .ps1 viết ASCII thuần (không dấu, không em-dash).
- **webpack config require `simple-zstd` → cần BINARY `zstd` trong OS** — image node:22
  không có: `apt-get install -y zstd` trong container TRƯỚC khi build (đã thêm vào build-plugin.ps1).
- **Dependency plugin BẮT BUỘC dạng `"file:./plugins/<tên>"`** — webpack.config.js alias
  plugin bằng `dependencies[pkg].replace('file:','') + '/src'`; khai `"*"` → alias rác
  `*/src` → `Module not found` từ MainPreset dù npm link OK.
- **KHÔNG khai `peerDependencies` trong plugin in-tree** — npm ≥7 auto-install peer `"*"`
  từ registry PUBLIC (bản @superset-ui 0.x cổ) vào nested node_modules → bundle dính 2 bản
  core → app init chết `TypeError: (0, X.t) is not a function`; đổi package.json xong
  `npm install` báo "up to date" KHÔNG dọn nested cũ → phải rebuild container SẠCH.
- **`docker compose build <service>` no-op nếu `build:` nằm ở service KHÁC** (ở đây `build: .`
  thuộc service init) → image cũ, container cũ mà cứ tưởng deploy rồi. Dấu hiệu đánh lừa:
  hash `vendors.*.entry.js` TRÙNG giữa build cũ/mới (webpack content-hash deterministic).
  Dùng `docker compose build` (all) + verify `docker image inspect --format {{.Created}}`.
- **Console error là nguồn sự thật cuối**: chụp headless kèm `--enable-logging=stderr --v=0`
  → grep `CONSOLE`. "Item with key X is not registered" = bundle cũ; "Empty query?" +
  data API v1 OK = client rơi legacy path.
- form_data giữ NGUYÊN snake_case theo tên control (`auto_breaks`…) — transformProps đọc
  đúng key snake, đừng đọc camelCase.
- **groupby chứa adhoc column là OBJECT `{label, sqlExpression}`** — key trong data rows
  = `label`; `String(object)` = "[object Object]" → mọi row dồn 1 category. transformProps
  phải dùng helper `colName()` (string → giữ nguyên; object → label ?? sqlExpression).
- **custom series + trục category: `api.value(dim)` trả ORDINAL INDEX (số), KHÔNG phải
  chuỗi nhãn** — check `String(api.value(1)).startsWith('Σ')` câm lặng false (style
  dòng Σ không ăn mà không lỗi). Lấy nhãn qua `params.dataIndex` map vào mảng label
  cùng thứ tự với `series.data`. (`api.layout([xv,yv])` vẫn nhận ordinal bình thường.)
- **6.1 đã CHUYỂN `t` sang `@apache-superset/core/translation`** — `@superset-ui/core`
  KHÔNG còn export `t`; import nhầm → `t` undefined → app init chết
  `TypeError: (0, X.t) is not a function` (spa entry, "Unhandled error during app
  initialization") → TOÀN BỘ dashboard treo "Waiting on <database>". Plugin nội bộ:
  dùng chuỗi thuần, khỏi t(). Trước khi import API core nào: grep export trong
  `packages/superset-ui-core/src/index.ts` + xem plugin chính chủ import từ đâu
  (vd `plugin-chart-word-cloud`).
- **build-plugin.ps1 KHÔNG concurrent-safe** (2026-07-24): container tên cứng `ss-build` —
  2 phiên chạy song song thì `docker rm -f ss-build` của phiên sau GIẾT build phiên trước
  (npm install chết giữa chừng, container "No such container"). Trước khi build: check
  `docker ps -a --filter name=ss-build` + tail `build-plugin.log` xem có run đang sống.
- Sanity gate: đếm file `custom-assets` < 50 → coi là FAIL, giữ container `ss-build` debug
  (container còn sống thì resume: cài thiếu + `npm run build` lại, KHÔNG cần npm install lại).
- Repo 6.1.0 dùng **echarts ^5.6.0** → plugin PHẢI khai `"echarts": "^6.1.0"` trong
  dependencies riêng (npm workspaces nest v6 cho plugin, webpack resolve gần nhất) —
  không có v6 thì **không có axis breaks**.
- `MainPreset.ts` (KHÔNG còn .js). Anchor import: sau `} from '@superset-ui/plugin-chart-echarts';`;
  anchor register: sau `new TableChartPlugin().configure({ key: VizType.Table }),`.
- react ^17 — component class/PureComponent an toàn.
- Plugin data contract: groupby[0] = trục X, groupby[1] (tuỳ chọn) = series, metrics[0] = giá trị;
  pivot làm trong `transformProps`/component, KHÔNG post_processing.
- Image gốc `FROM apache/superset:6.1.0` + pip (fastmcp/trino/psycopg2) — overlay assets
  không đụng python.

## Per-chart auth trong 1 dashboard (embedding, SHIPPED 2026-07-24)

Phân quyền TỪNG CHART theo user HUB, giữ nguyên layout — 3 tầng:
1. **Supabase `hub_users`** (role + `chart_ids int[]`, bcrypt `extensions.crypt`, RPC
   security-definer `hub_login`/`hub_profile`, bảng khóa RLS) — chỉnh quyền trực tiếp trên bảng.
2. **Backend guest-token per-user** (`backend/app/routes_superset.py`): session+CSRF
   (JWT Bearer bị bỏ qua), chart cấm → rls `{"dataset": X, "clause": "1=0"}` (mỗi chart
   PHẢI 1 dataset riêng — clone virtual `select * from view` nếu chung) + claim `user.chart_ids`.
3. **superset_config.py**: `GUEST_TOKEN_VALIDATOR_HOOK` nhét lại `chart_ids` từ
   `request.json` (UserSchema `unknown=EXCLUDE` strip field lạ — hook chính chủ, KHÔNG
   monkey-patch schema) + `CUSTOM_SECURITY_MANAGER` override `raise_for_access` → 403
   theo `slice_id ∉ g.user.guest_token["user"]["chart_ids"]`.

Điểm chết liên quan:
- `query_context_modified` chỉ so metrics/groupby request ⊆ params chart → đổi
  `datasource_id` chart KHÔNG cần rebuild query_context.
- Insert `ab_permission_view_role` phải kèm `nextval('ab_permission_view_role_id_seq')`.
- Backend :8000 do Task HUB-AutoStart (elevated) sở hữu → kill/restart phải qua UAC script.
- UAT suite mẫu: `scratchpad/uat_percart.py` (23 case) + `e2e_users.py` (CDP screenshot per user).

## Custom UI lỗi "Giới hạn quyền" (error card, SHIPPED 2026-07-24)

Thay alert "Data error" đỏ mặc định bằng card đẹp cho chart bị chặn quyền —
**extension point chính chủ**, không hack core:
- Component: `plugin-chart-newtecons-barbreaks/src/errorCard/AccessDeniedCard.tsx`
  (export trong index.ts) — gradient hồng + icon tam giác đỏ + CTA mailto Admin.
- Đăng ký: `src/setup/setupErrorMessagesExtra.ts` (stub RỖNG upstream, dành riêng
  cho deployment) — `getErrorMessageComponentRegistry().registerValue(ErrorTypeEnum.DASHBOARD_SECURITY_ACCESS_ERROR, AccessDeniedCard)`.
  Patch tự động trong `patch_superset_src.py` bước 1b (idempotent theo marker).
- Component thay TOÀN BỘ khối lỗi (mất luôn title "Data error") — chỉ hiện trong
  embed per-user (standalone Public không bị chặn nên không thấy).
- **BẪY: entry EMBEDDED (`src/embedded/index.tsx`) chỉ gọi `setupPlugins()`,
  KHÔNG gọi `setupErrorMessages()`** → registry rỗng trong iframe, card không
  hiện dù build OK (chỉ thấy alert mặc định + message backend). Fix = patch 1c
  trong `patch_superset_src.py`: thêm import + gọi `setupErrorMessages()` vào
  embedded entry.
- Message backend (fallback API/tooltip): sửa trong `NewteconsSecurityManager`
  (superset_config.py) — restart 10s, không cần build.

## Chip lọc client-side TRONG chart (Vùng/Loại hình — SHIPPED 2026-07-24)

Thêm control lọc NGAY trong viz Newtecons (không cần native filter dashboard) —
áp cho finance ②③ + tái dùng cho mọi viz. Commit `3d15acc`.

- **`src/filterBar.tsx`** (shared): component `FilterBar` (chip VÙNG + LOẠI HÌNH
  + SORT) + `applyChartFilter(rows, regionCol, typeCol, state)` + `distinctVals`
  + `EMPTY_FILTER` + `FILTER_BAR_H=34`. Chip = span DOM (không phải graphic
  ECharts) → click đổi `state`.
- **`src/regionTypeControls.ts`** (shared): 2 `SelectControl` (`region_col` /
  `type_col`) — choices từ `datasource.columns` (KHÔNG import `columnChoices`,
  tự map cho chắc). Thêm vào controlPanel: `{ label:'Lọc trong chart', expanded:
  true, controlSetRows: REGION_TYPE_CONTROLS }`.
- **`plugin/buildQuery.ts`** (shared mọi viz): fetch thêm `region_col`/`type_col`
  vào `columns` — **dedupe theo `colName` với groupby** (barbreaks đã có
  building_type ở groupby → type_col không thêm trùng).
- **Chart class**: `state = {filter: EMPTY_FILTER}`; `render()` bọc `<div w×h>` →
  `<FilterBar>` (nếu regions/types > 0) + chart div `height - FILTER_BAR_H`;
  `buildOption()` gọi `applyChartFilter(this.props.rows,...)` TRƯỚC khi dựng;
  `componentDidUpdate` **luôn resize** + `setOption(..., {notMerge:true})`
  (toolbar xuất/ẩn đổi kích thước canvas). Finance: sort default desc, chip Giá↑
  đảo. transformProps đọc `fd.regionCol ?? fd.region_col` (Superset CAMELIZE).
- **BẪY aggregation**: viz pivot bằng `rows.find(match)` (lấy row ĐẦU) → thêm
  region làm SPLIT nhiều row/(x,series) → PHẢI đổi sang **SUM cộng dồn**
  (`rows.reduce`), nếu không đếm thiếu. (barbreaks `valueAt`.)
- **DB config** (runtime, KHÔNG trong git): mỗi chart set control + regen query:
  ```bash
  # PS nuốt " trong JSON → Bash heredoc + MSYS_NO_PATHCONV=1
  docker exec superset-db psql -U superset -d superset -c \
   "update slices set params=(params::jsonb||'{\"region_col\":\"region\",\"type_col\":\"building_type\"}'::jsonb)::text, query_context=null where id in (2,3);"
  ```
  **query_context=null BẮT BUỘC** — không thì query cũ (thiếu cột region) vẫn chạy,
  chip rỗng. Verify: screenshot chip hiện + chart render đúng.

## Sau khi xong (mọi mức)

Screenshot verify → cập nhật memory `project-hub-tender-dashboard.md` → nếu học được
điều mới về merge/override thì bổ sung mục ĐÃ-THỬ-VÀ-VỠ ở trên.