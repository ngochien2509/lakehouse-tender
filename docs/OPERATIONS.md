# OPERATIONS — Runbook vận hành · HUB Tra cứu Đơn giá Đấu thầu

> Hướng dẫn cho người mới: khởi động hạ tầng → chạy backend → refresh data → chạy frontend →
> xử lý sự cố. Nguồn: `ORCHESTRATOR.md`, `FrontEnd - Superset/{README,docker-compose,.env}`,
> `backend/*`, `backend/scripts/mirror_to_superset_db.py`. Kiến trúc: [`TECHNICAL.md`](./TECHNICAL.md).
>
> Shell mặc định của môi trường: **PowerShell 5.1** (lưu ý encoding — xem §6). Lệnh Docker/curl chạy được ở cả PowerShell lẫn bash.

---

## 0. Bảng cổng + credential (tham chiếu)

| Thành phần | URL / Host | Credential | Ghi chú |
|---|---|---|---|
| Superset UI | http://localhost:8088 | `admin` / `admin` | **dev-only**, đổi trong `FrontEnd - Superset/.env` |
| Superset MCP | http://localhost:5008/mcp | — | chỉ bind `127.0.0.1` |
| Backend FastAPI | http://localhost:8000 | — | `/api/health` (gate 7/7 PASS), `/api/kpi/1..4` |
| Frontend Next.js | http://localhost:3000 | — | Next.js 16; `npm run dev`; embed UUID `cd3fa116…` |
| Superset dashboard | http://localhost:8088/superset/dashboard/1/ | admin/admin | "Tra cứu đơn giá đấu thầu" id=1 (SS-2) |
| lakehouse serving | 127.0.0.1:5433 | (điền `.env` mục 5) | Postgres `serving`; từ container Superset: `host.docker.internal:5433` |
| Supabase | jyqjjdowyuvsxgixcasp.supabase.co | anon (publishable key trong `.env`) | chỉ đọc (RLS) |

⚠️ `admin/admin`, secret trong `.env` là **dev-only** — không dùng cho production, không commit key thật ra ngoài.

---

## 1. Khởi động hạ tầng Superset (Docker)

Thứ tự theo `ORCHESTRATOR.md`: Docker → Superset → backend → frontend.

```powershell
# 1. Bật Docker Desktop trước (đợi engine "Running")

# 2. Dựng stack Superset (Superset UI :8088, MCP :5008, superset-db nội bộ)
cd "d:\lakehouse-tender\FrontEnd - Superset"
docker compose up -d --build     # lần đầu (build image superset-lakehouse:6.1.0)
docker compose up -d             # các lần sau

# 3. Kiểm tra
docker compose ps                # 4 service: superset (healthy), superset-mcp, superset-db, superset-init (exited 0)
```

**Verify:**
- Superset: mở http://localhost:8088 → đăng nhập `admin` / `admin`.
- MCP: `curl http://localhost:5008/mcp` (chỉ nghe `127.0.0.1`) — Claude Code tự nhận qua `.mcp.json`.
- Dừng: `docker compose down` (giữ data) · `docker compose down -v` (XÓA metadata DB).

---

## 2. Chạy backend (FastAPI :8000)

```powershell
cd "d:\lakehouse-tender\backend"
python -m venv .venv; .\.venv\Scripts\Activate.ps1     # lần đầu
pip install -r requirements.txt                        # fastapi, uvicorn, httpx, python-dotenv, pytest

# Chạy dev server (đọc backend/.env)
python -m uvicorn app.main:app --reload --port 8000
```

**Verify:**
```powershell
curl http://localhost:8000/api/health          # {status, supabase, superset, gate[7], gate_summary}
curl "http://localhost:8000/api/kpi/1"         # 3 dòng Bắc/Trung/Nam (2/0/3)
```

**Chạy test:**
```powershell
cd "d:\lakehouse-tender\backend"
python -m pytest tests/ -v
# Kỳ vọng: test_kpi_service (kpi1 2/0/3 Σ=5, kpi2 24 dòng, kpi3 2 chiều, kpi4 14 required, gate 7)
#          + test_routes (kpi không 404, media prompt số thật, generate 501, guest-token 503)
```

---

## 3. Refresh data mirror sang Superset (nhánh B)

