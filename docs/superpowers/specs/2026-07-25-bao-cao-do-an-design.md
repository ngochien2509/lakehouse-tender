# SPEC — Bộ tài liệu báo cáo & trình bày đồ án lakehouse-tender

> Ngày: 2026-07-25 · Trạng thái: đã duyệt thiết kế, chờ review spec
> Nền tảng: repo tại commit `0379bd3` (+ 8 file đang sửa đường dẫn `D:\59.DE01-BTL` → `D:\lakehouse-tender`)

---

## 1. Bối cảnh & bài toán

Đồ án Data Engineer Newtecons × MindX đã hoàn thành phần kỹ thuật: pipeline medallion
Spark + Iceberg chạy trọn trên hạ tầng lớp qua Airflow, tự động hoá từ SharePoint tới
Supabase bằng một cú bấm, kèm dashboard Superset và một HUB Next.js làm thêm.

Việc cần làm bây giờ là **chuyển khối kỹ thuật đó thành sản phẩm trình bày** cho buổi
bảo vệ. Tư liệu nguồn đã có và rất dày:

| Nguồn | Nội dung |
|---|---|
| `Nhat_ky_dung_that_lakehouse.md` (842 dòng) | 23 bẫy B1–B23 đủ 5 tầng · 9 sự cố · bảng quyết định + lý do · số liệu gate từng giai đoạn |
| `Codebook_CodeNew.html` (1.396 dòng) | Hệ mã CN: 76 mã / 5 trường · 249 luật · độ phủ đo thật · §10 giới hạn & trung thực |
| `rules/Rulebook_CodeNew_v1.1.xlsx` | Nguồn luật duy nhất đang chạy (11 sheet) |
| `AgentPrompts/*.md`, `docs/*.md`, code | Hợp đồng dữ liệu, kiến trúc, hiện trạng |

Vấn đề: tư liệu ở dạng nhật ký thi công theo dòng thời gian, **chưa phải dạng trình bày**;
và một số chỗ đã lệch so với code đang chạy (xem §6).

---

## 2. Yêu cầu đã chốt với chủ đồ án

| # | Hạng mục | Quyết định |
|---|---|---|
| R1 | Sản phẩm cuối | Báo cáo viết **+** nội dung chi tiết từng slide. Soạn phần slide **trước** |
| R2 | Bối cảnh trình bày | ~15–20 phút **+ vấn đáp** |
| R3 | Phạm vi phần "làm thêm ngoài đề bài" (Supabase + HUB Next.js + phân quyền per-chart) | **2–3 slide điểm cộng ở cuối**, ~85% thời lượng bám đề bài |
| R4 | Mạch bài | **Lai**: dòng chảy dữ liệu làm xương sống, mỗi tầng cài đúng cái bẫy đã vấp ở tầng đó |
| R5 | Cách thể hiện hệ thống chạy | **Demo trực tiếp** tại 3 điểm (slide 12, 14, 15) |
| R6 | Tài liệu bổ sung | **Tổng quan kiến trúc hệ thống** — chủ đồ án yêu cầu thêm |

---

## 3. Sản phẩm bàn giao

Bốn tài liệu, viết theo đúng thứ tự này:

| # | File | Vai trò | Vì sao thứ tự này |
|---|---|---|---|
| 1 | `docs/KIEN-TRUC-HE-THONG.md` | Tổng quan kiến trúc toàn hệ | Viết đầu tiên vì cả slide lẫn báo cáo đều rút số từ đây — **một nguồn số duy nhất** |
| 2 | `docs/bao-cao/slides.md` | Nội dung chi tiết 17 slide | R1 yêu cầu slide trước |
| 3 | `docs/bao-cao/phu-luc-van-dap.md` | Phụ lục **không chiếu** | Đạn dự phòng cho R2 (vấn đáp) |
| 4 | `docs/bao-cao/bao-cao.md` | Báo cáo viết | Mở rộng từ (1)+(2), bám 6 tiêu chí chấm |

### 3.1 Định dạng mỗi slide trong `slides.md`

Mỗi slide gồm 1 dòng tiêu đề + đúng **5 mục bắt buộc**:

```
## Slide N — <Tiêu đề>
**Thông điệp chính:** <đúng 1 câu — điều duy nhất người nghe phải nhớ>
**Nội dung lên slide:** <bullet ngắn, tối đa 5 dòng>
**Số liệu / hình:** <con số cụ thể + nguồn path:line hoặc lệnh chạy được>
**Ghi chú người nói:** <lời thoại gợi ý, 3–6 câu>
**Thời lượng:** <giây>
```

