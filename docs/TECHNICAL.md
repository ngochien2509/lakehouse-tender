# TECHNICAL — Luồng kỹ thuật end-to-end · HUB Tra cứu Đơn giá Đấu thầu

> Nguồn: `AgentPrompts/{DATA-CONTRACT-DASHBOARD,ROADMAP-HUB-SUPABASE,TASKS-E2E,MEDIA-STUDIO-SPEC,ORCHESTRATOR,SYSTEM-PROMPT-*}.md`,
> `AgentPrompts/sql/kpi_views.sql`, `design-system/MASTER.md`, `FrontEnd - Superset/*`,
> `backend/app/*.py`, `backend/scripts/mirror_to_superset_db.py`,
> `lakehouse-tender/jobs/{publish_public,sync_supabase}.py`. Cập nhật 2026-07-23.
>
> Nguyên tắc: mọi mô tả bám đúng code/hợp đồng đã có. Phần chưa dựng ghi rõ **(đang dựng — cập nhật sau)**.

---

## 1. Sơ đồ kiến trúc

```mermaid
flowchart TB
  subgraph SRC["Nguồn"]
    SP["SharePoint — BOQ Excel<br/>(Guildline/Document.docx)"]
  end

  subgraph LH["lakehouse-tender (Spark + Iceberg)"]
    BR["bronze_ingest"] --> SI["silver_build / silver_project"]
    SI --> GD["gold_build<br/>(agg_project, agg_proj_wg, BANDS)"]
    GD --> PUB["publish_public.py<br/>mode=overwrite + published_at (giờ VN)"]
  end

  subgraph SERVE["Tầng publish"]
    PG[("PostgreSQL serving<br/>container lh-postgres · host 127.0.0.1:5433<br/>p_agg_project · p_agg_proj_wg")]
    SB[("Supabase (bản sao y)<br/>jyqjjdowyuvsxgixcasp.supabase.co<br/>RLS: anon/authenticated CHỈ ĐỌC")]
  end

  SP --> BR
  PUB -->|JDBC| PG
  PG -->|sync_supabase.py JDBC overwrite + siết RLS| SB
  PG -.->|áp kpi_views.sql| VIEWS1["5 view v_kpi* trên serving"]
  SB -.->|áp kpi_views.sql| VIEWS2["5 view v_kpi* trên Supabase"]

  subgraph A["NHÁNH A — HUB đọc số (mặc định)"]
    BE["FastAPI :8000<br/>đọc Supabase REST PostgREST (anon)<br/>cache 60s + scaffold in-code"]
    FE["Next.js 16 + React 19 :3000<br/>bento 4 KPI + Media Studio + Superset embed"]
    SB -->|REST select=*| BE
    BE -->|/api/kpi 1..4, /api/health| FE
  end

  subgraph B["NHÁNH B — Superset BI embed"]
    MIR["mirror_to_superset_db.py<br/>REST → mirror.sql (SS-1)"]
    SDB[("superset-db (Postgres 16)<br/>DB lakehouse ← mirror + kpi_views")]
    SETUP["setup_superset.py (SS-2)<br/>DB conn Lakehouse Mirror → 4 dataset → 4 chart<br/>→ dashboard id=1 → embed UUID cd3fa116…"]
    SS["Superset 6.1 :8088<br/>dashboard Tra cứu đơn giá đấu thầu"]
    SB -->|force fetch REST| MIR
    MIR -->|docker cp + psql| SDB
    SDB --> SETUP --> SS
    BE -->|/api/superset/guest-token JWT| SS
    SS -->|@superset-ui/embedded-sdk iframe| FE
  end

  subgraph MCP["Automation (chỉ trong phiên Claude Code)"]
    M1["Superset MCP :5008/mcp<br/>execute_sql, generate_dashboard…"]
    M2["Higgsfield MCP<br/>mcp.higgsfield.ai/mcp (media)"]
  end
  M1 -.-> SS
  BE -->|/api/media/* build prompt| M2
```

Bản ASCII rút gọn (khi không render được mermaid):

