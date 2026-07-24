# ORCHESTRATOR — Cách dùng cặp system prompt HUB

Mô hình: **2 agent riêng biệt, hợp đồng API là biên giới.** Frontend không biết secrets,
backend không quyết định pixel.

## Cách chạy

| Việc | Prompt nạp | Thư mục làm việc |
|---|---|---|
| UI/UX, component, ECharts, embed SDK | `SYSTEM-PROMPT-FRONTEND.md` | `frontend/` |
| API, guest token, cache, MCP automation | `SYSTEM-PROMPT-BACKEND.md` | `backend/` |

Ví dụ (Claude Code): mở session mới → dán nội dung prompt tương ứng làm chỉ thị đầu phiên
(hoặc trỏ agent đọc file này trước khi làm). Yêu cầu 2 luồng chạy song song được vì hợp đồng
API đã cố định trong `SYSTEM-PROMPT-BACKEND.md` §HỢP ĐỒNG.

## Thứ tự khởi động hạ tầng

1. `cd "FrontEnd - Superset" && docker compose up -d` — Superset UI :8088, MCP :5008.
2. Backend: `uvicorn app.main:app --port 8000` (đọc `FrontEnd - Superset/.env`).
3. Frontend: `next dev` :3000.

## Luồng dữ liệu chuẩn

```
Next.js (3000)
  ├─ embed dashboard ──► GET :8000/api/superset/guest-token ──► Superset :8088 guest_token
  │                        (embedded-sdk mount iframe :8088)
  ├─ ECharts custom  ──► GET :8000/api/charts/<name> ──► Superset chart-data API / Trino
  └─ health widget   ──► GET :8000/api/health
Automation (Claude) ──► MCP :5008/mcp (execute_sql, generate_dashboard…) + MCP higgsfield (media)
```

## Quy tắc phân xử khi 2 bên vênh

- Shape dữ liệu: backend thắng (Pydantic model là hợp đồng) — frontend viết adapter.
- Naming route: hợp đồng trong SYSTEM-PROMPT-BACKEND.md thắng; muốn đổi phải sửa cả 3 file prompt.
- Design token: `design-system/MASTER.md` thắng mọi ý kiến style của backend.