---

## 4. Bộ khung 17 slide

### A · Mở — 2 slide (~2 phút)

| # | Slide | Thông điệp chính |
|---|---|---|
| 1 | Bìa | HUB Tra cứu Đơn giá Đấu thầu · Newtecons × MindX |
| 2 | Bài toán | 5 bộ BOQ Excel mỗi file một layout, song ngữ, header sai chính tả → 2 câu hỏi nghiệp vụ: **BT1** suất đầu tư /m², **BT2** cơ cấu theo nhóm công tác. Người dùng: kỹ sư QS đấu thầu |

### B · Kiến trúc & chiến lược — 2 slide (~2,5 phút)

| # | Slide | Thông điệp chính |
|---|---|---|
| 3 | Kiến trúc tổng thể | 1 sơ đồ duy nhất, đánh dấu rõ đâu là stack đề bài §4. **Nguồn: chương 1 của `KIEN-TRUC-HE-THONG.md`** |
| 4 | Chiến lược reconciliation-first | Mô phỏng trước → đóng gói thành bộ đối soát `answers/` 17 file → mỗi tầng phải khớp mới được đi tiếp |

### C · Dòng dữ liệu + bẫy — 6 slide (~7 phút) — **lõi của bài**

| # | Slide | Nội dung + bẫy cài kèm |
|---|---|---|
| 5 | Nguồn → Bronze | Lưới ô thô 1:1 — 186.582 ô / 70 sheet. ⚡ **B5** hash ≠ nội dung · ⚡ **B1** ô "bóng" 61.279 vs 61.270 |
| 6 | Silver | Parser chạy **bên trong** Spark qua `applyInPandas`. 10.458 dòng × 40 cột. ⚡ **B2** sheet ẩn chứa dự án khác (449 ô ẩn vs 41 ô hiện) |
| 7 | Codebook hệ mã CN | 5 trường T1–T5 · 76 mã · **254 luật** rules-as-data · 3 lá chắn. Bằng chứng "sửa đúng": v1.0→v1.1 sửa 2.663 mã mà Σ không đổi 1 đồng |
| 8 | Gold star schema | 11 bảng, `fact_boq_item` 8.024 dòng. ⚡ **B3** pandas nuốt `"NA"` · ⚡ **B4** `''` ≠ NULL |
| 9 | Public + Great Expectations | 48/48 PASS. Phân biệt **2 loại kiểm bản chất khác nhau**: đối soát (tham chiếu cố định) vs GE (luật) |
| 10 | Bằng chứng đúng đắn | 397.404 ô · lệch 0. ⚡ Bài học: **gate hẹp = cảm giác an toàn giả** — 4 lỗi P0 sống sót 2 giai đoạn vì gate cũ chỉ kiểm 5/40 cột |

### D · Hạ tầng lớp & tự động hoá — 3 slide (~4 phút)

| # | Slide | Nội dung |
|---|---|---|
| 11 | Lên hạ tầng lớp | 3 hướng đã thử. ⚡ **B17** executor không gọi ngược được về driver · ⚡ **B18** đọc log tender02 → ngõ cụt cho **mọi nhóm**. Thiết kế 2-mode `SPARK_MASTER` |
| 12 | Tự động hoá trọn vòng | landing Graph API → Asset-trigger → Supabase. **1 cú bấm**. 🎬 DEMO |
| 13 | Tổng quát hoá | Test 6 dự án PASS · chi phí mở rộng = **1 dòng manifest** · Σ 4.054.575.826.267 = Σ5 cũ + BG2 |

### E · Sản phẩm — 2 slide (~2,5 phút)

| # | Slide | Nội dung |
|---|---|---|
| 14 | Dashboard Superset | 4 KPI · 6 chart · **5 viz plugin tự viết**. 🎬 DEMO |
| 15 | Điểm cộng ngoài đề (R3) | Supabase publish + HUB Next.js + phân quyền **từng chart** trong 1 dashboard. 🎬 DEMO ngắn |

### F · Kết — 2 slide (~2 phút)