Chạy lại bất kỳ lúc nào để đồng bộ số liệu mới nhất từ Supabase vào DB của Superset (idempotent:
DROP CASCADE + CREATE + INSERT + views). Lệnh lấy đúng từ docstring `mirror_to_superset_db.py`.

```powershell
# 1. Sinh mirror.sql (đọc Supabase REST force=True → backend/scripts/mirror.sql, UTF-8 không BOM)
cd "d:\lakehouse-tender\backend"
python scripts\mirror_to_superset_db.py
# OK: ...\mirror.sql (5 du an, 20 dong wg, published_at=2026-07-22 14:56:51)
# (Nếu đọc Supabase lỗi → script dừng, KHÔNG ghi mirror rỗng)

# 2. Nạp vào container superset-db (DB đích: lakehouse)
docker cp scripts\mirror.sql superset-db:/tmp/mirror.sql
docker exec superset-db psql -U superset -d lakehouse -f /tmp/mirror.sql
```

> Lưu ý: DB đích `lakehouse` nằm trong container `superset-db` (theo docstring script), tách khỏi
> DB metadata `superset`.

### 3b. Seed / cập nhật Superset (SS-2 — `setup_superset.py`) ✅ ĐÃ CHẠY

Dựng DB connection "Lakehouse Mirror" → 4 dataset (v_kpi1..4) → 4 chart → dashboard id=1 → embed UUID.
Idempotent (tìm theo tên, tạo/PUT nếu cần) — **chạy lại mỗi khi đổi chart/dataset**:

```powershell
cd "d:\lakehouse-tender\backend"
python scripts\setup_superset.py
# database   : Lakehouse Mirror (id=...)
# dataset    : v_kpi1_projects_by_region (id=...)  ... (4 dataset)
# dashboard  : Tra cứu đơn giá đấu thầu (id=1)
# chart      : ① Số dự án theo vùng (id=...)  ... (4 chart)
# EMBED UUID : cd3fa116-24b1-474d-a4c6-c94a7647e7ee
```

- In ra UUID → điền `backend/.env` (`SUPERSET_DASHBOARD_EMBED_UUID`) + `frontend/.env.local`
  (`NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID`) → restart uvicorn + `npm run dev`. (Đã điền sẵn giá trị hiện tại.)
- **Quyền Gamma (làm 1 lần):** cấp `all_datasource_access` cho role guest `Gamma` bằng SQL trực tiếp
  vào metadata DB Superset (bảng `ab_permission_view_role`), rồi `docker restart superset` để nạp quyền.

---

## 4. Chạy frontend (Next.js 16 :3000) ✅ ĐÃ DỰNG

Stack: Next.js 16.2.11 + React 19.2.4 + Tailwind v4 + echarts 6.1 + @superset-ui/embedded-sdk.

```powershell
cd "d:\lakehouse-tender\frontend"
npm install          # lần đầu
npm run dev          # http://localhost:3000
npm run build        # verify production build (GATE 5) — hiện PASS
```

**Verify:** mở http://localhost:3000 → bento 4 KPI (số thật 2/0/3), Media Studio, Superset embed,
topbar health widget (gate 7/7 + published_at).

Cấu hình `frontend/.env.local` (đã điền sẵn):
`NEXT_PUBLIC_API_URL=http://localhost:8000` · `NEXT_PUBLIC_SUPERSET_URL=http://localhost:8088` ·
`NEXT_PUBLIC_SUPERSET_DASHBOARD_UUID=cd3fa116-24b1-474d-a4c6-c94a7647e7ee`. Nếu UUID rỗng →
SupersetEmbed hiện fallback + link :8088. Logo: `public/brand/logo.png`; ambient: `public/media/ambient-loop.mp4` (thiếu → fallback CSS orb).

> ⚠️ `frontend/AGENTS.md`: Next.js 16 có breaking changes — đọc `node_modules/next/dist/docs/` trước khi sửa code.

---

