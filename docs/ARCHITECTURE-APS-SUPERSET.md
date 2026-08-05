# 🏛 Kiến trúc & cấu hình chi tiết — APS + Superset

Tài liệu cấu hình **từng thành phần cụ thể** của 2 hệ tích hợp vào HUB:
Autodesk Platform Services (BIM 3D) và Apache Superset 6.1 (BI dashboard).
Xem quy trình chạy tuần tự ở [SETUP-E2E.md](SETUP-E2E.md); giao thức 2 chiều
ở [.claude/skills/aps-bim-superset](../.claude/skills/aps-bim-superset/SKILL.md).

---

# A. APS — Autodesk Platform Services (BIM Viewer)

## A0. Kiến trúc

```
        Máy chủ HUB (có internet)                     Cloud Autodesk
┌──────────────────────────────────┐        ┌────────────────────────────┐
│ FastAPI :8000                     │        │ Authentication v2 (OAuth)  │
│  routes_aps.py                    │◄──────►│ OSS (bucket + object)      │
│  - 2-legged token (server secret) │        │ Model Derivative (SVF2)    │
│  - cache token theo scope         │        │ Viewer CDN (viewer3D.min)  │
└──────────────┬───────────────────┘        └─────────────▲──────────────┘
   /api/aps/token (viewables:read)                         │ stream SVF2
   /api/aps/models  (guard HUB JWT)                        │ (client → cloud)
┌──────────────▼───────────────────┐                       │
│ Next.js HUB :3000 — BimViewer.tsx │───────────────────────┘
│  Autodesk.Viewing.Initializer     │  (máy CLIENT phải có internet)
│  getAccessToken → /api/aps/token   │
└────────────────────────────────────┘
```

**Điểm mấu chốt:** viewer stream geometry **thẳng từ cloud Autodesk về máy
client**, KHÔNG qua LAN của HUB. Máy chủ chỉ cấp token + list model. Vì vậy máy
LAN xem được BIM chỉ khi **bản thân nó có internet** (SVF2 không self-host được — ToS).

## A1. Đăng ký app APS

- https://aps.autodesk.com → **Applications → Create** → loại **Server-to-Server**.
- Lấy **Client ID** + **Client Secret**. Không cần Callback URL (2-legged).
- API cần bật cho app: **Data Management** + **Model Derivative**.

## A2. Biến môi trường (`backend/.env`)

| Biến | Giá trị | Ghi chú |
|---|---|---|
| `APS_CLIENT_ID` | *(từ app)* | 2-legged OAuth |
| `APS_CLIENT_SECRET` | *(từ app)* | **KHÔNG commit** (gitignore) |
| `APS_BUCKET_KEY` | `ntc-hub-bim-models` | bucket OSS, policy **persistent** |

## A3. Bucket OSS

- Policy **persistent** (dịch 1 lần, giữ mãi — khác `transient` 24h/`temporary` 30d).
- Tạo 1 lần: `POST /oss/v2/buckets {bucketKey, policyKey:"persistent"}`.
- bucketKey unique toàn APS → nếu 409 Conflict là đã có, bỏ qua.

## A4. Model Derivative (dịch IFC → SVF2)

- Job: `POST /modelderivative/v2/designdata/job` output `{type:"svf2", views:["2d","3d"]}`.
- **Chi phí**: IFC/RVT = *complex job* = **0.5 Flex token (~1.5 USD)/model/lần dịch**.
  Dịch 1 lần xem N lần không tính thêm; model đổi version → dịch lại.
- URN = `base64url(objectId)` bỏ `=`. Poll `/manifest` tới `status:success` (IFC 14MB ≈ 1 phút).
- Yêu cầu IFC: export từ Revit BẬT **"Export base quantities"** + đủ 5 param
  `NTC_BoMon/Khoi/ViTri/CauKien/VatLieu` (ghép `NTC_Code` = khóa join đơn giá).

## A5. Backend endpoints ([backend/app/routes_aps.py](../backend/app/routes_aps.py))

| Endpoint | Scope APS | Guard | Trả về |
|---|---|---|---|
| `GET /api/aps/token` | `viewables:read` | HUB JWT (Bearer) | `{access_token, expires_in}` — CHỈ token đọc, KHÔNG lộ secret |
| `GET /api/aps/models` | `bucket:read data:read` | HUB JWT | `{bucket, models:[{name, size, urn}]}` — urn base64url |