| # | Slide | Nội dung |
|---|---|---|
| 16 | Giới hạn & trung thực | MEP chưa thiết kế mã (T1=XX, 2,6%) · 2.562 dòng T3 suy đoán `SUP` đếm công khai · Trino mới ở mức probe · 3/5 dự án chỉ có tín hiệu mô tả |
| 17 | Bài học | (1) Bẫy nguy hiểm nhất là bẫy không làm chương trình dừng (2) Nghi ngờ thước đo ngang nghi ngờ sản phẩm (3) Nghiệm thu bằng hai đường độc lập |

**Tổng:** 17 slide chính, ước ~17–19 phút kể cả 3 lần demo.

---

## 5. Cấu trúc `docs/KIEN-TRUC-HE-THONG.md` — 10 chương

| # | Chương | Nội dung |
|---|---|---|
| 1 | Tổng quan 1 trang | 1 sơ đồ toàn hệ + 1 đoạn văn — nguồn trực tiếp cho slide 3 |
| 2 | Bản đồ thành phần | Bảng: vai trò · công nghệ + phiên bản · nơi chạy · cổng. Đánh dấu stack đề bài §4 vs làm thêm |
| 3 | Luồng dữ liệu theo tầng | Nguồn → Bronze → Silver → Gold → Public → Supabase. Mỗi tầng: đầu vào · biến đổi · bảng/cột · file job · cổng chất lượng |
| 4 | Mô hình dữ liệu | Star schema Gold 11 bảng · 2 bảng publish · 5 view `v_kpi*`. Kèm khoá, grain, quy ước NULL |
| 5 | Hệ mã phân loại CN | 5 trường · cascade B1→B7 · rules-as-data · 3 lá chắn. Rút gọn từ Codebook, **cập nhật lên CN-1.1.0** |
| 6 | Điều phối | 2 DAG · danh sách task · Asset-trigger · vì sao `local[*]` · thiết kế 2-mode |
| 7 | Kiến trúc chất lượng dữ liệu | **3 lớp** và ranh giới: gate đối soát `answers/` (phát triển) · GE (sản xuất, trong DAG) · 7-check gate tầng publish |
| 8 | Tầng phục vụ | Superset (7 dataset · 6 chart · 5 viz plugin · embed) + FastAPI (8 route · cache) + HUB Next.js |
| 9 | Bảo mật & phân quyền | Airflow Connection mã hoá · RLS Supabase + siết lại sau mỗi overwrite · guest token per-user + RLS `1=0` per-chart |
| 10 | Quyết định kiến trúc + lý do | Bảng *quyết định · lý do · vị trí trong code* |

### 5.1 Nguyên tắc viết

- **Mọi claim kèm `path:line`** — kiểm chứng được, không mô tả suông
- **Ghi đúng hiện trạng**, không ghi ý định. Chỗ chỉ có spec mà chưa dựng thì ghi rõ
- **Hai sơ đồ**: một ASCII (hiển thị được ở mọi nơi) + một Mermaid
- Viết ở mức người **chưa biết dự án** vẫn hiểu — giảng viên đọc báo cáo không có ngữ cảnh

### 5.2 Quan hệ với `docs/TECHNICAL.md`

`TECHNICAL.md` chỉ mô tả **nhánh HUB** (không có Airflow, hạ tầng lớp, landing, asset-trigger)
và có 4 chỗ đã lệch code (điển hình: `TECHNICAL.md:186` ghi 4 chart, thực tế 6 —
`backend/app/routes_superset.py:23`). Xử lý: tài liệu mới bao trùm toàn hệ;
`TECHNICAL.md` lùi về vai trò chi tiết nhánh HUB, **thêm ghi chú ở đầu file** trỏ sang bản mới.
Không xoá, không viết đè.

---

## 6. Dữ kiện đã kiểm chứng cần dùng khi viết

Những chỗ tài liệu nguồn lệch code — **khi viết phải theo code, không theo tài liệu**:

| Nguồn | Ghi | Thực tế (đã verify) |
|---|---|---|
| `Codebook_CodeNew.html` | CN-1.0.0 · 99 luật keyword · 7 regex block · 249 luật · không có `10_zonehint` | Rulebook v1.1: **103** keyword · **8** regex block · **254** luật · `10_zonehint` 8 dòng · 9 luật dùng `nguon`, 43 luật dùng `loai_tru` |
| Codebook §9 độ phủ | SS 656 · IF 332 · XX 542 | v1.1: SS **546** · IF **407** · XX **469** (nhật ký §11c) |
| Nhật ký §2 bảng pin | Superset 4.1 · Airflow 2.10 | **Superset 6.1** · **Airflow 3.1.8** (§GĐ1 đã đảo, bảng §2 chưa cập nhật) |
| Nhật ký §13.3 | DAG 8 task | **10 task** (thêm `landing` + `public_ready`) |
| Nhật ký §11b | *"Bảng không có RLS, nhóm chấp nhận"* | `sync_supabase.py:44-62` `siet_quyen()` **đã bật RLS** + REVOKE + GRANT SELECT + tạo lại policy sau mỗi overwrite — nhật ký đang nói giảm việc đã làm |
| `docs/TECHNICAL.md:186` | 4 chart Superset | **6 chart** (`routes_superset.py:23`) |
| `rules/…v1.1.xlsx` `00_INFO!A1` | *"BẢN BAN HÀNH v1.0.0"* | Code hardcode `RULEBOOK_CN_VERSION = "CN-1.1.0"` (`rulebook_cn.py:37`) |

Các số liệu **đã verify là đúng**, dùng trực tiếp: 76 mã vocab (8/2/10/23/33) · `02_cat` 20 ·
`03_costcode` 81 · `05_lien_thong` 25 · `06_default` 17 · `08_dashboard` 10 · `09_golden` 64.

---

## 7. Giả định (chủ đồ án chưa quyết — có thể đổi)

**GĐ-1 · Hai bộ số.** Dự án có 2 trạng thái: baseline 5 dự án (Σ 3.487.539.341.531,
gate 397.404 ô lệch 0) và hiện trạng 6 dự án (Σ 4.054.575.826.267). Chủ đồ án chọn
"bỏ qua" khi được hỏi.

*Giả định áp dụng:* trình bày **cả hai, mỗi con số luôn kèm nhãn trạng thái** —
baseline chứng minh *port lakehouse ≡ mô phỏng audit*; hiện trạng chứng minh *pipeline
thật sự tổng quát*. Ảnh hưởng: slide 4, 10, 13 và chương 3, 7 của tài liệu kiến trúc.

*Nếu đổi ý:* chỉ cần sửa 3 slide đó và 2 chương, không ảnh hưởng bộ khung.

---

## 8. Ngoài phạm vi

Đã cân nhắc và **loại khỏi đợt này** theo yêu cầu chủ đồ án:

- Kịch bản demo chi tiết + checklist dựng hệ trước buổi trình bày
- Danh sách 9 việc sửa code/tài liệu trước ngày trình bày
- Sửa bất kỳ dòng code nào trong `jobs/` `dags/` `backend/` `frontend/` `FrontEnd - Superset/`
  — đợt này **thuần tài liệu**. Ngoại lệ duy nhất được phép: thêm ghi chú điều hướng ở đầu
  `docs/TECHNICAL.md` theo §5.2
- Cập nhật `Codebook_CodeNew.html` lên CN-1.1.0 (chương 5 của tài liệu kiến trúc sẽ
  ghi số v1.1 đúng; bản HTML giữ nguyên)
- File trình chiếu thật (.pptx / Google Slides) — bàn giao là **nội dung** dạng Markdown

---

## 9. Tiêu chí hoàn thành

1. Bốn tài liệu tồn tại, viết bằng tiếng Việt, không còn mục TBD/placeholder
2. **Mọi con số** xuất hiện trong slide và báo cáo đều truy được về `path:line`,
   một lệnh chạy được, hoặc một ô trong `answers/` — không có số "nghe nói"
3. Slide và báo cáo **không lệch nhau một con số nào** (cùng rút từ tài liệu kiến trúc)
4. Không tài liệu nào lặp lại 7 chỗ lệch ở §6
5. Bộ khung 17 slide khớp đúng §4; mỗi slide đủ tiêu đề + 5 mục theo §3.1
6. Tài liệu kiến trúc đủ 10 chương theo §5
7. Phụ lục vấn đáp phủ: 23 bẫy · bảng quyết định · độ phủ Codebook · hợp đồng dữ liệu ·
   ≥10 câu hỏi khó kèm câu trả lời — trong đó **bắt buộc** có: Trino (đề bài gọi tên
   nhưng mới ở mức probe), vì sao 2 bộ số, vì sao không chạy trên cụm Spark,
   vì sao thêm Supabase khi đề chỉ nói PostgreSQL, MEP đi đâu