## 5. Checklist sự cố thường gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `docker compose` báo *cannot connect to the Docker daemon* | Docker Desktop engine chưa chạy | Mở Docker Desktop, đợi trạng thái **Running**, chạy lại |
| Port bận (`bind: address already in use` 8088/8000/3000/5008/5433) | Tiến trình cũ còn giữ cổng | `netstat -ano \| findstr :8000` → `taskkill /PID <pid> /F`; hoặc đổi cổng (`--port`) |
| `/api/health` trả `supabase: degraded`, KPI có header `X-Data-Status: degraded` | Supabase down/timeout hoặc mất mạng | Data vẫn trả scaffold cũ (stale-while-revalidate) — KHÔNG crash. Kiểm mạng + `SUPABASE_URL/KEY` trong `backend/.env`; đợi cache refetch (≤60s) |
| Gate FAIL (không đủ 7/7) | Thiếu dữ liệu / view chưa áp / publish > 24h | Đọc chi tiết: `curl http://localhost:8000/api/health` → xem mảng `gate[].passed/detail`. `publish_tuoi_24h=false` là bình thường nếu pipeline chưa chạy hôm nay |
| Superset embed **401 / 403** trên frontend | Guest token sai/hết hạn, hoặc role Gamma thiếu quyền datasource | (1) Kiểm role guest **Gamma** có `all_datasource_access` — nếu vừa cấp qua SQL (`ab_permission_view_role`) phải **`docker restart superset`** để nạp. (2) `SUPERSET_DASHBOARD_EMBED_UUID` trong `backend/.env` phải điền (rỗng → route trả **503**). (3) `superset_config.py: GUEST_ROLE_NAME=Gamma`, token sống 300s — frontend refetch trước khi hết hạn. Test nhanh: `curl http://localhost:8000/api/superset/guest-token` phải trả JWT |
| Guest-token trả **503** *"Chưa cấu hình SUPERSET_DASHBOARD_EMBED_UUID"* | `backend/.env` bị xóa UUID / dashboard chưa seed | Chạy lại SS-2 `python scripts\setup_superset.py` → copy `EMBED UUID` vào `backend/.env` (`SUPERSET_DASHBOARD_EMBED_UUID`) → restart uvicorn. Giá trị hiện tại: `cd3fa116-24b1-474d-a4c6-c94a7647e7ee` |
| Tiếng Việt hỏng / lỗi khi tạo file bằng PowerShell 5.1 | PowerShell 5.1 mặc định ghi **UTF-8 có BOM** (hoặc ANSI với `Set-Content`) | Script `mirror_to_superset_db.py` đã ghi **UTF-8 không BOM** + `SET client_encoding='UTF8'` trong SQL. Khi tự viết file: `Out-File -Encoding utf8` / đọc fixture bằng `utf-8-sig`. Tránh `>`/`Set-Content` không chỉ encoding |
| `docker exec ... psql` báo *database "lakehouse" does not exist* | DB đích chưa được tạo trong `superset-db` | Tạo trước: `docker exec superset-db psql -U superset -d superset -c "CREATE DATABASE lakehouse;"` rồi chạy lại bước nạp §3 |
| pytest fail ở `test_media_prompt_has_real_numbers` | Fixture lệch data thật | Fixture cố định (2/0/3, dgm2 4.29–7.19) — nếu đổi data nguồn phải cập nhật `backend/tests/fixtures/*.json` |

---

## 6. Ghi chú encoding (PowerShell 5.1)

- Đọc JSON/SQL tiếng Việt: dùng `utf-8-sig` (bỏ BOM) như `kpi_service`/tests đã làm.
- Ghi file cho tool khác đọc: `Out-File -Encoding utf8` hoặc để script Python ghi (`encoding="utf-8", newline="\n"`).
- SQL nạp vào Postgres luôn mở đầu bằng `SET client_encoding = 'UTF8';` (mirror.sql đã có sẵn).

---

## 7. Trình tự khởi động chuẩn (tóm tắt)

```
1. Docker Desktop  →  Running
2. cd "FrontEnd - Superset" && docker compose up -d      →  verify :8088 (admin/admin) + :5008
3. cd backend && python -m uvicorn app.main:app --port 8000   →  verify /api/health (gate 7/7)
4. (refresh khi cần) python scripts\mirror_to_superset_db.py → docker cp + psql  [nhánh B]
   (đổi chart) python scripts\setup_superset.py            → cập nhật dataset/chart/dashboard
5. cd frontend && npm run dev   →  :3000   (bento 4 KPI + Media + Superset embed)
```