- Token cache theo scope (`_token_cache`), sống ~1h, tự refresh khi còn < 60s.
- Guard `_require_hub_user`: verify HUB session token → 401 nếu thiếu/hết hạn.

## A6. Viewer init (frontend [BimViewer.tsx](../frontend/src/components/BimViewer.tsx))

```ts
Autodesk.Viewing.Initializer(
  { env: "AutodeskProduction2", api: "streamingV2",
    getAccessToken: async cb => {
      const t = await fetch(`${API}/api/aps/token`, {headers: authHeaders()});
      cb(t.access_token, t.expires_in);          // token đọc từ backend
    } },
  () => { viewer = new Autodesk.Viewing.GuiViewer3D(el); viewer.start();
          Autodesk.Viewing.Document.load(`urn:${model.urn}`, onOk, onErr); }
);
```

- SDK JS + CSS load từ CDN `developer.api.autodesk.com/modelderivative/v2/viewers/7.*`.
- Sau load: index toàn NTC (`getBulkProperties` MỌI node — dầm/cột giữ param ở node
  CHA, lá "Body" trống) → chip "Soi theo đơn giá" + click element → mã NTC + đơn giá.
- Viewer tự load model ĐẦU TIÊN trong bucket (`models[0]`).

---

# B. Apache Superset 6.1 (BI dashboard embed)

## B0. Kiến trúc container (docker compose `FrontEnd - Superset/`)

| Service | Container | Port | Vai trò |
|---|---|---|---|
| superset | `superset` | `8088` | Web UI + REST API + embed |
| superset-mcp | `superset-mcp` | `127.0.0.1:5008` | MCP built-in 6.1 |
| superset-db | `superset-db` | (nội bộ) | PostgreSQL 16 — metadata DB |
| superset-init | `superset-init` | — | one-shot `db upgrade` + admin + `superset init` |

Image custom `superset-lakehouse:6.1.0` = `apache/superset:6.1.0` + `fastmcp` +
`trino` + `psycopg2` + overlay `custom-assets/` (plugin Newtecons build sẵn).

## B1. Biến môi trường (`FrontEnd - Superset/.env`)

| Biến | Vai trò |
|---|---|
| `SUPERSET_SECRET_KEY` | ký session (openssl rand -base64 42) |
| `GUEST_TOKEN_JWT_SECRET` | ký guest token embed (khác secret trên) |
| `ADMIN_USERNAME/PASSWORD/EMAIL` | tài khoản admin khởi tạo |
| `POSTGRES_USER/PASSWORD/DB` | metadata DB |
| `FRONTEND_ORIGIN` | `http://localhost:3000` — CORS + frame |
| `MCP_SERVICE_HOST/PORT` | `0.0.0.0:5008` |

## B2. superset_config.py — cấu hình cụ thể từng khối ([file](../FrontEnd%20-%20Superset/superset_config.py))

| Khối | Giá trị | Vì sao |
|---|---|---|
| `FEATURE_FLAGS` | `{"EMBEDDED_SUPERSET": True}` | bật nhúng dashboard qua SDK |
| `GUEST_ROLE_NAME` | `Gamma` | role guest token |
| `GUEST_TOKEN_JWT_SECRET` | env | ký JWT guest (embed) |
| `GUEST_TOKEN_JWT_EXP_SECONDS` | `300` | token sống 5 phút (SDK tự refresh) |
| `ENABLE_CORS` + `CORS_OPTIONS.origins` | `localhost:3000` + regex `http://[\w.\-]+:3000` | HUB mở qua LAN vẫn gọi được |
| `CORS_OPTIONS.supports_credentials` | `True` | gửi cookie session |
| `TALISMAN_ENABLED` | `False` | cho phép HUB iframe (Talisman chặn frame-ancestors) |
| `PUBLIC_ROLE_LIKE` | `Gamma` | `?standalone=3` không cần login, né lỗi "Guest cannot modify payload" |
| `ENABLE_PROXY_FIX` | `True` | sau reverse-proxy/LAN |
| `THEME_DARK` | `None` | ÉP light theme (client bật OS dark làm embed tối) |
| `APP_ICON` | logo Newtecons | branding header |
| `GUEST_TOKEN_VALIDATOR_HOOK` | nhét lại `chart_ids` từ request.json | UserSchema strip field lạ → hook chính chủ |
| `CUSTOM_SECURITY_MANAGER` | `NewteconsSecurityManager` | chặn 403 theo `slice_id ∉ chart_ids` |
| theme token `echartsOptionsOverrides` | per viz_type | custom ECharts mọi chart (CHART-2) |

