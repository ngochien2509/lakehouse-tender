# HUB Tra cứu Đơn giá Đấu thầu — Hướng dẫn chạy trên máy mới

Hệ thống gồm 4 tầng chạy cùng lúc:

| Tầng | Công nghệ | Port | Thư mục |
|---|---|---|---|
| Frontend HUB | Next.js 16 | :3000 | `frontend/` |
| Backend API | FastAPI (uvicorn) | :8000 | `backend/` |
| BI Dashboard | Superset 6.1 (Docker, 4 container) | :8088 (+ MCP :5008) | `FrontEnd - Superset/` |
| Data pipeline | Spark + Iceberg + Airflow (tùy chọn) | :5433 (lh-postgres) | gốc repo (`jobs/`, `conf/`, `docker/`…) |

Dữ liệu serving lấy từ **Supabase publish layer** (cloud, RLS anon read-only) —
máy mới KHÔNG cần chạy pipeline Spark vẫn đủ dữ liệu chạy toàn bộ HUB + Superset.

## 0. Yêu cầu máy

- **Docker Desktop** (WSL2 trên Windows) — cho Superset
- **Node.js ≥ 20** + npm — cho frontend
- **Python ≥ 3.12** + pip — cho backend
- **Git**

## 1. Clone + cấu hình env

```bash
git clone https://github.com/ngochien2509/lakehouse-tender.git
cd lakehouse-tender
```

Tạo 3 file env từ mẫu (Windows dùng `copy`, Linux/Mac dùng `cp`):

```bash
copy "backend\.env.example"              "backend\.env"
copy "FrontEnd - Superset\.env.example"  "FrontEnd - Superset\.env"
copy "frontend\.env.local.example"       "frontend\.env.local"
```

Mở 2 file vừa tạo và **đổi các secret** (giá trị Supabase/UUID giữ nguyên):

- `backend/.env` → `HUB_AUTH_SECRET` = chuỗi ngẫu nhiên dài
- `FrontEnd - Superset/.env` → `SUPERSET_SECRET_KEY` và `GUEST_TOKEN_JWT_SECRET`
  (sinh bằng `openssl rand -base64 42`, mỗi cái một chuỗi khác nhau)

## 2. Superset (Docker) — thứ tự lệnh QUAN TRỌNG

Metadata Superset (dashboard, 6 chart plugin Newtecons, datasets, phân quyền,
embedded UUID) đã dump sẵn ở `FrontEnd - Superset/superset-metadata.sql` —
restore TRƯỚC khi cho app chạy để mọi thứ y hệt máy gốc.

```powershell
cd "FrontEnd - Superset"

# 2.1 Build image (Dockerfile đã COPY sẵn custom-assets — frontend Superset
#     build sẵn kèm 5 viz plugin Newtecons, KHÔNG cần build lại từ source)
docker compose build

# 2.2 Chạy MỖI database trước
docker compose up -d superset-db

# 2.3 Restore metadata (đợi ~10s cho postgres sẵn sàng rồi chạy)
#     Windows PowerShell:
cmd /c "docker exec -i superset-db psql -U superset -d postgres < superset-metadata.sql"
#     Linux / macOS:
#     docker exec -i superset-db psql -U superset -d postgres < superset-metadata.sql

# 2.4 Chạy phần còn lại (superset-init sẽ migrate no-op rồi thoát)
docker compose up -d

# 2.5 Đợi healthy rồi kiểm tra
curl http://localhost:8088/health        # → OK
```

Đăng nhập Superset: `http://localhost:8088` — **admin / admin**.
Dashboard "Tra cứu đơn giá đấu thầu" (id=1) phải hiện đủ 6 chart có dữ liệu
(dữ liệu mirror nằm luôn trong file dump; muốn refresh theo Supabase mới nhất
thì chạy bước 3.3).

## 3. Backend FastAPI (:8000)