```
SharePoint BOQ Excel
   │
   ▼  Spark + Iceberg
bronze ─► silver ─► gold ─► publish_public.py (overwrite + published_at VN)
                                     │ JDBC
                                     ▼
                        PostgreSQL serving  (lh-postgres, 127.0.0.1:5433)
                        p_agg_project · p_agg_proj_wg
                          │                         │
        sync_supabase.py  │ (JDBC overwrite         │  mirror_to_superset_db.py
        + siết RLS)       ▼   + verify + RLS)        ▼  (REST → mirror.sql)
                     Supabase (anon RO)         superset-db / DB "lakehouse"
                     + 5 view v_kpi*            + kpi_views → setup_superset.py (SS-2)
                          │                         │  DB conn + 4 dataset + 4 chart
        NHÁNH A           │ REST                    │  + dashboard id=1 + embed UUID
        FastAPI :8000  ◄──┘                         ▼
        (cache 60s)                          Superset 6.1 :8088 (dashboard)
             │ /api/kpi 1..4                        │ guest-token JWT (embedded-sdk)
             ▼ /api/health                          ▼
        Next.js 16 :3000  ◄────── embed iframe ─────┘   (bento 4 KPI + Media + embed)

MCP (chỉ trong phiên Claude Code): Superset MCP :5008/mcp · Higgsfield MCP (media)
```

**Hai nhánh, một biên giới:** hợp đồng API `:8000` là ranh giới duy nhất giữa backend (giữ secret,
logic KPI) và frontend (không biết secret, không quyết pixel) — theo `ORCHESTRATOR.md`.

---

## 2. Schema tầng publish — 2 bảng + 5 view

### 2.1 Hai bảng publish (ghi **OVERWRITE** mỗi lần publish — mọi sửa tay sẽ mất)

**`p_agg_project`** — 1 dòng/dự án:

| Cột | Kiểu | Ghi chú |
|---|---|---|
| project_key, project_id, project_name | int, text, text | khóa + định danh |
| building_type | text | THẬT: `Nhà ở cao tầng` / `Công nghiệp` (đề ghi "Nhà cao tầng"; "Thấp tầng" chưa có data) |
| region | text | Bắc / Trung / Nam (Trung hiện 0 dự án) |
| year | int | có thể null |
| tong_amount | double | VND |
| cfa_m2 | double | tổng diện tích sàn |
| don_gia_m2 | double | **triệu VND/m²** = tong_amount / cfa_m2 / 1e6 |
| band_key, band_label | int, text | 1:`<5` · 2:`5–6` · 3:`6–7` · 4:`≥7` |
| published_at | timestamp | giờ VN (Asia/Ho_Chi_Minh) |

**`p_agg_proj_wg`** — 1 dòng/(building_type × nhóm công tác):

| Cột | Ghi chú |
|---|---|
| building_type | |
| work_group_key, group_l1, group_l2 | nhãn chính xác từ Rulebook `08_dashboard`: `Kết cấu`/{Móng·Dầm sàn·Cột vách·Khác}; `Kết cấu thép`/`(thép)`; `Hoàn thiện`/{Tường·Nền·Trần·Khác} |
| tong_amount, sum_cfa | mẫu số = tổng CFA các dự án cùng loại hình |
| don_gia_m2 | triệu VND/m² |
| published_at | |

**Hiện trạng thật (published_at `2026-07-22 14:56:51`):** `p_agg_project` = 5 dự án
(Bắc 2 / Trung 0 / Nam 3), `p_agg_proj_wg` = 20 dòng (gồm cặp rác `NA, NA` × 2 dòng — KPI④ tự loại).
Dải đơn giá 4.29–7.19 triệu/m².

### 2.2 Năm view `v_kpi*` (logic dashboard sống trong VIEW đè lên 2 bảng)

Định nghĩa: `AgentPrompts/sql/kpi_views.sql` (`CREATE OR REPLACE VIEW`, idempotent). Áp trên **cả**
`serving` **và** Supabase. Scaffold cố định bằng `VALUES` + `LEFT JOIN`/`CROSS JOIN` → thiếu data
thành `0/NULL`, không bao giờ thiếu dòng.

