# MEDIA STUDIO — Tạo ảnh/video AI từ số liệu dự án (module trong HUB)

> Bổ sung 2026-07-23 theo yêu cầu: "tạo ảnh và video dựa trên số lượng dự án trong system web".
> Nguyên tắc BurgerLab giữ nguyên: **prompt sinh trước → user bấm duyệt → mới gọi Higgsfield MCP
> tiêu credit**. KHÔNG BAO GIỜ auto-generate.

## 1. Ý tưởng

Web HUB có card "🎬 Media Studio": lấy số liệu sống từ 4 KPI (Supabase) → điền vào **prompt
template** → hiển thị prompt cho user xem/sửa → user bấm "Tạo ảnh"/"Tạo video" → backend gọi
Higgsfield MCP (`https://mcp.higgsfield.ai/mcp`, đã khai trong `.mcp.json`) → lưu kết quả →
gallery trong HUB. Dùng cho: poster báo cáo tuần, ảnh chia sẻ nội bộ, video intro thuyết trình đồ án.

## 2. Hợp đồng API (thêm vào SYSTEM-PROMPT-BACKEND)

| Route | Nhiệm vụ |
|---|---|
| `GET /api/media/prompt-preview?kind=image\|video` | Build prompt từ data KPI hiện tại (KHÔNG generate) — trả `{prompt, data_snapshot, estimated_credit}` |
| `POST /api/media/generate {kind, prompt, confirm:true}` | Chỉ chạy khi `confirm=true` (user đã bấm duyệt trên UI). Gọi Higgsfield MCP → poll async status → tải file về `frontend/public/generated/{yyyy-mm-dd}-{kind}-{n}.{png\|mp4}` → ghi metadata vào `generated/index.json` |
| `GET /api/media/list` | Gallery: đọc `generated/index.json` (prompt, data_snapshot, path, created_at) |

Ràng buộc: rate-limit 1 job đồng thời; log đủ prompt + data_snapshot để tái lập; job async phải
báo tiến độ về UI (SSE/poll), không treo request.

## 3. Prompt template (data-driven — điền số THẬT từ v_kpi)

### Ảnh (GPT Image 2, 16:9, high)
```
Poster dữ liệu phong cách cinematic cho dashboard "Tra cứu Đơn giá Đấu thầu" Newtecons.
Bối cảnh: công trường xây dựng Việt Nam cách điệu, tông xanh dương đậm (#08428C → #0B4FD9),
điểm sáng cyan (#41C0F2), nền xanh-đen (#080D1A), phong cách data-visualization art.
Thể hiện trừu tượng: {n_bac} cụm tháp phía Bắc, {n_trung} miền Trung, {n_nam} cụm phía Nam
trên dải bản đồ Việt Nam cách điệu bằng ánh sáng; dải đơn giá {min_dgm2}–{max_dgm2} triệu/m²
thể hiện bằng cột sáng cao thấp. Không chữ, không logo, không người. Chất lượng cao.
```
Biến: `n_bac/n_trung/n_nam` từ `v_kpi1`; `min/max_dgm2` từ `p_agg_project`.

### Video (Seedance, 16:9, 8–12s, ambient — KHÔNG scroll-scrub)
```
Video nền ambient một shot liên tục cho hero dashboard: camera bay chậm qua bản đồ Việt Nam
cách điệu bằng hạt sáng xanh trên nền xanh-đen; {tong_du_an} cột sáng mọc lên theo 3 cụm vùng
(Bắc {n_bac}, Trung {n_trung}, Nam {n_nam}), ánh sáng quét amber nhẹ, particle tối giản.
Chuyển động chậm, ổn định, loop được. Không chữ, không logo, không người, không cắt cảnh.
```

## 4. UI (thêm vào design-system/pages/hub-dashboard.md — card Media Studio)

- Card glass 4×2 cuối trang: preview prompt (mono, editable) + snapshot số liệu + 2 nút
  `Tạo ảnh` / `Tạo video` (primary #0B4FD9) + cảnh báo credit + gallery thumbnail.
- Trạng thái job: queued → generating (progress) → done/failed; kết quả mở lightbox.
- Khi `published_at` đổi (poll 60s): hiện gợi ý "Số liệu mới — tạo poster cập nhật?" (user bấm mới chạy).

## 5. Gate & giới hạn

- Thuộc GATE 4 (build) trong ROADMAP; generate thật lần đầu = GATE 3 mở rộng (cần user duyệt).
- Higgsfield MCP có thể yêu cầu OAuth — chạy `/mcp` trong phiên interactive trước khi build route.
- Mỗi lần generate: đúng 1 asset, không biến thể thừa; lưu prompt + data snapshot để so sánh.
- Media chỉ là phụ trợ — KHÔNG được chặn/làm chậm 4 KPI chính.
