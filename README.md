# HUB Tra cứu Đơn giá Đấu thầu — Newtecons × MindX (Data Engineer Capstone)

Hệ thống E2E từ dữ liệu BOQ tới dashboard: **Spark + Iceberg lakehouse → Supabase
publish → FastAPI → Superset 6.1 (5 viz plugin Newtecons) → HUB Next.js 16**
với đăng nhập thật + **phân quyền TỪNG CHART theo tài khoản** trong 1 dashboard.

## 🚀 Chạy hệ thống trên máy mới

**→ Làm theo từng bước trong [DEPLOYMENT.md](./DEPLOYMENT.md)** — hướng dẫn đầy đủ
clone, cấu hình `.env`, lệnh Docker dựng Superset (kèm restore metadata dump),
chạy backend + frontend, tài khoản đăng nhập và bảng xử lý sự cố.

Tóm tắt 5 phút (chi tiết + thứ tự chuẩn xem DEPLOYMENT.md):

```powershell
git clone https://github.com/ngochien2509/lakehouse-tender.git
cd lakehouse-tender
# 1) copy 3 file *.env.example -> .env / .env.local, doi secret ben trong

# 2) Superset (Docker) — restore metadata TRUOC khi app chay
cd "FrontEnd - Superset"
docker compose build
docker compose up -d superset-db
cmd /c "docker exec -i superset-db psql -U superset -d postgres < superset-metadata.sql"
docker compose up -d          # http://localhost:8088 (admin/admin)

# 3) Backend API
cd ..\backend && pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# 4) Frontend HUB
cd ..\frontend && npm install && npm run dev   # http://localhost:3000
```

## Cấu trúc repo

| Thư mục | Nội dung |
|---|---|
| `jobs/` `conf/` `docker/` `rules/` `answers/` | Pipeline Spark + Iceberg + Airflow (bronze→silver→gold→publish) |
| `backend/` | FastAPI :8000 — KPI API, auth HUB (Supabase `hub_users`), guest token per-chart |
| `frontend/` | Next.js 16 :3000 — hero 3D, bản đồ 3 miền, embed Superset SDK |
| `FrontEnd - Superset/` | Docker Superset 6.1 + plugin 5 viz Newtecons + `superset-metadata.sql` |
| `AgentPrompts/` `docs/` `design-system/` | Đặc tả, tài liệu kỹ thuật, design token |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | **Hướng dẫn triển khai máy mới (đọc đầu tiên)** |

## Tài khoản demo (phân quyền per-chart, chỉnh trên Supabase `hub_users`)

| Tài khoản | Mật khẩu | Quyền |
|---|---|---|
| `admin` / `philong.pham` | `admin` / `long@123` | full 6 chart |
| `hien.nguyenngoc` | `hien@123` | chỉ cụm ① (pie + bản đồ) |
| `chuc.nguyenngoc` | `chuc@123` | chỉ chart ④ |