| View | Chỉ số | Kỹ thuật scaffold | Bảo đảm cứng |
|---|---|---|---|
| `v_kpi1_projects_by_region` | ① Tổng dự án theo 3 vùng | `VALUES(Bắc,Trung,Nam)` LEFT JOIN | LUÔN 3 dòng, `so_du_an ≥ 0`, Σ = COUNT(p_agg_project) |
| `v_kpi2_band_distribution` | ② Phân bổ band × loại hình × vùng | bands × types × regions CROSS JOIN, LEFT JOIN counted | full lưới 4 band × N loại hình × 3 vùng |
| `v_kpi3_top_projects` | ③ Top cao/thấp theo loại hình | `RANK() OVER (PARTITION BY building_type)` 2 chiều, `rk ≤ 5` | mỗi loại hình có ≥1 dòng CAO và ≥1 THẤP (cột `chieu`, `hang`) |
| `v_kpi4_avg_by_workgroup` | ④ TB đơn giá/m² theo đầu mục | scaffold 9 dòng (7 required + 2 "Khác" `is_required=false`) CROSS JOIN types | LUÔN 7 đầu mục chuẩn × N loại hình; "Khác" tách riêng |
| `v_kpi_gate` | — (cổng kiểm) | 7 sub-SELECT UNION ALL | 1 dòng/điều kiện: `check_name, passed, detail` — backend `/api/health` PHẢI đọc |

### 2.3 Gate 7 check (logic trong `v_kpi_gate` = `kpi_service.gate()` in-code)

| # | check_name | passed khi | detail |
|---|---|---|---|
| 1 | `kpi1_du_3_vung` | COUNT(v_kpi1) = 3 | phải đúng 3 dòng Bắc/Trung/Nam |
| 2 | `kpi1_khop_tong` | Σ so_du_an = COUNT(p_agg_project) | Σ vùng = tổng dự án publish |
| 3 | `kpi2_full_luoi` | COUNT(v_kpi2) = 4 × 3 × N loại hình | 4 band × 3 vùng × N loại hình |
| 4 | `kpi3_du_2_chieu` | mọi loại hình đều có CAO **và** THẤP | mỗi loại hình có cả 2 chiều |
| 5 | `kpi4_du_7_dau_muc` | COUNT(required) = 7 × N loại hình | 7 đầu mục bắt buộc × N loại hình |
| 6 | `don_gia_duong` | không có `don_gia_m2 ≤ 0` | đơn giá/m² > 0 (GE mirror) |
| 7 | `publish_tuoi_24h` | MAX(published_at) > now() − 24h | dữ liệu publish trong 24h |

Approval GATE 2 của roadmap = `SELECT * FROM v_kpi_gate` phải **7/7 `passed=true`** trước khi build UI.

---

## 3. Hợp đồng API backend (FastAPI :8000)

Base: `http://localhost:8000`. CORS chỉ mở cho `FRONTEND_ORIGIN` (`http://localhost:3000`),
`allow_credentials=true`. Mọi route đọc từ snapshot cache Supabase (§4). Route đã hiện thực trong
`backend/app/`:

| Route | File | Hành vi |
|---|---|---|
| `GET /api/kpi/{n}` (n=1..4) `?building_type=&region=` | `routes_kpi.py` | Trả `{kpi, rows, published_at, data_status}`. n ngoài 1..4 → 422. **KHÔNG BAO GIỜ 404/500**: Supabase down → scaffold đủ dòng (0/NULL) + header `X-Data-Status: degraded`. `building_type`/`region` lọc KPI②③④. |
| `GET /api/published-at` | `routes_kpi.py` | `{published_at, data_status}` — cho frontend poll 60s. |
| `GET /api/superset/guest-token` `?dashboard_uuid=` | `routes_superset.py` | Login service-account (`/security/login` JWT → `/security/csrf_token/`) → `POST /security/guest_token/` (user `hub_guest`, resource dashboard). **ĐÃ VERIFY**: trả JWT thật cho UUID `cd3fa116-24b1-474d-a4c6-c94a7647e7ee` (điền sẵn `backend/.env`). Nếu `SUPERSET_DASHBOARD_EMBED_UUID` rỗng → **503**; Superset không phản hồi → 503. |
| `GET /api/media/prompt-preview` `?kind=image\|video` | `routes_media.py` | Build prompt data-driven từ KPI① + dải đơn giá (SỐ THẬT `n_bac/n_trung/n_nam`, `min/max_dgm2`). Trả `{kind, prompt, data_snapshot, published_at, data_status}`. KHÔNG generate. |
| `POST /api/media/generate` | `routes_media.py` | **501** + hướng dẫn: generate thật chạy qua Higgsfield MCP trong phiên Claude Code (OAuth không nằm ở backend) → đúng approval-gate. |
| `GET /api/health` | `main.py` | `{status, supabase, superset, published_at, gate[7], gate_summary}`. `status=ok` chỉ khi Supabase `ok` **và** 7/7 gate PASS; ngược lại `degraded`. Superset dò qua `GET /health`. |

**Chưa hiện thực (spec/hợp đồng có, chờ dựng):**
- `GET /api/media/list` (gallery `generated/index.json`) — MEDIA-STUDIO-SPEC §2. **(đang dựng — cập nhật sau)**
- `GET /api/charts/{name}`, `POST /api/mcp/superset/{tool}` — SYSTEM-PROMPT-BACKEND §HỢP ĐỒNG. **(đang dựng — cập nhật sau)**
- `/api/health` hiện chỉ báo `supabase` + `superset`; contract nêu thêm `mcp/trino/lh-postgres` + latency ms — **(mở rộng sau)**.

### 3.1 Seed Superset (SS-2) — `backend/scripts/setup_superset.py` ✅ ĐÃ CHẠY

Script idempotent (tìm theo tên → tạo nếu chưa có) dựng toàn bộ asset Superset qua REST admin API:

| Bước | Tạo ra | Giá trị thật |
|---|---|---|
| DB connection | `Lakehouse Mirror` | `postgresql+psycopg2://superset:superset@superset-db:5432/lakehouse` |
| 4 dataset (schema `public`) | từ view `v_kpi1..4` | `table_name` = tên view |
| 4 chart | ① `pie` (donut) · ② `echarts_timeseries_bar` · ③ `table` · ④ `table` | gắn vào dashboard id=1 |
| Dashboard | `Tra cứu đơn giá đấu thầu` | **id=1**, `published=true` |
| Embedded | UUID (POST `/dashboard/{id}/embedded`, `allowed_domains:[]`) | **`cd3fa116-24b1-474d-a4c6-c94a7647e7ee`** |

Sau khi chạy, in UUID → điền `backend/.env` (`SUPERSET_DASHBOARD_EMBED_UUID`) và
`frontend/.env.local` (`NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID`). **Quyền Gamma:** role guest `Gamma`
được cấp `all_datasource_access` bằng **SQL trực tiếp vào metadata DB Superset** (bảng
`ab_permission_view_role`) — bước ngoài script, làm 1 lần rồi restart `superset` để nạp quyền.

### 3.2 Frontend (Next.js 16) ✅ ĐÃ DỰNG — `npm run build` PASS

Stack: **Next.js 16.2.11 + React 19.2.4 + Tailwind v4 + echarts 6.1 + @superset-ui/embedded-sdk 0.4**
(React Compiler bật). Thư mục `frontend/src/`:

