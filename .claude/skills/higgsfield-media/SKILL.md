---
name: higgsfield-media
description: Quy trình chuẩn dùng MCP Higgsfield tạo media cho HUB (d:\lakehouse-tender) — chọn model (gpt_image_2 chữ Việt / nano_banana_2 map / seedance_2_0 video start+end-frame), upload→confirm→generate→poll→download về public/media, prompt template EN, preflight cost, và các lesson TÍCH HỢP WEB (nền đen video không key được bằng canvas 'lighter'/mix-blend trong wrapper transform — ưu tiên animation code cho text). Dùng khi cần tạo ảnh/video/asset mới bằng Higgsfield hoặc nhúng media AI vào frontend.
---

# higgsfield-media — Higgsfield MCP cho HUB

## 1. Chọn model (đã verify trong project)

| Nhu cầu | Model | Ghi chú |
|---|---|---|
| Ảnh có CHỮ (wordmark, tiêu đề, **dấu tiếng Việt**) | `gpt_image_2` | duy nhất giữ dấu TV chuẩn; catalog KHÔNG có "Image Gen 2" |
| Ảnh map/heatmap/đồ họa | `nano_banana_2` | vn-map.png đã dùng |
| Video từ ảnh — GIỮ NGUYÊN hình gốc | `seedance_2_0` + `start_image` | ambient-loop.mp4, wordmark-motion.mp4 |
| Video PHẢI KẾT THÚC đúng 1 khung hình cho trước | `seedance_2_0` + `end_image` | wordmark-intro.mp4 — end-frame lock giữ 100% dấu TV khung cuối |
| Text-to-video nhanh | `kling3_0_turbo` | default của server cho t2v |
| Cắt nền icon/marker | `remove_background` | marker-neon.png |
| Không chắc model | `models_explore(action:'recommend', query:'<goal + input context>')` | |

Sửa asset có sẵn: `upscale_image/upscale_video` (2K/4K), `outpaint_image` (mở rộng), `reframe` (đổi aspect video) — KHÔNG regenerate.

## 2. Pipeline chuẩn (5 bước)

1. **Upload input** (nếu image-to-video/reference):
   `media_upload {filename, content_type}` → chạy curl `PUT -H "Content-Type: ..." --data-binary @file '<upload_url>'` (Bash, cd vào `frontend/public/media`) → `media_confirm {type:"image", media_id}`.
   URL web → `media_import_url` (nhận media_id luôn, max 50MB). KHÔNG bao giờ đưa https:// vào `medias[].value`.
2. **Preflight cost**: thêm `get_cost: true` vào params generate → trả credits, KHÔNG submit. Mốc đã đo: seedance_2_0 8s 720p = 36 credits, 1080p = 72. `balance` hay timeout — cứ preflight bằng get_cost.
3. **Generate**: `generate_video {model, prompt, medias:[{role:"end_image"|"start_image", value:"<media_id>"}], duration, aspect_ratio:"16:9", resolution, mode:"std", generate_audio:false}` (video web luôn muted → tắt audio đỡ tốn).
4. **Poll**: `job_status {jobId, sync:true}` (server poll hộ ~25s; video 1080p std ~2-4 phút, cứ gọi lại). Kết quả = `results.rawUrl`.
5. **Download**: `curl -sL -o frontend/public/media/<tên>.mp4 "<rawUrl>"` — đặt tên theo vai trò (`wordmark-intro.mp4`, `ambient-loop.mp4`).

## 3. Prompt template (LUÔN tiếng Anh)

- **Vì sao EN**: prompt tiếng Việt dễ dính nsfw false-positive + model hiểu kém.
- **CẤM hex code** trong prompt ("#0B4FD9" → model vẽ text "0B4FIDD"); mô tả màu bằng chữ: "chrome-blue metal with gold rim light".
- **Neo địa lý bằng TÊN THÀNH PHỐ** ("clusters around Hanoi and Ho Chi Minh City"), không mô tả tương đối.
- Video assembly/VFX mẫu (đã ship): `"VFX title assembly on pure black background. Metallic fragments and armor plates fly in and mechanically assemble letter by letter, like a Transformers transformation + Iron Man suit-up. Sparks, blue energy flashes, lens flares. Camera locked and static. Final frame exactly matches the reference end image — sharp, stable, centered on pure black."`
- Nền ĐEN THUẦN nếu định blend lên web (xem §4); camera "locked and static" cho title/logo.
- `preset_recommendation` trả về không ưng → retry với `declined_preset_id`.

## 4. LESSON tích hợp web (QUAN TRỌNG — đã vấp 2026-07-23)

1. **Video nền đen KHÔNG tự trong suốt trên web**:
   - Vẽ video lên `<canvas>` trong suốt bằng `globalCompositeOperation='lighter'` → **hộp đen** (frame video alpha=1, canvas thành opaque).
   - `<video style="mix-blend-mode:screen">` chỉ blend trong stacking context — đặt trong wrapper có `transform`/`will-change` (tilt 3D) → **KHÔNG blend** với nền phía sau, vẫn hộp đen.
   - Key thật per-frame (getImageData/WebGL) = đắt. → **KẾT LUẬN: text/logo animation trên hero ưu tiên LÀM BẰNG CODE** (canvas tách chữ từ PNG đã key — xem `hero-wordmark-3d.tsx` Phase A); video AI để dùng làm nền mờ (`opacity 0.06` như ambient-loop) hoặc trong khung `<video>` bình thường có viền.
2. **Ảnh tĩnh nền đen** (flare, sprite) vẽ lên canvas: key MỘT LẦN lúc load bằng `keyBlackToAlpha()` (getImageData, alpha=max(R,G,B)) — pattern trong `hero-wordmark-3d.tsx`.
3. Khung GIỮA video AI text hay méo chữ — chỉ khung cuối được end-frame lock; đừng dùng video AI khi user cần đọc chữ suốt animation.
4. Video mid-frame đẹp nhất khi mô tả chuyển động VẬT THỂ (mảnh bay, khói, ánh sáng), không phải chữ.

## 5. Asset hiện có (`frontend/public/media/`)

`wordmark.png` (gpt_image_2 + remove_background) · `wordmark-motion.mp4` (loop) · `wordmark-intro.mp4` (assembly 8s — CHƯA wire, hero dùng code) · `ambient-loop.mp4` (nền KPI 0.06) · `hero-visual.png` · `vn-map.png` · `marker-neon.png` · `light-bg.png` · `flare.png`.