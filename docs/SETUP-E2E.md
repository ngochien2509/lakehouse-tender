# ⚙️ Cấu hình E2E — từ clone tới chạy full hệ

Hướng dẫn dựng toàn bộ HUB trên máy mới: Supabase → FastAPI → Superset → Next.js → BIM 3D (APS).

## 0. Yêu cầu

| Thành phần | Phiên bản / ghi chú |
|---|---|
| Windows 10/11 + Docker Desktop | WSL2 backend (Superset chạy container) |
| Node.js | ≥ 20 (Next.js 16) |
| Python | 3.13 (FastAPI + scripts) |
| Tài khoản Supabase | dùng project publish có sẵn trong `.env.example` (anon read-only) hoặc project riêng |
| Tài khoản Autodesk APS | app **Server-to-Server** tại https://aps.autodesk.com → lấy Client ID/Secret (cho tab BIM 3D) |

```powershell
git clone https://github.com/Long0308/hub-tra-cuu-don-gia-dau-thau.git
cd hub-tra-cuu-don-gia-dau-thau
```

## 1. Backend FastAPI (:8000)

```powershell
cd backend
Copy-Item .env.example .env
# Mở .env điền:
#  - HUB_AUTH_SECRET: chuỗi ngẫu nhiên 48 hex (lệnh sinh có sẵn trong file)
#  - APS_CLIENT_ID / APS_CLIENT_SECRET: từ app APS (mục 0)
#  - Các giá trị Supabase/Superset giữ nguyên nếu dùng project mặc định
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Verify: `http://localhost:8000/api/health` → `status: ok`, `gate_summary: 7/7 PASS`
(cần Supabase có data + Superset đang chạy — gate sẽ degraded nếu chưa xong mục 2–3).

## 2. Supabase (publish layer + đăng nhập HUB)

Dùng project mặc định trong `.env.example` thì **bỏ qua mục này** (đã có sẵn data + user).
Nếu dựng project riêng, cần:

- Bảng publish: `p_agg_project`, `p_agg_proj_wg` + views `v_kpi1..4`, `v_kpi_gate`
  — data sync từ lakehouse (repo pipeline: https://github.com/ngochien2509/lakehouse-tender,
  script `sync_supabase.py` Spark JDBC overwrite + re-grant RLS anon read-only).
- Bảng `hub_users` + RPC `hub_login`/`hub_profile` (bcrypt qua `extensions.crypt`,
  RLS khóa bảng) — quản lý tài khoản đăng nhập HUB + quyền từng chart (`chart_ids int[]`).
- Cập nhật `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY` trong cả 2 file `.env`.

## 3. Superset 6.1 (:8088, Docker)

```powershell
cd "FrontEnd - Superset"
Copy-Item .env.example .env
# Sinh 2 secret (openssl rand -base64 42) điền vào:
#  SUPERSET_SECRET_KEY · GUEST_TOKEN_JWT_SECRET
docker compose up -d --build     # build image superset-lakehouse:6.1.0 + overlay plugin Newtecons
```

- Đăng nhập `http://localhost:8088` bằng `ADMIN_USERNAME/ADMIN_PASSWORD` trong `.env`.
- Dashboard + datasets + embed UUID: chạy `python backend/scripts/setup_superset.py`
  (tạo database connection Supabase, datasets, dashboard id=1, bật embedded → UUID
  in ra điền vào `backend/.env` → `SUPERSET_DASHBOARD_EMBED_UUID`).
- Chart custom `newtecons_*` đã nằm sẵn trong image (thư mục `custom-assets/` được
  COPY khi build). Muốn sửa plugin: xem pipeline build trong
  [.claude/skills/superset-plugin](../.claude/skills/superset-plugin/SKILL.md).

## 4. Frontend Next.js (:3000)

```powershell
cd frontend
npm install
npm run dev
```

Mở `http://localhost:3000` → đăng nhập bằng tài khoản trong bảng `hub_users`.
Mở qua LAN: `http://<ip-máy>:3000` — API/Superset tự bám hostname trình duyệt.

## 5. BIM 3D — upload model IFC lên APS (1 lần / model)

Model mẫu có sẵn trong repo: `3DMODEL/CC5-SLCC-S-COMBINE.ifc`. Chỉ 1 lệnh:

```powershell
cd backend
python scripts/aps_upload.py                 # bucket + upload + dịch SVF2 + poll
python scripts/aps_extract_elements.py CC5-SLCC-S-COMBINE.ifc   # (tuỳ chọn) trích NTC
```

Hướng dẫn BIM đầy đủ (tạo app APS, đổi model, sự cố thường gặp):
**[BIM-IFC-SETUP.md](BIM-IFC-SETUP.md)**. Tab "Mô hình BIM 3D" trên HUB tự load
model đầu tiên trong bucket. Giao thức 2 chiều (observeDataMask, postMessage
`ntc-bim-view3d`, mapping T1/T4): [.claude/skills/aps-bim-superset](../.claude/skills/aps-bim-superset/SKILL.md).

## 6. Tự khởi động cùng Windows (tùy chọn)

```powershell
# Task Scheduler chạy start-hub.ps1 mỗi lần logon (Superset → FastAPI → Next.js)
schtasks /Create /TN "HUB-AutoStart" /SC ONLOGON /RL HIGHEST `
  /TR "powershell -NoProfile -ExecutionPolicy Bypass -File D:\59.DE01-BTL\start-hub.ps1"
```

## 7. Checklist verify E2E

| # | Kiểm tra | Kỳ vọng |
|---|---|---|
| 1 | `GET :8000/api/health` | `ok` · gate `7/7 PASS` |
| 2 | `GET :8088/health` | `OK` |
| 3 | Đăng nhập HUB :3000 | thấy KPI + bản đồ + dashboard embed |
| 4 | Dashboard Superset embed | đủ 7 chart, chart bị chặn quyền hiện card "Giới hạn quyền" |
| 5 | Tab BIM 3D | model render; click cấu kiện → mã NTC + đơn giá tính toán |
| 6 | Chip "Kết cấu · Móng" | model isolate đúng nhóm + panel đơn giá theo loại hình |
| 7 | Hover/chuột phải bảng đơn giá trong dashboard | nút "🧊 Xem mô hình 3D" → cuộn tới model + isolate |

## Troubleshooting nhanh

- **Port 8000 kill không được (Access denied)**: FastAPI do Task HUB-AutoStart (elevated)
  sở hữu → `Start-Process powershell -Verb RunAs -ArgumentList '-Command','Stop-Process -Id <pid> -Force'`.
- **Superset trắng chart sau build plugin**: xem mục ĐÃ-THỬ-VÀ-VỠ trong
  [skill superset-plugin](../.claude/skills/superset-plugin/SKILL.md) (console error là nguồn sự thật).
- **Docker 0x80070569 (WSL)**: restart service `vmcompute` + `WslService` (UAC) rồi `docker start`.
- **Model không hiện trong tab BIM**: kiểm tra `GET :8000/api/aps/models` (cần đăng nhập HUB)
  và manifest APS `status=success`; xem lại mục 5.
