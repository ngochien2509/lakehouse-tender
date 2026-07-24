# DATA CONTRACT — Dashboard "Tra cứu Đơn giá Đấu thầu" (4 chỉ số bất biến)

> Nguồn sự thật cho ENGINE (backend) và DESIGN (frontend). Sinh từ `Guildline/Document.docx`
> + code thật `lakehouse-tender/jobs/{gold_build,publish_public,sync_supabase}.py` (2026-07-23).
> SQL áp dụng: `AgentPrompts/sql/kpi_views.sql`.

## 1. Mục tiêu kép — làm rõ

**Nghĩa gốc trong đề (sư phạm):** vừa ôn Kì 1–2, vừa áp dụng lý thuyết Kì 3 qua một sản phẩm thật.

**Chuyển thành 2 bài toán nghiệp vụ cho system prompt:**

| # | Bài toán | Trả lời câu hỏi | Thành phần dashboard |
|---|---|---|---|
| BT1 | **Tra cứu suất đầu tư /m²** | "Dự án mới loại X ở vùng Y nên chào khoảng bao nhiêu triệu/m²?" — nhìn phân bố + đối chiếu dự án tương tự quá khứ | ① ② ③ |
| BT2 | **So sánh cơ cấu đơn giá theo nhóm công tác** | "Trong 1 m² sàn, Kết cấu / Kết cấu thép / Hoàn thiện mỗi phần chiếm bao nhiêu, khác nhau thế nào giữa các loại hình?" | ④ |

Engine phục vụ đúng 2 bài toán này — mọi API/chart không map về BT1/BT2 là ngoài phạm vi.

## 2. Tầng publish — hiện trạng THẬT (không được giả định khác)

- Local: PostgreSQL `serving` (container `lh-postgres`, host `127.0.0.1:5433`).
- Supabase (bản sao y qua `sync_supabase.py`, RLS bật, `anon/authenticated` CHỈ ĐỌC).
- Chỉ có **2 bảng**, ghi **OVERWRITE** mỗi lần publish (mọi sửa tay sẽ mất):

### `p_agg_project` (1 dòng / dự án)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| project_key, project_id, project_name | int, text, text | khóa + định danh |
| building_type | text | Nhà cao tầng / Thấp tầng / Công nghiệp |
| region | text | Bắc / Trung / Nam |
| year | int | |
| tong_amount | double | VND |
| cfa_m2 | double | |
| don_gia_m2 | double | **triệu VND/m²** = tong_amount / cfa_m2 / 1e6 |
| band_key, band_label | int, text | 1:`<5` · 2:`5–6` · 3:`6–7` · 4:`≥7` |
| published_at | timestamp | giờ VN |

### `p_agg_proj_wg` (1 dòng / building_type × nhóm công tác)
| Cột | Ghi chú |
|---|---|
| building_type | |
| work_group_key, group_l1, group_l2 | nhãn từ Rulebook `08_dashboard` (chính xác từng dấu): `Kết cấu`/`Móng`·`Dầm sàn`·`Cột vách`·`Khác`; `Kết cấu thép`/`(thép)`; `Hoàn thiện`/`Tường`·`Nền`·`Trần`·`Khác` |
| tong_amount, sum_cfa | mẫu số = **tổng CFA các dự án cùng loại hình** |
| don_gia_m2 | triệu VND/m² |
| published_at | |

## 3. Khung 4 chỉ số — view bảo đảm (LUÔN TỒN TẠI, LUÔN ĐỦ DÒNG)

Nguyên tắc: **logic dashboard sống trong VIEW đè lên 2 bảng publish** (đúng khuyến cáo trong
`sync_supabase.py`), scaffold cố định bằng `VALUES` + `LEFT JOIN` để **thiếu dữ liệu → 0/NULL,
không bao giờ thiếu dòng**. Chi tiết SQL: `sql/kpi_views.sql`.

| View | Chỉ số | Bảo đảm cứng (gate) |
|---|---|---|
| `v_kpi1_projects_by_region` | ① Tổng dự án theo 3 vùng | LUÔN đúng 3 dòng Bắc/Trung/Nam, `so_du_an ≥ 0`, Σ = COUNT(p_agg_project) |
| `v_kpi2_band_distribution` | ② Phân bổ theo khoảng đơn giá × loại hình × vùng | LUÔN full lưới 4 band × N loại hình × 3 vùng; Σ = tổng số dự án có giá |
| `v_kpi3_top_projects` | ③ Top cao/thấp nhất theo loại hình | Mỗi loại hình có ≥1 dòng chiều CAO và ≥1 chiều THẤP (RANK ≤ 5, cột `chieu`) |
| `v_kpi4_avg_by_workgroup` | ④ TB đơn giá/m² theo đầu mục lớn | LUÔN 7 đầu mục chuẩn × N loại hình (Móng, Dầm sàn, Cột vách, (thép), Tường, Nền, Trần); ô "Khác" tách riêng `is_required=false` |
| `v_kpi_gate` | — | 1 dòng/điều-kiện: `check_name, passed, detail` — backend `/api/health` PHẢI đọc view này |