```powershell
cd backend
pip install -r requirements.txt

# 3.1 Chạy server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# 3.2 Kiểm tra (terminal khác)
curl http://localhost:8000/api/health    # → status ok · gate 7/7

# 3.3 (Tùy chọn) refresh mirror Superset theo Supabase mới nhất
python scripts/mirror_to_superset_db.py
```

## 4. Frontend HUB (:3000)

```powershell
cd frontend
npm install
npm run dev          # dev; hoặc: npm run build && npm run start
```

Mở `http://localhost:3000`, đăng nhập bằng tài khoản HUB (bảng `hub_users`
trên Supabase — phân quyền TỪNG CHART, chỉnh cột `role`/`chart_ids` là đổi quyền):

| Tài khoản | Mật khẩu | Quyền |
|---|---|---|
| `admin` | `admin` | thấy đủ 6 chart |
| `philong.pham` | `long@123` | thấy đủ 6 chart |
| `hien.nguyenngoc` | `hien@123` | chỉ cụm ① (pie + bản đồ) |
| `chuc.nguyenngoc` | `chuc@123` | chỉ chart ④ |

## 5. Chạy nhanh cả hệ (Windows)

Sau khi setup xong lần đầu, các lần sau chỉ cần:

```powershell
.\start-hub.ps1     # docker start superset + uvicorn :8000 + next dev :3000
```

(Có thể gắn vào Task Scheduler chạy ONLOGON như máy gốc — task "HUB-AutoStart".)

## 6. Sự cố thường gặp

| Triệu chứng | Nguyên nhân / cách xử lý |
|---|---|
| Chart Superset treo "Waiting on Lakehouse Mirror" | Lần load đầu sau restart — F5 lại; nếu vẫn treo, chạy `python backend/scripts/mirror_to_superset_db.py` |
| Ô chart hiện "Giới hạn quyền" trong HUB | Đúng thiết kế — tài khoản chưa được cấp chart đó (sửa `chart_ids` trong bảng `hub_users` Supabase, ăn sau ~5 phút khi guest token refresh) |
| Embed HUB trắng / 401 | Backend :8000 chưa chạy, hoặc chưa đổi `HUB_AUTH_SECRET` giữa các máy → đăng xuất đăng nhập lại |
| Port 3000/8000 bận | `Get-NetTCPConnection -LocalPort 3000 -State Listen` tìm PID rồi stop |
| Muốn sửa/ thêm viz plugin Newtecons | Cần build frontend Superset từ source: `git clone --depth 1 --branch 6.1.0 https://github.com/apache/superset .superset-src` rồi chạy `FrontEnd - Superset/build-plugin.ps1` → `deploy-plugin.ps1` (chi tiết: `docs/CHART-CUSTOM-GUIDE.md`) |
| Đổi máy chủ/domain | Client tự bám hostname trình duyệt (localhost lẫn IP LAN đều chạy); chỉ khi deploy domain thật mới cần set `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SUPERSET_URL` trong `frontend/.env.local` |

## 7. Cấu trúc repo

```
backend/               FastAPI — KPI API, auth HUB (Supabase hub_users), guest token per-user
frontend/              Next.js 16 — hero 3D, bản đồ ECharts, embed Superset SDK
FrontEnd - Superset/   docker-compose + superset_config.py + plugin Newtecons (5 viz)
                       + custom-assets (frontend Superset build sẵn) + superset-metadata.sql
jobs/ conf/ docker/    Pipeline Spark + Iceberg + Airflow (gốc repo — tùy chọn,
rules/ answers/ …      serving đã có Supabase nên không bắt buộc chạy; cần .env riêng
                       theo .env.example ở gốc repo)
AgentPrompts/          Đặc tả hệ thống (DATA-CONTRACT, ROADMAP, TASKS-E2E)
docs/                  TECHNICAL.md, OPERATIONS.md, CHART-CUSTOM-GUIDE.md
design-system/         MASTER.md — token màu/typography HUB
```
