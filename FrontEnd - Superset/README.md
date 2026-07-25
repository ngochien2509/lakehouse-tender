# FrontEnd — Apache Superset 6.1

Stack BI cho lakehouse-tender, chạy bằng Docker Compose. Toàn bộ cấu hình tổng hợp trong [.env](.env).

## Thành phần

| Service | Container | Port | Vai trò |
|---|---|---|---|
| superset | `superset` | `8088` | Web UI (http://localhost:8088) |
| superset-mcp | `superset-mcp` | `127.0.0.1:5008` | MCP service built-in 6.1 (`superset mcp run`) |
| superset-db | `superset-db` | (nội bộ) | PostgreSQL 16 — metadata DB |
| superset-init | `superset-init` | — | One-shot: `db upgrade` + tạo admin + `superset init` |

Image custom `superset-lakehouse:6.1.0` = `apache/superset:6.1.0` + `fastmcp` (MCP) + `trino` + `psycopg2-binary` (driver).

## Chạy

```powershell
cd "d:\lakehouse-tender\FrontEnd - Superset"
docker compose up -d --build     # lần đầu
docker compose up -d             # các lần sau
docker compose down              # dừng (giữ data)
docker compose down -v           # dừng + XÓA metadata DB
```

Đăng nhập: `admin` / `admin` (đổi trong `.env` → `docker compose up -d --force-recreate superset-init`).

## MCP

- **Superset MCP** (built-in): HTTP endpoint `http://localhost:5008/mcp` — đã khai báo trong [d:\lakehouse-tender\.mcp.json](../.mcp.json), Claude Code tự nhận khi mở project.
- **Higgsfield MCP** (external): `https://mcp.higgsfield.ai/mcp` — cũng trong `.mcp.json`; nếu server yêu cầu OAuth thì chạy `/mcp` trong phiên Claude Code interactive để đăng nhập.

## Kết nối lakehouse (add Database trong UI: Settings → Database Connections)

**Trino (lớp 479):**
```
trino://<TRINO_USER>:<TRINO_PASSWORD>@192.168.26.3:8443/system
```
Extra (nếu https self-signed): `{"connect_args": {"http_scheme": "https", "verify": false}}`

**lh-postgres (Public layer của lakehouse-tender, host port 5433):**
```
postgresql+psycopg2://postgres:<PASSWORD>@host.docker.internal:5433/postgres
```

Giá trị user/pass điền trong `.env` mục 5 (chỉ để tra cứu — Superset lưu connection trong metadata DB).