## 4. Ràng buộc vận hành (engine PHẢI tuân thủ)

1. **Overwrite vs view dependency:** Spark JDBC `mode=overwrite` mặc định DROP bảng → có view
   phụ thuộc sẽ vỡ publish. Job publish/sync phải thêm `.option("truncate", "true")`
   (patch 1 dòng ở `publish_public.py:26` và `sync_supabase.py:77`) — việc sửa repo lakehouse
   do nhóm dữ liệu quyết, backend chỉ được cảnh báo qua gate, không tự sửa.
2. **Đơn vị:** mọi API trả `don_gia_m2` theo **triệu VND/m²**, làm tròn hiển thị 2 số lẻ ở
   frontend — backend KHÔNG làm tròn.
3. **Băng giá:** dùng đúng `band_key/band_label` từ bảng — KHÔNG tự tính lại band ở backend
   (tránh lệch với gold khi đổi ngưỡng trong `gold_build.py BANDS`).
4. **published_at:** backend expose `MAX(published_at)` trong `/api/health` — frontend hiển thị
   "Dữ liệu cập nhật lúc…"; nếu > 24h thì badge warning.
5. **RLS Supabase:** client HUB chỉ dùng khóa `anon` (đọc); mọi ghi/DDL đi qua pipeline.
6. Backend API hợp đồng: `GET /api/kpi/1..4` (+ query `?building_type=&region=`) trả đúng shape
   view tương ứng; `GET /api/health` gồm kết quả `v_kpi_gate`. 4 route này KHÔNG BAO GIỜ 404 —
   thiếu dữ liệu vẫn trả scaffold rỗng đúng số dòng.

## 4b. Kết nối trực tiếp Supabase — ĐÃ XÁC THỰC (2026-07-23)

- `SUPABASE_URL=https://jyqjjdowyuvsxgixcasp.supabase.co` + publishable key (trong
  `FrontEnd - Superset/.env`). REST PostgREST đọc được cả 2 bảng qua RLS anon.
- **Hiện trạng thật** (published_at 2026-07-22 14:56:51): `p_agg_project` 5 dự án ·
  `p_agg_proj_wg` 20 dòng (10 nhóm × 2 loại hình).
- Giá trị THẬT khác đề bài — dùng giá trị thật: `building_type` = "**Nhà ở cao tầng**"
  (không phải "Nhà cao tầng") / "Công nghiệp"; "Thấp tầng" chưa có dữ liệu.
- Vùng **Trung hiện 0 dự án**, `year` null 2 dòng → đúng lý do scaffold LEFT JOIN của §3.
- `p_agg_proj_wg` có cặp "**NA, NA**" (2 dòng) ngoài 9 mục scaffold → KPI④ tự loại; không hiển thị.
- **Refresh khi pipeline chạy (không cần Trino):** KHÔNG dùng Supabase Realtime — bảng bị
  overwrite (drop/recreate) mỗi lần sync nên publication membership mất. Chuẩn: **poll
  `select=published_at&limit=1` mỗi 60s**; `published_at` đổi → refetch 2 bảng + cross-fade
  chart (không remount). Backend cache key kèm `published_at` để tự invalidate.
- ⚠️ MCP `supabase` trong session thuộc org cá nhân (3 project LPOpenBIM) — KHÔNG quản trị được
  project DE01 (account lớp). Mọi DDL (áp `kpi_views.sql`) phải do người giữ quyền owner chạy
  trong Supabase SQL Editor; và CHỈ áp view SAU khi job sync đã patch `truncate=true` (§4.1),
  nếu không lần sync kế tiếp sẽ FAIL vì DROP TABLE vướng view phụ thuộc.

## 5. Map 4 chỉ số → UI (frontend đọc cùng file này)

| # | Bento card (design-system/pages/hub-dashboard.md) | Component |
|---|---|---|
| ① | Hàng KPI đầu — 3 stat card + bản đồ/cột mini | ECharts `bar` hoặc stat tiles (skill superset-echarts-components) |
| ② | Card lớn giữa | ECharts `heatmap-cartesian` (band × loại hình, facet vùng) hoặc stacked bar |
| ③ | Card đôi cao/thấp | ECharts `bar` horizontal 2 chiều, hoặc Superset embed chart |
| ④ | Bảng lớn cuối trang | Table (JetBrains Mono, tabular-nums) — 7 dòng bắt buộc + nhóm "Khác" mờ |

Superset embed: dashboard "Tra cứu đơn giá đấu thầu" dựng trong Superset 6.1 từ 4 view trên
(dataset = view, không phải bảng gốc) → embed nguyên dashboard vào HUB; ECharts custom chỉ dùng
cho hero KPI + hiệu ứng ngoài phạm vi Superset.