| File | Vai trò |
|---|---|
| `lib/api.ts` | client + interface `Kpi1..4Row`, `fetchKpi/fetchPublishedAt/fetchMediaPrompt/fetchGuestToken` (base `NEXT_PUBLIC_API_URL`) |
| `lib/useKpi.ts` | hook fetch KPI n + **poll `/api/published-at` 60s**, refetch khi `published_at` đổi (không Realtime); backend mất → giữ data cũ |
| `lib/theme.hub.ts` | ECharts theme `hub` theo tokens MASTER §3 (xanh dương) |
| `components/EChart.tsx` | wrapper ECharts | 
| `components/{Kpi1Regions,Kpi2Heatmap,Kpi3TopBars,Kpi4Table}.tsx` | 4 thành phần KPI bất biến |
| `components/{BentoCard,MediaStudio,SupersetEmbed}.tsx` | thẻ bento · Media Studio (prompt số thật + confirm) · embed dashboard qua `embedDashboard()` + `fetchGuestToken` (hideTitle/hideTab, fallback link :8088 khi lỗi) |
| `app/{layout,page}.tsx`, `app/globals.css` | bento grid 12 cột + topbar health widget (`/api/health` gate_summary + published_at) + hero ambient (`public/media/ambient-loop.mp4`, fallback CSS orb) |

Cấu hình `frontend/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:8000` ·
`NEXT_PUBLIC_SUPERSET_URL=http://localhost:8088` ·
`NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID=cd3fa116-24b1-474d-a4c6-c94a7647e7ee`.
Logo công ty: `public/brand/logo.png`. Media slot: `public/media/`.

> ⚠️ `frontend/AGENTS.md` cảnh báo Next.js 16 có breaking changes so với training data — đọc
> `node_modules/next/dist/docs/` trước khi sửa code frontend.

Ví dụ shape (data thật):

```bash
curl -s http://localhost:8000/api/kpi/1 | jq
# { "kpi":1, "rows":[
#     {"thu_tu":1,"region":"Bắc","so_du_an":2},
#     {"thu_tu":2,"region":"Trung","so_du_an":0},
#     {"thu_tu":3,"region":"Nam","so_du_an":3} ],
#   "published_at":"2026-07-22T14:56:51", "data_status":"ok" }
```

---

## 4. Cache + cơ chế refresh

Cài đặt tại `backend/app/supabase_client.py` (`SupabaseCache`) + `config.py`.

- **In-memory TTL:** `CACHE_TTL_SECONDS = 60`. `cache.get()` dùng `time.monotonic()`; còn trong TTL →
  trả snapshot cũ, không gọi Supabase. Mỗi request đọc 2 bảng `select=*` qua REST PostgREST (header
  `apikey` + `Authorization: Bearer` = publishable/anon key).
- **Stale-while-revalidate:** khi fetch lỗi (Supabase down/timeout) → nếu đã có snapshot cũ thì giữ
  data cũ nhưng đổi `status="degraded"`; nếu chưa từng có → snapshot rỗng `status="degraded"`. Route
  KPI vẫn trả scaffold đủ dòng + header `X-Data-Status: degraded` — **không bao giờ 404/500**.
- **Invalidate theo `published_at`:** snapshot lấy `MAX(published_at)`. Frontend poll
  `GET /api/published-at` (hoặc Supabase `select=published_at&limit=1`) mỗi **60s**; khi `published_at`
  đổi → refetch 2 bảng + cross-fade chart (không remount). `force=True` bỏ qua TTL (mirror script dùng).
- **Vì sao KHÔNG dùng Supabase Realtime:** 2 bảng bị **overwrite (drop/recreate)** mỗi lần
  `sync_supabase.py` chạy → publication membership của Realtime mất sau mỗi sync. Poll `published_at`
  60s là chuẩn thay thế (DATA-CONTRACT §4b).

---

## 5. Các quyết định kỹ thuật quan trọng + lý do