## B3. Guest token per-user (backend [routes_superset.py](../backend/app/routes_superset.py))

Instance này **BỎ QUA JWT Bearer** → phải **session form login + CSRF** để gọi
`/api/v1/security/guest_token/`:

```
1. GET /login/ → lấy csrf_token trong HTML form
2. POST /login/ {username, password, csrf_token}
3. GET /api/v1/security/csrf_token/ → CSRF cho API
4. POST /api/v1/security/guest_token/ {user:{chart_ids}, resources:[dashboard uuid], rls}
   → token JWT (exp 300s)
```

- Phân quyền TỪNG CHART: chart không được xem → `rls {"dataset": X, "clause": "1=0"}`
  (mỗi chart 1 dataset riêng) + claim `user.chart_ids` → SecurityManager chặn slice.
- Backend đọc `role`/`chart_ids` MỚI NHẤT từ Supabase `hub_users` mỗi lần gọi
  (SDK tự refresh ~5 phút) → đổi quyền trên Supabase ăn ngay.

## B4. Embed SDK (frontend [SupersetEmbed.tsx](../frontend/src/components/SupersetEmbed.tsx))

```ts
embedDashboard({
  id: dashboardUuid, supersetDomain, mountPoint,
  fetchGuestToken: async () => (await fetchGuestData()).token,   // refresh token
  dashboardUiConfig: { hideTitle: true, emitDataMasks: true },   // phát dataMask cho host
});
handle.observeDataMask(cb);   // Superset→HUB: click chart → soi model BIM (live)
handle.getScrollSize();       // auto-height: iframe cao đúng nội dung, hết scroll nội bộ
```

- `emitDataMasks:true` (PR #31331) → chiều **Superset→viewer LIVE**.
- Auto-refresh khi Supabase sync: `publishedAt` đổi → re-embed (key remount).

## B5. Custom viz plugin (build từ source)

- 5 viz_type: `newtecons_pie/barbreaks/finance/minibars/stackline`.
- Chip lọc Vùng/Loại hình trong chart: control `region_col`/`type_col` + buildQuery
  fetch cột + `applyChartFilter` client-side.
- Sau khi đổi config chart phải **null query_context** để regen query có cột mới:
  ```bash
  docker exec superset-db psql -U superset -d superset -c \
   "update slices set params=(params::jsonb||'{\"region_col\":\"region\",\"type_col\":\"building_type\"}'::jsonb)::text, query_context=null where id in (2,3);"
  ```
- Pipeline build + bẫy đầy đủ: [.claude/skills/superset-plugin](../.claude/skills/superset-plugin/SKILL.md).

## B6. Dashboard chart (viz_type live)

| # | id | slice_name | viz_type | dataset |
|---|---|---|---|---|
| ① | 1 | Số dự án theo vùng | `newtecons_pie` | v_kpi1 |
| ① | 5 | Bản đồ dự án theo tỉnh | `country_map` | — |
| ② | 2 | Phân bổ khoảng đơn giá/m² | `newtecons_barbreaks` | v_kpi2_band_distribution |
| ③ | 3 | Top dự án đơn giá cao/thấp | `newtecons_finance` | v_kpi3_finance (6) |
| ④ | 4 | TB đơn giá/m² theo đầu mục | `newtecons_minibars` | — |
| ⑤ | 7 | Cơ cấu đơn giá — Stack+Line | `newtecons_stackline` | — |

---

# C. Liên kết APS ↔ Superset (cross-system)

- **Khóa join = `NTC_Code`** (`BoMon-Khoi-ViTri-CauKien-VatLieu`) — không dùng
  externalId viewer (node lá SVF2 = path `0/0/0/0/3`, không phải GlobalId).
- **Superset → Viewer**: `observeDataMask` (live) + menu/tooltip "🧊 Xem 3D" trong
  plugin minibars → `postMessage {type:'ntc-bim-view3d', l1, l2}` (host check origin `:8088`).
- **Viewer → Đơn giá**: click element → `ntcToWg(t1,t4)` → panel đơn giá `/api/kpi/4`.
- Chi tiết mapping T1/T4 + 4 đường tương tác: [aps-bim-superset skill](../.claude/skills/aps-bim-superset/SKILL.md).