| Quyết định | Lý do | Vị trí |
|---|---|---|
| **Mirror REST → superset-db** thay vì nối Superset thẳng vào Supabase | Superset cần SQL/JDBC connection; Supabase **DB password chưa có** — publishable key chỉ dùng cho REST, không dùng cho JDBC. Nên: đọc REST → sinh `mirror.sql` → nạp vào `superset-db` (DB `lakehouse`) → áp `kpi_views.sql` → Superset dùng dataset = view. | `backend/scripts/mirror_to_superset_db.py`; TASKS-E2E |
| **`.option("truncate","true")`** khi publish/sync | Spark JDBC `mode=overwrite` mặc định **DROP** bảng → mọi view `v_kpi*` phụ thuộc sẽ vỡ ở lần publish kế. `truncate=true` chỉ xóa dữ liệu, giữ bảng + view. ⚠️ **Patch thuộc nhóm data**, áp tại `publish_public.py:26` và `sync_supabase.py:77` **TRƯỚC** khi tạo view; backend chỉ cảnh báo qua gate, không tự sửa repo lakehouse. (Hiện code lakehouse chưa có option này.) | `lakehouse-tender/jobs/*` |
| **Scaffold `VALUES` + `LEFT JOIN`** trong mọi view/`kpi_service` | Đảm bảo 4 KPI LUÔN đủ dòng kể cả khi thiếu data (Trung 0 dự án, year null, chỉ 2/3 loại hình có mặt) → UI không bao giờ ẩn card, chỉ hiện 0/NULL. | `kpi_views.sql`, `kpi_service.py` |
| **Backend đọc thẳng Supabase REST (anon)** thay vì nối `serving :5433` | Nhánh nhẹ cho đồ án (GATE 4-lite): anon key an toàn expose (RLS đã khóa chỉ đọc), không cần mở port DB nội bộ. Logic view được **port sang in-code** (`kpi_service.py` = bản sao `kpi_views.sql`) để chạy độc lập kể cả khi Supabase chưa áp view. | `supabase_client.py`, `kpi_service.py` |
| **Guest token qua backend, role Gamma, TTL 300s** | Frontend `fetchGuestToken` chỉ gọi `/api/superset/guest-token`; admin cred + JWT secret không rời backend. `superset_config.py`: `EMBEDDED_SUPERSET=True`, `GUEST_ROLE_NAME=Gamma`, `GUEST_TOKEN_JWT_EXP_SECONDS=300`, `TALISMAN_ENABLED=False` (dev, cho iframe). Backend cache token TTL ngắn (~4 phút). | `routes_superset.py`, `superset_config.py` |
| **Generate media = 501, chạy qua MCP** | OAuth Higgsfield sống trong phiên Claude Code, backend không giữ token → generate thật do Claude chạy sau khi user confirm; backend chỉ build prompt data-driven. Đúng approval-gate BurgerLab: prompt trước → duyệt → mới tiêu credit. | `routes_media.py`, MEDIA-STUDIO-SPEC |
| **MCP quản trị Supabase KHÔNG áp được lên project DE01** | MCP `supabase` trong phiên thuộc org cá nhân; DDL (`kpi_views.sql`) trên project lớp phải do owner chạy trong Supabase SQL Editor, **sau** khi đã patch `truncate=true`. | DATA-CONTRACT §4b |

---

## 6. Hạ tầng & cổng (tham chiếu nhanh)

| Thành phần | Container | Cổng | Ghi chú |
|---|---|---|---|
| Superset UI | `superset` | `8088` | admin/admin (dev) |
| Superset MCP | `superset-mcp` | `127.0.0.1:5008` | `superset mcp run`, endpoint `/mcp` |
| Superset metadata DB | `superset-db` | (nội bộ 5432) | Postgres 16; mirror nạp DB `lakehouse` trong container này |
| Backend FastAPI | — | `8000` | `uvicorn app.main:app`; `/api/health` = ok, gate **7/7 PASS** |
| Frontend Next.js | — | `3000` | Next.js 16 + React 19; `npm run build` PASS; embed UUID `cd3fa116…` |
| lakehouse serving | `lh-postgres` | `127.0.0.1:5433` | Postgres `serving`; Superset dùng `host.docker.internal:5433` |
| Supabase | (cloud) | 443 | `jyqjjdowyuvsxgixcasp.supabase.co`, anon RO |

Cấu hình gốc: `FrontEnd - Superset/.env` (secret + MCP + Trino/lh-postgres), `backend/.env`
(Supabase URL/key + Superset cred + `SUPERSET_DASHBOARD_EMBED_UUID=cd3fa116…` đã điền sau SS-2) và
`frontend/.env.local` (API/Superset URL + embed UUID).

Xem vận hành chi tiết: [`OPERATIONS.md`](./OPERATIONS.md).
