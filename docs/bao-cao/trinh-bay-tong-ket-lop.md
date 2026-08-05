# Bài trình bày tổng kết khoá — Nhóm Đấu thầu

> Buổi tổng kết khoá Data Engineer · Newtecons × MindX
> 17 slide · **19 phút 30 giây** nội dung (khung 15–20 phút) + vấn đáp
> Mạch C — *Một câu hỏi, ba lớp trả lời* · 1 người trình bày · 2 demo trên máy thật
> Khán giả: **giảng viên MindX** (dự, không chấm) · **cả lớp** (2 nhóm Thi công + Đấu thầu) · **Ban lãnh đạo Newtecons**
>
> Bản 4 — thêm slide 12 (Giám sát Prometheus + Grafana, module §7 điểm thưởng)
> · rà đối kháng 4 góc nhìn (sửa 35 lỗi) + soát nội dung so với bộ slide
> (thêm slide 09 Gán mã tự động, sửa thêm 10 chỗ). Bộ slide: `slides-tong-ket.src.html`.

---

# KỊCH BẢN DỮ LIỆU — 5 dự án lúc mở màn, 6 dự án lúc kết

Bài này chạy trên **hai trạng thái dữ liệu**, và việc chuyển từ trạng thái một sang trạng thái hai
**chính là màn chứng minh mạnh nhất của cả buổi**:

| Lúc nào | Trạng thái | Số trên màn hình |
|---|---|---|
| Mở màn → hết slide 8 | **5 dự án** (bộ chuẩn, đã kiểm chứng đầy đủ) | 5 · Σ **3.487.539.341.531** |
| Slide 10 — bấm chạy | Hồ sơ dự án thứ 6 vào luồng | *(đang chạy)* |
| Cuối bài / vấn đáp | **6 dự án** | 6 · Σ **4.054.575.826.267** |

Ý nghĩa: đề bài §3 đòi hệ thống phải **tổng quát hoá**, không được làm riêng cho bộ mẫu.
Chỗ khác chỉ *nói* điều đó; ở đây khán giả **nhìn thấy nó xảy ra trong lúc đang ngồi nghe**.
Và tổng mới khớp từng đồng bằng tổng cũ cộng dự án mới — không phải tính lại từ đầu.

> ⚠️ **Hai điều kiện bắt buộc để màn này chạy được** (chi tiết ở Phụ lục B):
> ① Lúc bắt đầu nói, tầng publish phải **đang ở 5 dự án** — nếu không, slide 5 đọc "năm dự án"
> mà màn hình hiện chip "Tất cả (6)" là hỏng ngay phút thứ 3.
> ② Dự án thứ 6 phải **chưa có trên SharePoint** cho tới lúc bấm chạy ở slide 10.

**🔶 = con số ở trạng thái 5 dự án, sẽ đổi khi dự án thứ 6 lên.** Không phải chỗ cần sửa.

⚠️ Một việc kỹ thuật phải làm trước: `PROJECT_COORDS` và `PROJECT_IMG`
(`frontend/src/components/VnProjectMap.tsx:44-66`) **chỉ khai 5 dự án**. Dự án thứ 6 hiện lên
sẽ rơi vào toạ độ dự phòng của miền Bắc và ảnh vỡ. Thêm `Mapletree BG2` vào cả hai — sửa
hai dòng, làm trước buổi.

---

## Nguyên tắc của bài này

Ba nhóm khán giả, ba nhu cầu khác nhau, dưới 20 phút. Nguyên tắc xuyên suốt:

> **Mỗi slide NỘI DUNG (4–16) phải trả được cho ít nhất hai trong ba nhóm.**
> Slide 1–3 và 17 là khung bài, không áp luật này.

| Slide | Ban lãnh đạo | Giảng viên | Cả lớp |
|---|:---:|:---:|:---:|
| 1–3 · khung mở | ✓ | ✓ | ✓ |
| 4 · demo sản phẩm | ✓ | ✓ | ✓ |
| 5 · trả lời trong vài giây | ✓ | ✓ | |
| 6 · kiến trúc | ✓ | ✓ | ✓ |
| 7 · dữ liệu bẩn | ✓ | ✓ | ✓ |
| 8 · hệ mã 5 trục | ✓ | ✓ | ✓ |
| **9 · gán mã tự động** | ✓ | ✓ | ✓ |
| 10 · một cú bấm | ✓ | ✓ | ✓ |
| 11 · vì sao tin được | ✓ | ✓ | ✓ |
| **12 · giám sát Prometheus + Grafana** | ✓ | ✓ | ✓ |
| 13 · khoá học cho gì | ✓ | ✓ | ✓ |
| 14 · cần người có cả hai | ✓ | | ✓ |
| 15 · làm chủ công cụ | ✓ | ✓ | |
| 16 · giới hạn | ✓ | ✓ | ✓ |
| 17 · kết | ✓ | ✓ | ✓ |

Vì giảng viên **đã chấm từ trước**, bài này **không bày bằng chứng đối soát thành một chương**.
Đối soát xuất hiện đúng hai lần, đều dưới dạng một câu: slide 11 (lớp 1) và slide 14 (nhắc lại để nối).
Chi tiết đầy đủ để dành cho Phụ lục C · Q4.

---

## Khung thời gian

| Slide | Tên | Giây | Dồn |
|---|---|---:|---:|
| 1 | Bìa | 30 | 0:30 |
| 2 | Một câu hỏi | 60 | 1:30 |
| 3 | Vì sao khó — không phải vì ai lười | 60 | 2:30 |
| 4 | 🎬 Sản phẩm — HUB tra cứu | 90 | 4:00 |
| 5 | Trả lời trong vài giây | 75 | 5:15 |
| 6 | Kiến trúc — một sơ đồ duy nhất | 70 | 6:25 |
| 7 | Dữ liệu bẩn thật trông thế nào | 70 | 7:35 |
| 8 | Hệ mã 5 trục — cách người làm mô hình vốn nhìn | 80 | 8:55 |
| 9 | Gán mã tự động — bảy chốt hỏi, năm mã ra | 95 | 10:30 |
| 10 | 🎬 Một cú bấm | 75 | 11:45 |
| 11 | Vì sao tin được con số | 80 | 13:05 |
| **12** | **Giám sát — và khi hệ thống dừng, có người biết ngay** | **65** | **14:10** |
| 13 | Khoá học cho chúng em cái gì | 85 | 15:35 |
| 14 | Vì sao việc này cần cả hai phía | 70 | 16:45 |
| 15 | Làm chủ công cụ, không chỉ sử dụng công cụ | 70 | 17:55 |
| 16 | Giới hạn — và bước tiếp theo | 65 | 19:00 |
| 17 | Kết | 30 | **19:30** |

> ⚠️ **Khung 20 phút chỉ còn 35 giây đệm** — coi như không có. Với một lần demo trực tiếp
> ở slide 4 thì đây là mức rủi ro thật. **Bản chuẩn để tập là 17:30**, xem checklist ngay dưới;
> giữ 19:25 làm trần, không phải làm mục tiêu.

### Rút về 17:30 — bản khuyến nghị để tập

Từ 1170 giây, làm đủ 8 việc → còn **1050 giây = 17:30**, đệm 2 phút 30.

| # | Việc | Cắt |
|---|---|---:|
| 1 | Slide 5 → 60 giây (bỏ vế sau dòng chân về 6 biểu đồ) | −15s |
| 2 | Slide 6 → 55 giây (không đọc dòng chân công nghệ) | −15s |
| 3 | Slide 8 → 65 giây (bỏ đoạn giải thích trục mở) | −15s |
| 4 | Slide 10 → 60 giây | −15s |
| 5 | Slide 11 → 65 giây (bỏ diễn giải lớp 3, chỉ đọc nhãn) | −15s |
| 6 | Slide 12 → 50 giây (bỏ khối số thứ ba, chỉ nói Uptime và số object) | −15s |
| 7 | Slide 13 → 70 giây | −15s |
| 8 | Slide 16 → 50 giây | −15s |
| | **Tổng cắt** | **−120s** |

### Rút tiếp về 15:00 — khi bị đổi thời lượng tại chỗ

Từ 1050 giây (bản 17:30), cắt thêm 7 việc → còn **900 giây = 15:00**.

| # | Việc | Cắt |
|---|---|---:|
| 1 | Gộp slide 2 + 3 thành một slide 90 giây | −30s |
| 2 | Slide 4 → 75 giây (demo còn 2 thao tác thay vì 3) | −15s |
| 3 | Slide 7 → 55 giây (kể **1** ca thay vì 2) | −15s |
| 4 | Slide 9 → 75 giây (**giữ nguyên ví dụ và 52.290**, bỏ đoạn 429,6 tỷ) | −20s |
| 5 | **Bỏ hẳn slide 12** — giám sát là module điểm thưởng, cắt được mà không hổng mạch | −50s |
| 6 | Slide 14 → 60 giây | −10s |
| 7 | Slide 15 → 60 giây | −10s |
| | **Tổng cắt thêm** | **−150s** |

⚠️ **Không BỎ HẲN slide nào của Phần 4** (13–15) dù trễ giờ — chỉ rút gọn.
**Không bỏ slide 9** — đó là chỗ duy nhất cho thấy máy gán mã thế nào.
Slide **12** là slide đầu tiên được phép bỏ nguyên khi thiếu giờ: nó là module §7 điểm thưởng,
bỏ đi mạch bài vẫn liền vì slide 11 đã chốt xong ý "khi sai thì dừng".

## Bốn chỗ dễ vỡ thời gian

| Chỗ | Rủi ro | Cách chặn |
|---|---|---|
| **Slide 8 + 9 (hệ mã, gán mã)** | Người trình bày am hiểu sâu → hai slide liền nhau về cùng chủ đề, rất dễ nói quá 4 phút | Mốc cứng: **phút 8:55 rời slide 8 · phút 10:30 rời slide 9** |
| **Slide 14 (ví dụ cọc)** | Sân nhà, dễ sa đà giải thích cọc khoan nhồi vs cọc ép | Mốc cứng: **đến phút 16:45 phải rời slide 14** |
| **Slide 4 (demo 1)** | Bấm ngẫu hứng → thành 4 phút | Kịch bản **3 thao tác cố định**, viết ra giấy cầm tay (Phụ lục A) |
| **Bị hỏi giữa chừng** | Trôi toàn bộ phần sau | Trả lời một câu rồi hẹn *"chi tiết em xin để phần hỏi đáp"*. Trễ > 2 phút: bỏ slide 12 (xem checklist 15:00) |

## Hai mốc demo

| Mốc | Slide | Phút thứ | Thao tác |
|---|---|---|---|
| **Demo 1 — HUB tra cứu** | 4 | ≈ 2:30 → 4:00 | 3 thao tác cố định |
| **Demo 2 — Một cú bấm** | 10 | ≈ 10:30 → 11:45 | **Bấm Trigger trước mặt khán giả** — lần chạy này nạp dự án thứ 6 |
| **⭐ Màn chốt** | — | trong vấn đáp | Mở lại HUB, 5 dự án đã thành 6 |

> ⚠️ **Nói đúng về thời gian.** Số đo duy nhất có trong repo là **9 phút 56 giây** cho một
> phiên bản DAG **8 task** (`bronze → ge_public`, `Nhat_ky…:695`). Bản hiện tại có 10 task
> (thêm `landing` đầu và `public_ready` cuối), cộng thêm DAG thứ hai đồng bộ Supabase —
> **chưa ai bấm giờ trọn vòng**.
>
> Bấm ở slide 10 (phút ~10) thì kết quả rơi vào **giữa phần vấn đáp**. Đó là chỗ tốt, không phải
> chỗ dở: khán giả đã nghe xong bài, và bằng chứng tự đến. **Tuyệt đối không hứa mốc thời gian
> cụ thể trên sân khấu** — chỉ nói *"cuối buổi em xin mở lại"*.

## Năm ô chờ ảnh

| Mã | Dùng ở | Cần gì |
|---|---|---|
| **A** | Slide 7 | 2–3 ảnh chụp BOQ thật. Ưu tiên: 1 ảnh **mô tả song ngữ Anh–Việt chung một ô**, 1 ảnh **nhiều cột cùng tên "Amount"** |
| **B** | Slide 8 | 1 ảnh chụp sheet `04_keyword` của `rules/Rulebook_CodeNew_v1.1.xlsx` — thấy rõ cột `uu_tien`, `tu_khoa`, `gate_T1` |
| **C** | Slide 10 *(dự phòng — **để ngoài**)* | Ảnh chụp màn Graph DAG `tender01_local` **10 ô xanh** — dùng khi mất mạng lớp |
| **D** | Slide 4 *(dự phòng — **để ngoài**)* | Ảnh chụp khối bản đồ HUB đã lọc đẹp — dùng khi DEMO 1 hỏng |
| **E** | Slide 12 | Ảnh chụp bảng Grafana. **Ưu tiên bảng MinIO** (thấy rõ Uptime 3 tuần, 15 bucket, dung lượng 9%). **KHÔNG dùng bảng Spark** — xem cảnh báo ở slide 12 |

Chỉ **A**, **B** và **E** là ô viền đứt nằm trên slide. **C** và **D** là ảnh rời để sẵn trong một thư mục đã mở (checklist bước 21).

Ảnh **A** và **B** trùng đúng hai ô chờ điền **T2** và **T6** của bộ 18 slide Ban lãnh đạo
(`docs/bao-cao/slides.src.html`) — chụp một lần dùng cho cả hai bộ.
*(Lưu ý ký hiệu: T1–T5 trong tài liệu này luôn là **năm trục hệ mã**. Ô chờ ảnh dùng chữ A–D.)*

---

## Ba màu nhấn trên slide — mỗi màu một nghĩa

Một màu chủ đạo (xanh Newtecons) + ba màu nhấn có nghĩa cố định. Tỷ lệ tương phản đã đo;
biến thể sáng dùng trên slide xanh, biến thể đậm trên slide trắng.

| Màu | Trên slide xanh | Trên slide trắng | Nghĩa | Xuất hiện ở |
|---|---|---|---|---|
| 🟡 Amber | `#FFB020` — 3.66 (chữ lớn) | khối `#FFC95C→#FFA400`, chữ mực **9.4:1** | **TRỌNG TÂM** — nhìn vào đây trước | đúng **một** chỗ mỗi slide |
| 🟢 Emerald | `#34D399` | `#047857` — **5.2:1** | **ĐÃ KIỂM CHỨNG** | 11 · 12 · 13 · 15 |
| 🔴 Coral | `#FF6B4A` | `#C6320D` — **5.15:1** | **HẬU QUẢ NẾU SAI** | 6 · 7 · 9 · 11 · 13 · 15 |

Cyan `#41C0F2` giữ vai trò **cấu trúc** (vạch, ray, viền) — không mang nghĩa nội dung.

---

## Kho số liệu — mọi con số KẾT QUẢ trên slide phải lấy từ đây

Đã kiểm về file gốc ngày 2026-08-04. Số đếm cấu trúc (4 chặng, 3 trạm, 10 bước, 5 trục…) không tính.

| Con số | Nghĩa | Nguồn kiểm được | Dùng ở |
|---|---|---|---|
| 🔶 **5** dự án | Phạm vi dữ liệu | `data/raw/boq/` 5 file · `answers/dim_project.csv` | 3, 5, 15 |
| **70** trang tính · **186.582** ô | Dữ liệu thô — **riêng 5 file BOQ** | Chạy lại logic `jobs/bronze_ingest.py:78-92` bằng openpyxl | 3, 7 |
| **10.458** dòng công tác | Silver `s_boq_item` | `answers/s_boq_item.csv` · `jobs/verify_silver.py:18` | 5, 7, 9 |
| **8.024** dòng có giá | Vào bảng fact | `answers/fact_boq_item.csv` | Phụ lục C (Q3, Q4) |
| 🔶 **3.487.539.341.531** đồng | Σ chi phí 5 dự án | Cộng `amount` của `answers/s_boq_item.csv`; khớp chéo `answers/agg_project.csv` | 5 · Q4 |
| 🔶 **4.054.575.826.267** đồng | Σ khi có 6 dự án | `Nhat_ky…:825-827` | Q5 |
| **76** dòng từ vựng · **5** trục | Quy mô hệ mã (8 · 2 · 10 · 23 · 33) | Sheet `01_vocab` | 8 |
| **52.290** lượt gán mã | 10.458 dòng × 5 ô — không ô nào bỏ trống | Đo lại: tổng vết truy xuất của engine = 52.290, khớp tuyệt đối | **9** |
| **7** chốt hỏi (B1–B7) | Cascade của engine gán mã | `jobs/rulebook_cn.py:232-327` | **9** |
| **2.090** dòng đổi mã · **875** dòng đổi bộ môn · ≈ **429,6 tỷ** đ | Hậu quả nếu bỏ lá chắn "ranh giới từ" | Đo lại 2026-08-04: tắt regex ranh giới từ rồi chạy lại 10.458 dòng | **9** |
| **4.381 / 10.458** dòng (41,9%) | Số dòng KHÔNG dính mã thoát nào | `answers/s_boq_item.csv` — dùng để **không** nói "100% đủ 5 mã thực" | Chỉ khi bị hỏi |
| **16** mã khối thật ở trục 2 | Trục 2 là **trục mở** | `answers/s_boq_item.csv` cột `T2`: WHA/WHB/WHC · WH1–WH5 · FD–FH · CLB3 · ZZZ · XXX | 8 · Q3 |
| **254** luật (6 bảng luật cộng lại) | Quy mô bảng luật | `02_cat` 20 + `03_costcode` 81 + `04_keyword` 103 + `05_lien_thong` 25 + `06_default` 17 + `07_block` 8 | 8 · 9 |
| **161** mã (bộ mã cũ) · **64** ca kiểm thử | Nguồn gốc hệ mã | `Codebook_CodeNew.html` phần mở đầu · sheet `09_golden` | Q3 |
| **397.404** ô đối chiếu · lệch 0 | Kiểm chứng **tầng Silver** | `jobs/verify_silver.py:85-86` = 38 cột × 10.458 dòng. Lần chạy: `Nhat_ky…:246` (22/07) và `:292` (24/07, sau nâng engine v1.1) | 11, 13 |
| **48/48** phép kiểm (25 + 14 + 9) | Great Expectations 3 tầng | `expectations/results/ge_{silver,gold,public}.json` — **chạy 24/07/2026** | 11, 12 |
| **12** cột NOT NULL | Phép kiểm đầy đủ tầng Silver | `jobs/ge_runner.py:80-82` | Q10 |
| **15** bảng Iceberg (2 + 2 + 11) | Khối lượng đã dựng | `bronze_ingest.py:104-109` · `silver_build.py:137` · `silver_project.py:59` · `verify_gold.py` | 6, 12 |
| **10** bước tự động | DAG `tender01_local` | `dags/tender01_local.py:60-81` | 10, 12 |
| **6** chart · **5** viz tự viết | Dashboard Superset | `superset-metadata.sql` COPY `public.slices` · `plugin…/src/index.ts` | 5 |
| **8** công nghệ nguồn mở | Đường ống dữ liệu | Bảng §4 đề bài có **11 dòng** = 9 bắt buộc + 2 Bonus. Nhóm dựng **8/9 bắt buộc** | 14, 15 |
| **449** ô ẩn / **41** ô hiện | Trang ẩn — **file CC5** | `Nhat_ky…:395-411`. *(Global City: 450 ẩn / 75 hiện)* | 7 |
| **61.279** vs **61.270** (lệch 9 ô) | Ô "bóng" trong vùng gộp | `Nhat_ky…:153` · `jobs/bronze_ingest.py:49-63` | 7 |
| **3 tuần** uptime · **15** bucket · **5,91 K** object · **9%** dung lượng | Kho MinIO trên hạ tầng lớp | Ảnh chụp `Nhom1_MinIO Dashboard` (Grafana lớp) — **là số của hạ tầng DÙNG CHUNG cả lớp, không phải riêng nhóm** | **12** |
| **11** DAG · **32** slot trống · **0** task xếp hàng | Bộ điều phối Airflow lớp | Ảnh chụp `Nhom1_Airflow Observability` — 11 DAG là **tổng của mọi nhóm**, nhóm này chỉ có 3 | Chỉ nói khi bị hỏi |
| **9 phút 56 giây** | Thời gian DAG **8 task** `bronze→ge_public` | `Nhat_ky…:695`. **Bản 10 task chưa bấm giờ** | Chỉ nói khi bị hỏi |
| Dòng BOQ mẫu slide 9 | `Cung cấp và ép cọc đại trà PHC-A500` · `m` · `ST-WHA-BAS-PIL-PILE` | `answers/s_boq_item.csv` dòng 61 (excel_row 30, Yen Phong ESR, sheet `B2_RBWA`, 4.209 m) | **9** |

---

## Điều KHÔNG được nói

Mỗi dòng đều là chỗ **đã kiểm và thấy sai**.

| Cấm nói | Vì |
|---|---|
| *"Hệ thống xử lý được header gõ sai **Bock name**"* | Code **không** xử lý (`boq_parser.py:134-144` chỉ có `block`/`zone`), dữ liệu thật **0 ca**. Đây là ví dụ trong đề bài, không phải thành tích |
| *"Đã gộp mã gõ sai MEVS→MVES, INFRA→INFRAS, ULTILITY→UTILITY"* | Code có nhưng **chạy 0 lần** trên dữ liệu thật; comment trong code ghi là *"phòng bị"*. Ca thật là `M SHEET`/`M-SHEET`, 58 dòng |
| *"Có luật riêng loại dòng placeholder `# System`"* | Không có luật riêng; 0 ca trong 5 file thật |
| *"397.404 ô là đối chiếu toàn hệ"* | Đó là **tầng Silver**. Gold còn 145.337 ô nữa. Nói *"riêng tầng làm sạch"* |
| *"48 phép kiểm vừa chạy"* | Kết quả ghi **24/07/2026**. Hoặc chạy lại trước buổi, hoặc nói thẳng ngày |
| *"100% dòng đều được gán đủ 5 mã thực"* | Chỉ **4.381/10.458 dòng (41,9%)** không dính mã thoát nào. Nói *"mỗi dòng đều có đủ 5 ô, không ô nào bỏ trống"* — đó mới đúng |
| *"WHA tra trong từ điển mã"* | `01_vocab` chỉ định nghĩa 2 mã thoát cho trục 2. `WHA` sinh từ luật regex ở sheet **`07_block`**. Nếu bị hỏi, trả lời: tra ở `07_block` |
| Đọc nhãn `PILE` là *"đập đầu cọc"* | Nhãn trong từ điển là *"Đập đầu cọc / Công tác cọc"*, nhưng dòng ví dụ là **ép cọc đại trà**. Đọc là **"công tác cọc"** (nghĩa rộng) |
| Nói thời gian chạy phần gán mã | Số 25 giây là đo trên máy cá nhân hôm 04/08, **chưa có trong repo**. Chỉ nói khi bị hỏi, và nói rõ điều kiện đo |
| *"6 chart đều do nhóm tự viết"* | Chỉ **5**. Chart bản đồ tỉnh dùng `country_map` dựng sẵn |
| *"12 chart"* | Bảng `dashboard_slices` có 12 dòng vì 6 chart nhân bản sang bản mobile. Vẫn là **6** |
| *"Bấm vào miền là toàn bộ màn hình lọc lại"* | **Sai.** Backend bỏ tham số `region` cho KPI③ (`routes_kpi.py:26`) — bấm tile miền chỉ **bung lưới card**. Chỉ chip **loại hình** mới lọc thật |
| *"Trang ẩn nằm trong file BOQ"* | Cả 5 file BOQ **không có** sheet ẩn. Trang ẩn nằm ở `data/raw/project_info/` |
| *"Xử lý được mọi BOQ của công ty"* | Mới **5 bộ mẫu** |
| *"Đã tích hợp BIM"* | Đồng đội chưa bàn giao |
| *"CCM đang dùng hệ thống này"* | Mới trao đổi miệng. Chỉ được nói *"đã xem và thấy dùng được"* |
| Con số **kết quả** nào ngoài kho số liệu | Nguyên tắc truy nguồn |

**Hai chỗ chuẩn bị sẵn câu trả lời, phòng khi có người mở code ra soi:**

- Mở `jobs/projects.py` sẽ đếm ra **6** dự án. Trả lời: *"Danh mục khai 6, thư mục dữ liệu về 5 — hệ chỉ chạy phần có file thật. Dự án thứ 6 là bài test tổng quát hoá."*
- Đọc bảng §4 đề bài sẽ thấy **11** dòng. Trả lời: *"Chín dòng bắt buộc, nhóm em dựng tám — thiếu Trino. Hai dòng còn lại là phần điểm thưởng, nhóm em không làm."*

---

# PHẦN 1 — CÂU HỎI (2 phút 45)

> Nhiệm vụ: đưa **cả ba nhóm khán giả** về cùng một điểm xuất phát, bằng một câu hỏi
> mà người không làm dữ liệu cũng hiểu ngay.

## Slide 1 — Bìa

**Thông điệp chính:** HUB Tra cứu Đơn giá Đấu thầu — sản phẩm cuối khoá của nhóm Đấu thầu.

**Nội dung lên slide:**
- Tên đề tài: **HUB Tra cứu Đơn giá Đấu thầu**
- **Nhóm Đấu thầu** + tên các thành viên
- Tên người trình bày + bộ phận
- Logo Newtecons × MindX
- Dòng chân: *Tổng kết khoá Data Engineer · 2026*

**Số liệu / hình:** Không có số. Logo tại `frontend/public/brand/logo-ngang-white.png`.

**Lời thoại gợi ý:**
> Kính chào thầy cô và các anh chị. Em là [tên], bộ phận [bộ phận], nhóm Đấu thầu.
> Trước khoá học này, công việc hằng ngày của em là làm mô hình công trình — nói cách khác là sắp xếp thông tin của một toà nhà sao cho máy đọc được.
> Trong mười tám phút tới, em xin trình bày sản phẩm cuối khoá của nhóm. Có hai lần em sẽ mở máy chạy thật để mọi người xem, chứ không chỉ chiếu ảnh.

*(Câu thứ hai là hạt giống của toàn bài — gieo ngay ở giây thứ 15, để đến slide 14 không phải chứng minh lại. Đọc tên các thành viên nhóm, dù chỉ một mình trình bày.)*

**Thời lượng:** 30 giây

## Slide 2 — Một câu hỏi

**Thông điệp chính:** Câu hỏi "dự án này nên chào bao nhiêu một mét vuông" chính là đề bài lớp giao — và cũng là việc thật của phòng Đấu thầu.

**Nội dung lên slide:**
- Giữa slide, chữ lớn: **"Dự án nhà ở cao tầng sắp tới ở miền Nam — mình nên chào khoảng bao nhiêu triệu/m²?"**
- Ba dòng nhỏ bên dưới, xếp dọc như một quy trình:
  - Hỏi người đã từng làm dự án tương tự
  - Chờ tìm lại hồ sơ cũ
  - Quyết khi chưa kịp soát lại
- Khối nhấn bên phải, chữ lớn: **"Và đây cũng chính là đề bài lớp giao cho nhóm em"**

**Số liệu / hình:** Cố ý **không có số**. Slide này chạy bằng cảm giác nhận ra.

**Lời thoại gợi ý:**
> Em xin bắt đầu bằng một câu hỏi. *(đọc to câu hỏi trên slide, rồi **im 2 giây**)*
> Để trả lời câu này, hôm nay chúng ta thường phải đi hỏi người đã từng làm dự án tương tự. Người đó tìm lại hồ sơ cũ — có khi mất vài hôm. Và thường thì phải quyết trước khi kịp soát lại tới từng dòng.
> Em muốn nói rõ một điều: câu trả lời **đã tồn tại**. Nó nằm trong những bộ hồ sơ công ty đã chào thầu. Vấn đề chỉ là chúng ta chưa lấy nó ra nhanh được.
> **Và đây cũng chính là đề bài mà lớp giao cho nhóm em.** Một bài tập lớn, nhưng là việc có thật.

*(Câu cuối là bản lề gắn hai thế giới. Nói chậm, tách hẳn ra. **Ba dòng nhỏ mô tả điều kiện làm việc, không phán xét người** — không dùng "tin vào con số họ nhớ được", "thủ công", "lạc hậu"; trong phòng có người đang làm theo cách đó.)*

**Thời lượng:** 60 giây

## Slide 3 — Vì sao khó — không phải vì ai lười

**Thông điệp chính:** Dữ liệu đã có sẵn, nhưng ở dạng máy không đọc được và người thì mỗi người hiểu một kiểu.

**Nội dung lên slide:**
- Bốn gạch đầu dòng:
  - Mỗi bộ hồ sơ một cách trình bày
  - Tiếng Anh và tiếng Việt lẫn lộn trong cùng một cột
  - Tiêu đề viết tắt tuỳ người, mỗi dự án một kiểu
  - **File thông tin dự án** có trang ẩn chứa dự án khác
- Khối số bên phải: 🔶 **5** bộ hồ sơ · **70** trang tính · **186.582** ô *(riêng phần BOQ)*

**Số liệu / hình:** 5 bộ BOQ · 70 trang tính · 186.582 ô — kiểm bằng openpyxl trên `data/raw/boq/`.
⚠️ Gạch đầu dòng thứ tư nói về `data/raw/project_info/`, **không phải** file BOQ — cả 5 file BOQ không có sheet ẩn nào. Ghi rõ chữ *"file thông tin dự án"* để không gây hiểu nhầm với khối số bên cạnh.

**Lời thoại gợi ý:**
> Vì sao khó? Không phải vì ai lười.
> Năm bộ hồ sơ này, mỗi bộ do một người làm, ở một thời điểm khác nhau, cho một chủ đầu tư khác nhau. Không ai làm sai cả.
> Nhưng hệ quả thì có thật: cùng một công tác, hai dự án ghi hai kiểu. Tiếng Anh tiếng Việt nằm chung một ô. Và trong file thông tin dự án còn có những trang ẩn, chứa dữ liệu của một dự án hoàn toàn khác.
> Riêng phần bảng khối lượng đã là bảy mươi trang tính, hơn một trăm tám sáu nghìn ô. Máy không đọc được, mà người thì mỗi người hiểu một kiểu.
> Vấn đề của chúng ta không phải ai đó làm ẩu — mà là **chúng ta chưa có một ngôn ngữ chung**.

*(Không đưa ảnh vào slide này — ảnh để dành slide 7, nơi có thời gian dừng lại chỉ trỏ. Có thể thêm một câu bắc cầu với nhóm bạn: *"Chỗ này chắc nhóm Thi công cũng gặp — dữ liệu đầu vào của cả hai nhóm đều ra từ cùng một kho hồ sơ."*)*

**Thời lượng:** 60 giây

---

# PHẦN 2 — CÂU TRẢ LỜI (2 phút 45) 🎬

> Nhiệm vụ: **cho thấy thứ chạy được, trước khi giải thích bất cứ điều gì**.

## Slide 4 — Sản phẩm: HUB tra cứu 🎬 DEMO 1

**Thông điệp chính:** Câu hỏi đầu bài, bây giờ trả lời bằng ba cú bấm.

**Nội dung lên slide:** Slide này **chỉ là bản lề** — nền xanh thương hiệu, một dòng chữ lớn:
> **Chuyển sang màn hình thật**

Không bullet, không số, không ảnh. Chiếu 2 giây rồi Alt+Tab.

**Số liệu / hình:** Không. Toàn bộ nội dung nằm trên màn hình thật.
`⬜ Dự phòng: ảnh D nếu HUB không lên.`

**Lời thoại gợi ý:**
> Thay vì mô tả, em xin mở luôn cái đã làm ra.
> *(Alt+Tab sang trình duyệt đã đăng nhập sẵn, đã cuộn tới khối bản đồ)*
> → **Chạy kịch bản 3 thao tác ở Phụ lục A.**

*(**Không** bình luận giao diện. **Không** nói tên công nghệ ở đây — để dành slide 6. **Không** cuộn xuống khối dashboard Superset.)*

**Thời lượng:** 90 giây

> **Vì sao demo đặt ở phút thứ 3 chứ không phải cuối bài — hai lý do:**
> **① Giữ khán giả.** Ban lãnh đạo chỉ cần thấy một thứ chạy được là ở lại hết bài; sau đó nói kỹ thuật bao nhiêu họ cũng nghe, vì đã tin. Nếu để demo cuối, mười phút đầu phải "gánh" họ bằng chữ.
> **② Bảo hiểm rủi ro.** Demo hỏng ở phút 3 thì còn 15 phút để gỡ bằng slide. Demo hỏng ở phút 16 thì kết thúc bài bằng một màn hình lỗi.

## Slide 5 — Trả lời trong vài giây

**Thông điệp chính:** Vừa rồi là toàn bộ dữ liệu đấu thầu của 5 dự án, đã chuẩn hoá và kiểm chứng.

**Nội dung lên slide:**
- Ba khối số lớn nằm ngang:
  - 🔶 **5** dự án
  - **10.458** dòng công tác đã chuẩn hoá
  - 🔶 **3.487.539.341.531** đồng tổng chi phí
- Dải nhấn phía trên ba khối số: *Trước: vài hôm, và thường phải quyết trước khi kịp soát → Bây giờ: **ba cú bấm***
- Dòng ghi chú cuối, cỡ nhỏ: *Đề bài yêu cầu dashboard 4 thành phần — nhóm dựng 6 biểu đồ, **5 cái phải tự viết***

⚠️ **Không đưa mốc thời gian nào lên slide** ("mười giây", "vài giây"…) — chưa bấm giờ, không có nguồn kiểm được. Lời thoại được nói *"khoảng mười giây"*; slide thì không.

**Số liệu / hình:** 5 · 10.458 · 3.487.539.341.531 · 6 chart / 5 viz tự viết.

**Lời thoại gợi ý:**
> Cái vừa rồi mất khoảng mười giây. Cùng câu hỏi đó, trước đây mất vài hôm và thường phải quyết trước khi kịp soát lại.
> Đằng sau nó là năm dự án, hơn mười nghìn dòng công tác, tổng chi phí ba nghìn bốn trăm tám bảy tỷ đồng. Mỗi con số này đều truy ngược được về đúng dòng trong hồ sơ gốc.
> Đề bài yêu cầu dashboard có bốn thành phần. Nhóm em dựng sáu biểu đồ, trong đó năm cái phải tự viết — vì không có biểu đồ dựng sẵn nào hiển thị được dải đơn giá theo cách phòng Đấu thầu cần đọc.

*(Câu cuối **không quay mặt về phía giảng viên** — nhóm Thi công làm cùng đề bài đang ngồi đó. Nêu lý do nghiệp vụ, không nêu như thành tích. Nói **"năm cái tự viết"**, không phải sáu.)*

**Thời lượng:** 75 giây

---

# PHẦN 3 — MỞ NẮP (6 phút 45)

> Nhiệm vụ: phần dành cho **cả lớp và giảng viên**.
> Ban lãnh đạo vẫn theo được vì mỗi slide mở đầu bằng một câu diễn giải đời thường.
> **Quy tắc:** câu đời thường **trước**, tên công nghệ **sau** — và mỗi tên công nghệ gắn với một việc bằng tiếng Việt.

## Slide 6 — Kiến trúc: một sơ đồ duy nhất

**Thông điệp chính:** Hồ sơ đi qua bốn chặng, mỗi chặng sạch hơn chặng trước, và giữa các chặng có trạm kiểm tra.

**Nội dung lên slide:** Đúng **một sơ đồ** nằm ngang:

```
Hồ sơ         →   THÔ      →   SẠCH     →   TỔNG HỢP  →   PHỤC VỤ   →   Màn hình
SharePoint        (bronze)     (silver)     (gold)        (public)      tra cứu
                       ▲            ▲            ▲
                    ┌──┴────────────┴────────────┴──┐
                    │  3 TRẠM KIỂM TRA — không đạt  │
                    │  thì dừng, không xuất số      │
                    └───────────────────────────────┘
        └────────── Airflow điều phối toàn bộ ──────────┘
```

Dòng chân, mỗi tên gắn một việc:
*Spark tính · Iceberg lưu bảng · MinIO chứa file · Airflow điều phối · Great Expectations kiểm · PostgreSQL phục vụ · Superset vẽ biểu đồ · Docker đóng gói*

**Số liệu / hình:** 15 bảng dữ liệu · 4 chặng · 3 trạm kiểm tra.

**Lời thoại gợi ý:**
> Đây là toàn bộ hệ thống trên một hình.
> Hồ sơ đi từ trái sang phải qua bốn chặng: thô — giữ nguyên như file gốc; sạch — đã chuẩn hoá và gán mã; tổng hợp — đã cộng theo dự án và theo nhóm công tác; phục vụ — đưa ra cho màn hình tra cứu.
> Ba chỗ có hình cái cổng là trạm kiểm tra. Không đạt thì dừng ngay tại đó.
> *(chỉ dòng chân, nói nhanh)* Với các bạn trong lớp: đây đúng là kiến trúc medallion mình học. Mười lăm bảng dữ liệu, mỗi công cụ làm đúng một việc — cái tính, cái lưu, cái điều phối, cái gác cổng.

*(Slide này phải **sạch**: một sơ đồ, không hơn. **Không đọc liền một hơi bốn tên sản phẩm nước ngoài** — nói việc trước, tên sau.)*

**Thời lượng:** 70 giây

## Slide 7 — Dữ liệu bẩn thật trông thế nào

**Thông điệp chính:** Cái khó không phải là dữ liệu sai — mà là dữ liệu sai **mà không báo lỗi**.

**Nội dung lên slide:**
- Nửa trái: **ảnh chụp BOQ thật** *(ô chờ ảnh **A**)*
- Nửa phải: ba ca, mỗi ca một dòng tiêu đề + một dòng số:
  - **Trang ẩn chứa dự án khác** — 449 ô ẩn / 41 ô hiện
  - **Ô "bóng" trong vùng gộp** — 61.279 vs 61.270, lệch 9 ô
  - **Nhiều cột cùng tên "Amount"** — phải lấy cột phải nhất
- Dòng dưới cùng: **186.582 ô thô → 10.458 dòng công tác thật**

**Số liệu / hình:**
`⬜ CHỜ ẢNH — A: 2–3 ảnh chụp BOQ thật.`
449/41 ô — **đây là số của riêng file CC5** (`Nhat_ky…:395-411`); file Global City là 450 ẩn / 75 hiện.

**Lời thoại gợi ý:**
> Đây là hồ sơ thật. *(chỉ vào ảnh)*
> Em xin kể ba ca, và cả ba đều cùng một kiểu: **sai mà không báo lỗi**.
> Ca thứ nhất: hai file thông tin dự án có trang ẩn — tàn dư template của dự án khác. Riêng file Mizuki, phần ẩn nhiều gấp mười một lần phần thật: bốn trăm bốn chín ô so với bốn mươi mốt. Đọc nhầm là sai diện tích sàn, mà diện tích sàn là mẫu số của toàn bộ đơn giá trên mét vuông. Sai một chỗ, sai hết.
> Ca thứ hai: trạm kiểm tra báo đỏ vì hai cách đọc file cho hai con số khác nhau, lệch đúng chín ô. Truy ra cả chín đều là ô nằm trong vùng gộp — file vẫn lưu chữ ở đó, nhưng Excel không hiện.
> Ca thứ ba: cột thành tiền bị tách theo từng tháp, nên trong một trang có nhiều cột cùng tên "Amount". Lấy nhầm cột là ra tổng của một tháp thay vì tổng cả dự án.
> *(chỉ dòng dưới)* Sau khi xử lý hết: từ một trăm tám sáu nghìn ô thô, còn mười nghìn bốn trăm năm tám dòng công tác thật.

*(**Chỉ kể ba ca thật này** — xem bảng "Điều KHÔNG được nói". Nhấn cụm **"sai mà không báo lỗi"** ba lần. Khung 15 phút: bỏ **ca thứ hai** — ô "bóng" là ca khó kể nhất và ít trực quan nhất.)*

**Thời lượng:** 70 giây

## Slide 8 — Hệ mã 5 trục: luật nằm trong bảng, không nằm trong phần mềm

**Thông điệp chính:** Nhóm dạy máy nhìn công trình theo đúng cách người làm mô hình vốn đã nhìn — và toàn bộ luật nằm trong một file Excel, không nằm trong code.

**Nội dung lên slide:**
- Dưới tiêu đề, một dòng dẫn: *Năm trục này nhóm em không nghĩ ra — đó là cách một mô hình công trình vốn đã được tổ chức. Em chỉ viết lại cho máy hiểu.*
- Bảng 5 dòng bên trái:

| Trục | Trả lời câu hỏi | Ví dụ |
|---|---|---|
| 1 | Thuộc bộ môn nào | Kết cấu · Hoàn thiện · Nội thất · Hạ tầng · Cảnh quan |
| 2 | Ở khối nào | Khối kho A/B/C · Khối nhà 1–5 — **trục mở, máy tự sinh mã** |
| 3 | Ở cao độ nào | Ngầm · Đế · Thân · Mái · Vỏ |
| 4 | Là cấu kiện gì | Cọc · Móng · Cột · Sàn · Tường xây |
| 5 | Làm bằng gì | Bê tông · Cốt thép · Ván khuôn · Thép hình |

- Bên phải: **ảnh chụp bảng luật** *(ô chờ ảnh **B**)*
- Hai khối số: **76** mã · 4 trục đóng · và **16** mã khối máy tự sinh 🟡

**Số liệu / hình:**
`⬜ CHỜ ẢNH — B: sheet 04_keyword của Rulebook, thấy rõ cột uu_tien / tu_khoa / gate_T1.`
4 trục có từ vựng đóng (8 · 10 · 23 · 33 = 74 mã, cộng 2 mã thoát của trục 2 = **76 dòng** trong `01_vocab`); **trục 2 là trục MỞ** — mã sinh từ 8 luật regex ở sheet `07_block`, dữ liệu thật ra **16 mã khối**. Engine cố tình không kiểm vocab trục 2 (`jobs/rulebook_cn.py:324`).

**Lời thoại gợi ý:**
> Đây là phần em xin một phút rưỡi.
> Mỗi dòng trong hồ sơ được gán năm nhãn, trả lời năm câu hỏi: thuộc bộ môn nào, nằm ở khối nào, ở cao độ nào, là cấu kiện gì, làm bằng gì.
> Mọi người nhìn cột giữa sẽ thấy: **đây chính là cách một mô hình công trình vốn đã được tổ chức**. Em nhìn ra được năm trục này vì em làm mô hình — em không phát minh ra nó, em chỉ viết lại cho máy hiểu.
> Bốn trục có danh sách mã cố định. Riêng trục thứ hai — khối, phân khu — để mở, vì mỗi dự án chia khối một kiểu; máy tự sinh mã từ luật, dữ liệu thật ra mười sáu mã khối.

*(Slide **đắt nhất về chuyên môn**. Câu "cách một mô hình công trình vốn đã được tổ chức" là **tiền đề của câu chốt slide 17** — bỏ nó thì câu kết không có chân đứng. **Mốc cứng: rời slide này ở phút 9:25.** Không đọc tên viết tắt tiếng Anh của mã.)*

**Thời lượng:** 80 giây

## Slide 9 — Gán mã tự động: mỗi dòng đi qua bảy chốt hỏi

**Thông điệp chính:** Không ai gõ tay — máy đọc từng dòng, hỏi bảy câu, trả về đúng năm mã; và toàn bộ luật nằm trong file Excel chứ không trong phần mềm.

**Nội dung lên slide:** Ba dải ngang, đọc từ trên xuống — đây là slide **cho thấy hành động**, không mô tả hệ thống.

1. **Một dòng BOQ thật** trong thẻ trắng: `Cung cấp và ép cọc đại trà PHC-A500` · đơn vị `m`
2. **Bảy chốt** nằm ngang: `B1 nhãn có sẵn` → `B2 mã chi phí` → `B3 đọc chữ mô tả` → `B4 toà nhà` → `B5 suy ra ô thiếu` → `B6 điền mặc định` → **`B7 KIỂM — sai thì dừng`** *(ô cuối tô đỏ)*
3. **Năm mã ra**, mỗi mã một thẻ: `ST` Kết cấu · `WHA` Nhà kho A · `BAS` Phần ngầm · `PIL` Cọc · `PILE` Công tác cọc
4. Bên phải hai khối số: **52.290** lượt gán mã 🟡 · **254** luật trong 1 file Excel

**Số liệu / hình:**
Dòng ví dụ có thật — `answers/s_boq_item.csv` dòng 61 (excel_row 30, dự án Yen Phong ESR, sheet `B2_RBWA`, khối lượng 4.209 m). Năm mã lấy nguyên từ file, `class_code = ST-WHA-BAS-PIL-PILE`.
**52.290** = 10.458 dòng × 5 ô, đã đo lại: tổng vết truy xuất khớp tuyệt đối.
Dòng chân: bỏ **một** lá chắn "ranh giới từ" → **2.090 dòng đổi mã · 875 dòng đổi cả bộ môn · ≈ 429,6 tỷ đồng** xếp nhầm nhóm chi phí, **không dòng nào báo lỗi**.

**Lời thoại gợi ý:**
> Vậy máy gán mã cho từng dòng như thế nào? Em lấy một dòng có thật trong hồ sơ. *(chỉ thẻ trên)* "Cung cấp và ép cọc đại trà PHC-A500", đơn vị mét.
> Dòng này đi qua bảy chốt hỏi, hỏi từ chắc chắn nhất tới phỏng đoán: nhà thầu đã ghi sẵn nhãn chưa — mã chi phí nội bộ nói gì — trong chữ mô tả có từ khoá nào — thuộc toà nào — ô nào còn trống mà suy ra được — vẫn trống thì điền mặc định đã khai báo. Chốt trước điền rồi thì chốt sau **không được đè lên**.
> *(chỉ ô B7)* Chốt cuối không sửa gì cả — nó chỉ có quyền **dừng**. Thiếu một ô, hoặc mã không nằm trong danh mục đã duyệt, là dừng cả mẻ. Thà không có báo cáo còn hơn có báo cáo sai.
> *(chỉ năm thẻ dưới)* Và đây là kết quả: Kết cấu — nhà kho A — phần ngầm — cọc — công tác cọc. Đọc năm mã ra là một câu tiếng Việt trọn nghĩa.
> Nhân lên mười nghìn bốn trăm năm tám dòng là **năm mươi hai nghìn hai trăm chín mươi lượt gán**, không một ô nào bỏ trống. Không ai gõ tay ô nào cả.
> *(chỉ dòng chân)* Em xin nói một con số để thấy vì sao phải cẩn thận. Trong bộ luật có một lá chắn buộc máy chỉ khớp khi từ khoá đứng thành **một từ trọn vẹn** — tìm chữ "tô" thì không được nhận nhầm chữ "tô" trong "bê tông". Nhóm em thử bỏ đúng lá chắn đó rồi chạy lại: hai nghìn không chín mươi dòng đổi mã, tám trăm bảy lăm dòng đổi cả bộ môn, tương đương gần **bốn trăm ba mươi tỷ đồng** xếp nhầm nhóm chi phí. Và **không một dòng nào báo lỗi**.

*(Slide này trả lời câu hỏi mà cả lớp và giảng viên đều chờ: "gán tự động nghĩa là sao". Với Ban lãnh đạo thì con số 429,6 tỷ mới là chỗ đọng lại — nói chậm câu cuối. **Không nói "100% dòng đều đủ 5 mã thực"**: thực tế 4.381/10.458 dòng — 41,9% — không dính mã thoát nào; phần còn lại có ít nhất một ô là mã thoát, chủ yếu ở trục 2 với hạng mục dùng chung.)*

**Thời lượng:** 95 giây

## Slide 10 — Một cú bấm 🎬 DEMO 2

**Thông điệp chính:** Từ hồ sơ trên mạng nội bộ tới màn hình tra cứu là mười bước, và không ai đụng tay vào giữa chừng.

**Nội dung lên slide:** Sơ đồ chuỗi 10 ô nằm ngang, ba ô kiểm tra tô màu khác:

```
lấy hồ sơ → đọc thô → làm sạch → gắn dự án → ⛔KIỂM → tổng hợp → ⛔KIỂM → đưa ra phục vụ → ⛔KIỂM → xong
```

**Số liệu / hình:** 10 bước · 3 trạm kiểm tra. **Không đưa thời lượng lên slide** — bản 10 task chưa bấm giờ trọn vòng.
`⬜ Dự phòng: ảnh C.`

**Lời thoại gợi ý:**
> *(Alt+Tab sang tab Airflow, bấm ▶ Trigger ngay trước mặt khán giả)*
> Em vừa thả hồ sơ của **một dự án thứ sáu** — dự án mà hệ thống chưa từng nhìn thấy — lên thư mục chung. Và bây giờ em bấm một nút. Từ giờ tới hết, không ai đụng vào nữa.
> *(rê chuột dọc chuỗi ô, đọc **đúng theo sơ đồ**)* Mười bước: lấy hồ sơ, đọc thô, làm sạch, gắn dự án — kiểm — tổng hợp — kiểm — đưa ra phục vụ — kiểm — xong.
> *(dừng ở ba ô kiểm tra)* Ba ô này là trạm kiểm tra. Nếu số không khớp, chuỗi dừng ngay tại đây — màn hình tra cứu vẫn giữ nguyên số cũ, chứ không bao giờ hiện ra một con số sai.
> **Thà thấy số cũ còn hơn thấy số sai.**
> *(chỉ ô cuối)* Ô cuối không tính toán gì cả — nó chỉ báo "xong rồi". Và khi nó xanh, cái báo đó **tự khởi động** chuỗi thứ hai đẩy số ra màn hình tra cứu. Vẫn không ai bấm thêm.
> Em để nó chạy, mình đi tiếp. **Cuối buổi em xin mở lại đúng màn hình lúc nãy.**

*(Câu cuối là **hạt giống** — nó hứa một điều sẽ được trả ở phần vấn đáp, và giữ khán giả ngồi lại. Nói ở **thì hiện tại**: luồng đang chạy dở là bằng chứng nó thật. **Đừng nói "vừa xong"**. **Bỏ chữ "máy chủ"** — nó mở đường vào câu hỏi Supabase giữa lúc demo. Câu **"thà thấy số cũ còn hơn thấy số sai"** là câu ăn tiền nhất với Ban lãnh đạo — nói chậm, dừng một nhịp.)*

**Thời lượng:** 75 giây

> **⭐ Đây là điểm bấm của màn tổng quát hoá.** Lần chạy này nạp dự án thứ 6 vào hệ.
> Luồng mất lâu hơn phần còn lại của bài, nên kết quả sẽ hiện ra **trong lúc vấn đáp** —
> xem "Màn chốt" ở cuối Phụ lục A. Đừng hứa mốc thời gian cụ thể trên sân khấu.

## Slide 11 — Vì sao tin được con số

**Thông điệp chính:** Khi hệ thống sai, nó không im lặng.

**Nội dung lên slide:** Ba lớp xếp dọc + một cơ chế:
1. **Đối chiếu từng ô** với bộ số chuẩn kiểm tay — riêng tầng làm sạch là **397.404 ô, lệch 0**
2. **48 phép kiểm tự động** bằng luật — **48/48 đạt**
3. **Bất biến số học** — tổng chi phí phải giữ nguyên qua mọi tầng

→ **Cơ chế thi hành: cổng chặn** — không đạt thì dừng, không xuất số

**Số liệu / hình:** 397.404 ô = 38 cột × 10.458 dòng (`jobs/verify_silver.py:85-86`) · 48/48 = 25 + 14 + 9 (`expectations/results/`, chạy 24/07/2026).

**Lời thoại gợi ý:**
> Câu hỏi tiếp theo chắc chắn sẽ là: máy gán mã thì lấy gì bảo đảm nó gán đúng?
> Em trả lời bằng ba lớp.
> Lớp thứ nhất: nhóm em làm sẵn một bộ số chuẩn bằng tay từ trước, rồi đối chiếu **từng ô một**. Riêng tầng làm sạch là gần bốn trăm nghìn ô, **không lệch một ô nào**.
> Lớp thứ hai: bốn mươi tám phép kiểm tự động bằng luật.
> Lớp thứ ba: tổng chi phí phải giữ nguyên qua mọi tầng — cộng lại theo nhóm mà lệch quá một đồng là hỏng.
> Và cả ba lớp đó được thi hành bằng một cơ chế duy nhất: **cổng chặn**. Không đạt thì dừng, không xuất số ra ngoài.
> Điều đáng tin ở đây không phải là hệ thống chạy đúng — mà là **khi nó sai thì nó không im lặng**.

*(Nói **"riêng tầng làm sạch"** — không nói 397.404 là toàn hệ. Nói *"gần bốn trăm nghìn ô, không lệch một ô nào"*, không đọc trần con số. Nếu bị hỏi "sao ra 397.404?" → **38 cột × 10.458 dòng**. Ba lớp ở đây khớp đúng ba lớp của Phụ lục C · Q4.)*

**Thời lượng:** 80 giây

## Slide 12 — Giám sát: và khi hệ thống dừng, có người biết ngay

**Thông điệp chính:** Đáng tin không phải vì hệ thống chạy đúng, mà vì khi nó dừng thì có người biết ngay — không ai phải ngồi canh.

**Nội dung lên slide:**
- Tiêu đề hai dòng: *Và khi hệ thống dừng, / **có người biết ngay***
- Dòng dẫn: *Nhóm em dựng ba bảng theo dõi trên Grafana, đọc chỉ số Prometheus thu từ hạ tầng lớp — Airflow, MinIO và Spark.*
- Bên trái: **ảnh chụp bảng Grafana** *(ô chờ ảnh **E**)*
- Bên phải, ba khối số: **3 tuần** 🟡 chạy liên tục · **5.910** object · 15 bucket · **9%** dung lượng kho đã dùng
- Dòng ghi chú: tên ba bảng + *"module nâng cao §7 của đề bài, phần điểm thưởng"*

**Số liệu / hình:**
`⬜ CHỜ ẢNH — E: ảnh chụp bảng Grafana. Ưu tiên bảng MinIO vì thấy rõ Uptime và dung lượng.`
Mọi con số đọc thẳng từ ảnh chụp dashboard `Nhom1_MinIO Dashboard` và `Nhom1_Airflow Observability`
(Uptime 3 tuần · 15 bucket · 5,91 K object · Capacity used 9% · DAG Count 11 · Queued Tasks 0 ·
Executor Open Slots 32 · làm mới 30 giây).

**Lời thoại gợi ý:**
> Slide vừa rồi nói khi số sai thì hệ thống dừng. Nhưng dừng mà không ai biết thì cũng như không.
> Nhóm em dựng ba bảng theo dõi trên Grafana — số liệu do Prometheus thu về từ hạ tầng lớp mà đường ống của nhóm đang chạy trên đó. Một bảng cho bộ điều phối, một bảng cho kho dữ liệu, một bảng cho phần tính toán.
> *(chỉ vào ba khối số)* Kho dữ liệu chạy liên tục **ba tuần** không gián đoạn, đang giữ gần **sáu nghìn** tệp trong mười lăm ngăn, và mới dùng hết **chín phần trăm** dung lượng — còn rất nhiều chỗ cho những dự án tiếp theo.
> Điểm em muốn nói: không ai phải ngồi canh màn hình. Có chuyện thì bảng theo dõi tự đổi màu.

*(⚠️ **Ba điều bắt buộc** khi nói slide này:*
*① Nói **"hạ tầng lớp"**, không nói "hệ thống của em". Các bảng này theo dõi hạ tầng **dùng chung cả lớp** — `11 DAG` là tổng DAG của mọi nhóm, không phải 3 DAG của nhóm; `15 bucket` cũng không phải riêng bucket `tender01`. Nói sai chỗ này là cả lớp biết ngay.*
*② **Không chiếu ảnh bảng Spark.** Ảnh đó hiện `Executors 0 · CPU 0,0%` vì đường ống chạy `local[*]` trên host Airflow chứ không chạy trên worker của cụm — nó **mâu thuẫn thẳng** với điều sẽ thừa nhận ở slide 16. Nếu bị hỏi "có theo dõi Spark không": có, có bảng riêng, nhưng cụm chưa dùng được nên chỉ số bằng 0.*
*③ Xưng **"nhóm em"**, không xưng "em" — phần này do đồng đội dựng. Không đi sâu vào cấu hình scrape/exporter.)*

**Thời lượng:** 65 giây

---

# PHẦN 4 — NGƯỜI & NĂNG LỰC (4 phút 15)

> Nhiệm vụ: trả lời trực tiếp câu hỏi của **Ban lãnh đạo**.
> Ba slide leo đúng ba nấc: **cá nhân** → **vai trò** → **vị thế công ty**.
> **Không được BỎ slide nào của phần này** dù trễ giờ — chỉ được rút gọn theo checklist mục 6–8.

## Slide 13 — Khoá học cho chúng em cái gì

**Thông điệp chính:** Trước khoá học chúng em hiểu công trình, nhưng không biến được nó thành dữ liệu dùng được.

**Nội dung lên slide:** Bảng hai cột:

| TRƯỚC | SAU |
|---|---|
| Hiểu cấu kiện và cách phân loại công trình | Dựng được đường đi của dữ liệu từ nguồn tới màn hình |
| Đọc được hồ sơ, biết chỗ nào là chỗ nào | Biết cách kiểm chứng để **tin được** con số |
| Dừng lại ở những file Excel rời rạc | Biết tự động hoá việc lặp đi lặp lại |

Dòng ghi chú cuối slide, **cỡ nhỏ** (cố ý — nêu như khối lượng đã dựng, không phải để khoe): *15 bảng dữ liệu · 10 bước tự động · 48 phép kiểm — do nhóm tự dựng và tự kiểm chứng*

**Số liệu / hình:** 15 bảng · 10 bước · 48 phép kiểm — nêu như **khối lượng đã dựng**, không phải để khoe.

**Lời thoại gợi ý:**
> Em xin nói thẳng cái em **không** làm được trước khoá học.
> Em hiểu công trình, em đọc được hồ sơ, em biết chỗ nào là chỗ nào. Nhưng em dừng lại ở đó — ở những file Excel rời rạc, và mỗi lần cần thì lại mở ra làm tay từ đầu.
> Khoá học cho chúng em ba thứ: dựng được đường đi của dữ liệu; biết cách kiểm chứng để tin được con số mình làm ra; và biết tự động hoá việc lặp lại.
> Toàn bộ chuỗi mọi người vừa xem — mười lăm bảng dữ liệu, mười bước tự động, bốn mươi tám phép kiểm — là do nhóm em tự dựng và tự kiểm chứng.

*(Khác bộ slide Ban lãnh đạo: ở đây **được phép** nói tên công nghệ vì có giảng viên và cả lớp. Nhưng để ở dòng chân, một lần. **Khung 15 phút: bỏ cụm "bốn mươi tám phép kiểm"** — vì slide 11 đã bị rút mất lớp đó.)*

**Thời lượng:** 85 giây

## Slide 14 — Vì sao việc này cần cả hai phía

**Thông điệp chính:** Bài toán này nằm đúng chỗ giao nhau — thiếu một trong hai phía đều không đi hết được.

**Nội dung lên slide:** Bảng ba cột — **tiêu đề cột là điều kiện, không phải loại người**:

| Nếu chỉ có phía dữ liệu | Nếu chỉ có phía chuyên môn | Khi có cả hai |
|---|---|---|
| Nhìn thấy cột và dòng, chưa biết "Bill 3" là phần nào của công trình | **Gán đúng — vì người làm hiểu công trình** | Viết được luật, vì hiểu công trình |
| Cọc khoan nhồi và cọc ép đọc gần giống nhau → dễ gộp chung một mã | Nhưng làm bằng tay, mỗi người một kiểu | Dựng được đường đi để chạy tự động |
| Dựng được chuỗi xử lý, nhưng số ra chưa dùng được | Và không ai có thời gian soát lại tới từng dòng | Tự kiểm chứng được kết quả của chính mình |

**Số liệu / hình:** 397.404 ô — nhắc lại để nối về slide 11.

**Lời thoại gợi ý:**
> Em xin lấy một ví dụ có thật, và người mắc là chính em.
> Hồi đầu em để máy đọc mô tả công tác. Gặp "cọc khoan nhồi" và "cọc ép", máy thấy hai chuỗi chữ gần giống nhau nên gộp chung một mã. Số vẫn ra, hệ thống vẫn chạy, không có lỗi nào cả — nhưng số đó sai, và **sai một cách im lặng**. Em chỉ phát hiện ra khi đối chiếu tay.
> Cột giữa là cách chúng ta vẫn làm hôm nay, và nó **gán đúng** — vì người làm hiểu công trình. Chỉ có điều làm bằng tay, và không ai có thời gian soát lại gần bốn trăm nghìn ô.
> Em không nói mình giỏi hơn ai. Em nói **bài toán này đòi hỏi đứng được ở cả hai phía** — và đó là chỗ khoá học vừa rồi đã bù vào cho chúng em.

*(Đây là chỗ dễ mất lòng nhất trong cả bài, vì **chữ trên slide đứng 70 giây** còn lời thoại thì trôi qua. Ba việc bắt buộc: ① tiêu đề cột là **điều kiện**, không dán nhãn loại người; ② dòng đầu cột giữa là **lời khen**; ③ ví dụ cọc lấy **chính mình và cái máy** làm chủ ngữ, không lấy "một người chỉ giỏi dữ liệu". Không dùng chữ "người lai", "hybrid", "unicorn". **Mốc cứng: rời slide ở phút 16:45.**)*

**Thời lượng:** 70 giây

## Slide 15 — Làm chủ công cụ, không chỉ sử dụng công cụ

**Thông điệp chính:** Sau khoá học, Newtecons ngồi cùng bàn với đối tác công nghệ bằng cùng một ngôn ngữ — và tự phát triển tiếp được những hệ đã triển khai.

**Nội dung lên slide:**
- Câu mở, cỡ vừa: *Đường ống dữ liệu này dựng bằng phần mềm nguồn mở — đúng nhóm công nghệ các đối tác vẫn dùng khi triển khai chuyển đổi số cho Newtecons.*
- Ba gạch đầu dòng:
  - **Trao đổi ngang hàng** — ngồi cùng bàn với đối tác triển khai và nói cùng một ngôn ngữ chuyên môn: hỏi đúng câu, hiểu được phương án họ đưa ra, trao đổi được khi thấy cần
  - **Tham gia được vào nghiệm thu** — đọc được thiết kế kỹ thuật phần hạ tầng dữ liệu, đánh giá được phương án đề xuất
  - **Phát triển tiếp được** — tự chỉnh sửa và mở rộng hệ đã bàn giao, để đối tác tập trung vào những phần lớn hơn
- Khối số bên phải: **8** công nghệ nguồn mở · **0 đồng** bản quyền phần mềm
- Dòng chân: *MinIO · Iceberg · Spark · Airflow · PostgreSQL · Superset · Great Expectations · Docker*

**Số liệu / hình:** 8 công nghệ nguồn mở của **đường ống dữ liệu**. Màn hình tra cứu dùng thêm Next.js và FastAPI (cũng nguồn mở); riêng Supabase là dịch vụ đám mây, hiện dùng gói miễn phí.

**Lời thoại gợi ý:**
> Em xin nói một điều mà em nghĩ là giá trị lâu dài nhất của khoá học này với công ty.
> Toàn bộ đường ống dữ liệu mọi người vừa xem dựng bằng tám công nghệ nguồn mở, không có bản quyền phần mềm nào phải mua. Và quan trọng hơn: **đây đúng là nhóm công nghệ mà các đối tác vẫn dùng khi triển khai chuyển đổi số cho Newtecons**.
> Nghĩa là từ giờ, khi ngồi họp với đối tác công nghệ, chúng em nói được cùng một ngôn ngữ với họ. Hỏi đúng câu. Hiểu được phương án họ đưa ra. Và trao đổi được khi thấy có chỗ cần bàn thêm.
> Nghĩa là những hệ thống công ty đã triển khai, chúng em **đọc được thiết kế của nó, sửa được, và phát triển tiếp được** — để đối tác tập trung vào những phần lớn hơn, thay vì mỗi thay đổi nhỏ lại phải quay lại từ đầu.
> Em nghĩ đó mới là thứ khoá học này để lại cho công ty, chứ không phải một cái dashboard.

*(Slide **đắt nhất về giá trị công ty** — nó trả lời thẳng câu "vì sao đào tạo nội bộ đáng tiền" mà không cần nói câu đó ra. Viết và nói theo hướng **"làm chủ"**, tuyệt đối không theo hướng **"giảm phụ thuộc nhà thầu"**: cùng nội dung nhưng vế sau nghe là đề phòng, và rất khó nghe nếu trong phòng có mặt đối tác. Câu chốt cuối đọc chậm.*
*Nếu bị hỏi "hệ nào công ty đang chạy mà em đọc được thiết kế?" → trả lời giới hạn phạm vi: *"Em nói phần hạ tầng dữ liệu — đúng nhóm công nghệ nhóm em vừa dựng. Các mảng khác thì em chưa dám nhận."*)*

**Thời lượng:** 70 giây

---

# PHẦN 5 — KẾT (1 phút 35)

## Slide 16 — Giới hạn — và bước tiếp theo

**Thông điệp chính:** Nhóm biết rõ ranh giới của cái mình làm ra.

**Nội dung lên slide:** Hai khối.
- **Giới hạn:**
  - 🔶 Mới chạy trên **5 bộ hồ sơ mẫu**, chưa phải toàn bộ kho của công ty
  - Bộ môn **cơ điện chưa thiết kế mã** — gom vào một ô riêng, nhìn vào bảng là biết ngay
  - **Trino** — đề bài có gọi tên, hạ tầng lớp chưa cấp catalog nên nhóm mới dừng ở mức kết nối thử
- **Bước tiếp theo:** đề nghị cho bộ phận quản lý chi phí **dùng thử trên một dự án đang chào**

**Số liệu / hình:** 5 bộ mẫu. **Không đưa con số phần trăm nào cho phần cơ điện** — con số 2,6% ở tài liệu cũ là % **giá trị** chứ không phải % số dòng, và đo trên bản luật v1.0 trong khi hệ đang chạy v1.1.

**Lời thoại gợi ý:**
> Em xin nói phần giới hạn, vì em nghĩ nó quan trọng ngang phần kết quả.
> Thứ nhất: mới năm bộ hồ sơ mẫu, chưa phải toàn bộ kho của công ty.
> Thứ hai: bộ môn cơ điện nhóm em chưa thiết kế mã. Phần đó gom vào một ô riêng có tên rõ ràng, không trộn lẫn — nhìn vào bảng là biết ngay dòng nào chưa được mã hoá.
> Thứ ba: đề bài có gọi tên Trino, nhóm em chưa dựng được vì hạ tầng lớp chưa cấp catalog. Vai trò truy vấn hiện do Spark đảm nhiệm nên chức năng không thiếu.
> Còn bước tiếp theo, nhóm em xin đề nghị một việc nhỏ thôi: cho bộ phận quản lý chi phí dùng thử trên **một dự án đang chào**, để xem nó có thật sự đỡ việc không.

*(Giọng bình thản, **không xin lỗi**. Chủ động nói Trino trước khi bị hỏi — **một câu rồi thôi**, chi tiết để dành Q1. **Không nói "đếm công khai"** khi slide không có số. Đề xuất nhẹ và cụ thể: một dự án, một bộ phận. **Không xin ngân sách, không xin người.**)*

> **Nhịp đẹp nhất của cả bài nằm ở đây, nếu anh cầm được.** Giới hạn thứ nhất anh vừa nói là
> *"mới năm bộ hồ sơ mẫu"* — và lúc đó nó **đang đúng**. Vài phút sau, trong vấn đáp, anh mở
> lại màn hình và nó là sáu. Thành thật trước, vượt qua sau. **Đừng phá nhịp bằng cách hé lộ
> sớm ở slide này** — cứ nói giới hạn cho thật, phần thưởng để dành màn chốt.

**Thời lượng:** 65 giây

## Slide 17 — Kết

**Thông điệp chính:** Nhóm không phát minh hệ mã này — nhóm lấy cách Newtecons vốn đã nhìn công trình, và dạy cho máy hiểu.

**Nội dung lên slide:** Nền xanh thương hiệu. Đúng một câu, cỡ chữ lớn:

> **"Chúng em không phát minh ra hệ mã này.
> Chúng em lấy cách Newtecons vốn đã nhìn công trình,
> và dạy cho máy hiểu."**

Logo Newtecons × MindX phía dưới.

**Số liệu / hình:** Không có số.

**Lời thoại gợi ý:** Hai nhịp.
> **Nhịp 1 — khép vòng:** Câu hỏi mở đầu buổi hôm nay: một mét vuông nên chào bao nhiêu. Bây giờ là ba cú bấm, và truy được về đúng dòng trong hồ sơ gốc.
> *(im 2 giây, chuyển slide)*
> **Nhịp 2 — chốt:** *(đọc câu trên slide, chậm)*
> Em xin cảm ơn thầy cô đã dạy, cảm ơn công ty đã tạo điều kiện, và cảm ơn mọi người đã lắng nghe. Em sẵn sàng nhận câu hỏi ạ.

*(Nhịp 1 khép vòng tròn về slide 2 — không có nó thì bài mở bằng câu hỏi giá mà kết bằng câu về nguồn gốc bộ mã, vòng không khép. Câu chốt cần một khoảng lặng sau nó.)*

**Thời lượng:** 30 giây

---

# PHỤ LỤC A — KỊCH BẢN HAI DEMO

## DEMO 1 — HUB tra cứu (90 giây, slide 4)

### Bộ lọc nào THẬT SỰ có tác dụng — đọc kỹ trước khi tập

| Thao tác | Thực tế xảy ra |
|---|---|
| **Chip loại hình** ("Công nghiệp", "Nhà ở cao tầng"…) | ✅ **Lọc thật** — `building_type` được truyền xuống backend và dùng ở KPI ②③④ |
| **Bấm tile miền** (Bắc / Trung / Nam) | ⚠️ **Chỉ bung lưới card.** Backend **bỏ** tham số `region` cho KPI③ (`routes_kpi.py:26`) → bản đồ, vòng tròn cơ cấu, dải đơn giá **không đổi** |
| **Bấm chấm dự án trên bản đồ** | ✅ Bay + phóng vào dự án, hiện thẻ chi tiết |
| **Thẻ trắng ghi "MIỀN NAM" nổi trên bản đồ** | ❌ **Nhãn trang trí, bấm không có gì xảy ra** — `onClick` chặn ở `VnProjectMap.tsx:624` (`if (p.seriesName !== "Dự án") return`) |

> ⚠️ **Tuyệt đối không hứa "bấm vào miền là toàn bộ màn hình lọc lại"** — nó không xảy ra.
> Ba tile miền hiển thị chữ **"Bắc" / "Trung" / "Nam"**, không phải "MIỀN NAM".

### Ranh giới dữ liệu

| Vùng | Nguồn | Dùng được? |
|---|---|---|
| Bản đồ · 3 tile miền · lưới card · dải đơn giá · INSIGHTS · khối Mirror | FastAPI :8000 → **Supabase live** | ✅ |
| Khối "Dashboard Tra cứu đơn giá đấu thầu" (Superset nhúng) | Bản sao trong `superset-db`, **nạp tay** | ❌ mốc theo lần nạp gần nhất |

→ **Không cuộn tới, không chỉ vào, không đọc số ở khối Superset.**
Nếu buộc phải nhắc: *"phần dashboard chi tiết em để phía dưới, lát trao đổi riêng."*

### Trạng thái xuất phát (làm xong trước, không tính vào 90 giây)

- Trình duyệt **đã đăng nhập** (`admin` / `admin`), **đã cuộn đúng tới khối bản đồ**, hero đã tải xong
- Chip đầu tiên hiện 🔶 **"Tất cả (5)"** đang sáng — *thấy 6 là dự án thứ 6 đã lọt vào tầng publish sớm; phải xử lý trước khi lên nói, nếu không màn chốt cuối bài mất hết ý nghĩa*
- Ô tìm kiếm trống · chưa chọn miền · lưới card đang đóng · bản đồ ở mức toàn quốc

### Ba thao tác

**① Bấm chip "Công nghiệp" (0:00 → 0:30)** — *chip loại hình, hàng chip ngay dưới ô tìm kiếm*
- **Màn hình đổi:** chip đổi thành "Tất cả (3)"; bản đồ chỉ còn dự án công nghiệp; lưới card bung ra; vòng tròn cơ cấu và dải đơn giá tính lại
- **Nói:** *"Em chọn nhóm công nghiệp. Toàn bộ màn hình lọc lại cùng lúc — bản đồ, danh sách dự án, cơ cấu chi phí, phân bổ giá. Không có bước xuất Excel nào ở giữa."*

**② Bấm một dự án trên bản đồ (0:30 → 1:00)**
- Bấm chấm neon có nhãn **"NHÀ XƯỞNG BW YÊN PHONG"** *(khuyến nghị — nằm ngoài Bắc, đứng một mình, không bấm trượt)*
- **Màn hình đổi:** bản đồ bay và phóng vào dự án; thẻ chi tiết hiện ra — mã, tên, **đơn giá tr/m² cỡ lớn**, loại hình, miền, năm
- **Nói:** *"Bấm vào một dự án là ra suất đầu tư trên mét vuông của dự án đó. Con số này lấy thẳng từ hồ sơ gốc, không ai gõ tay vào đây."*
- ⚠️ Nếu chọn dự án TP.HCM: hai chấm **Mizuki** (`MIZUKI PARK - TÒA NHÀ CC5`) và **Global City** nằm sát nhau — rê chuột đọc tooltip xác nhận rồi mới bấm

**③ Về toàn cảnh, đọc phân bố theo miền (1:00 → 1:30)**
- Bấm **"⟲ Toàn quốc"** → bấm chip **"Tất cả"**
- **Chỉ tay** (không bấm) vào ba tile **Bắc / Trung / Nam** ở cột trái, đọc số dự án từng miền
- **Nói:** *"Về lại toàn cảnh. Ba ô này là số dự án theo từng miền — đây chính là thành phần thứ nhất mà đề bài yêu cầu. Từ đây có thể đi tiếp sang so mặt bằng giá giữa các loại hình."*

**Kết (1:30):** chỉ tay vào card viền xanh lá **"CẬP NHẬT DỮ LIỆU"** ở sidebar trái:
*"Và ngày giờ ở đây là lần hệ thống tự cập nhật gần nhất."* ← câu bắc cầu sang slide 6.

### Cứu hoả tại chỗ

- Bản đồ kẹt "Đang tải bản đồ…" → **F5 một lần**
- Card "CẬP NHẬT DỮ LIỆU" hiện **màu vàng** → **đừng chỉ vào**, bỏ câu kết, đi thẳng slide 6
- Bấm nhầm vùng Hoàng Sa / Trường Sa → không có gì xảy ra, bấm lại vào chấm dự án
- Lưới card hiện khung ảnh vỡ → mất Internet (ảnh tải từ `images.unsplash.com`), bỏ thao tác bung lưới card, chỉ nói trên bản đồ

---

## DEMO 2 — Một cú bấm (75 giây, slide 10)

### Sự thật kỹ thuật

- **Airflow:** `http://192.168.26.5:8080` — trên mạng lớp
- **DAG `tender01_local`, 10 bước nối tiếp:**
  `landing → bronze → silver → silver_project → ` **`ge_silver`** ` → gold → ` **`ge_gold`** ` → publish → ` **`ge_public`** ` → public_ready`
- **3 bước in đậm là cổng chặn.** Không đạt → dừng đỏ, không bước nào phía sau chạy
- **`public_ready` không tính toán gì** — nó giương cờ, và cờ đó **tự khởi động** DAG thứ hai `tender01_supabase`
- **Thời gian:** bản 8 task đo được 9 phút 56 giây (`Nhat_ky…:695`). **Bản 10 task chưa bấm giờ trọn vòng**

### Chiến lược: bấm THẬT trên sân khấu, để nạp dự án thứ 6

Khác với DEMO 1, lần bấm này **phải diễn ra trước mặt khán giả** — vì nó là bằng chứng
tổng quát hoá, không phải minh hoạ giao diện.

| Thời điểm | Việc |
|---|---|
| **T−10 phút** | Thả 2 file của dự án thứ 6 (BOQ + thông tin dự án) lên SharePoint. **Chưa bấm gì.** Kiểm HUB vẫn hiện "Tất cả (5)" |
| **Slide 10 (≈ phút 10)** | Alt+Tab sang Tab 2 → bấm ▶ **Trigger** trước mặt khán giả → **ghi giờ bấm** → nói 75 giây theo kịch bản → chuyển slide, **không đứng chờ** |
| **Nếu ô ĐỎ giữa chừng** | Chuyển sang Tab 3 (lần chạy xanh 10/10 trước buổi), nói *"đây là lần chạy lúc [giờ]"*, **không giải thích lỗi trước đám đông**. Bỏ màn chốt bên dưới |

### ⭐ MÀN CHỐT — trong vấn đáp

Luồng chạy lâu hơn phần còn lại của bài, nên kết quả rơi vào **giữa phần hỏi đáp**. Đó là chỗ tốt:
khán giả đã nghe xong, và bằng chứng tự đến.

- [ ] **Cách theo dõi mà không lộ:** để Tab 2 (Airflow) ở chế độ tự làm mới. Liếc mắt giữa các câu hỏi. **Không mở ra giữa lúc đang trả lời.**
- [ ] **Khi thấy `tender01_local` xanh 10/10 và `tender01_supabase` cũng nổi lên xanh** → xin phép cắt ngang:

> *"Xin phép các anh chị, em quay lại màn hình lúc nãy một chút."*
> *(Alt+Tab sang Tab 1 → **F5**)*
> *"Đây là màn hình các anh chị xem đầu buổi, lúc đó năm dự án. Bây giờ là **sáu**. Không ai gõ gì vào đây — nó tự nạp trong lúc mình đang nói chuyện."*
> *(chỉ vào tổng)* *"Và tổng mới bằng đúng tổng cũ cộng dự án mới, khớp từng đồng. Chi phí để hệ thống nhận một dự án nó chưa từng thấy: **một dòng khai báo**."*

- [ ] **Nếu tới cuối vấn đáp vẫn chưa xong:** nói bình thản *"chuỗi vẫn đang chạy, em xin gửi kết quả lại sau"* rồi thôi. **Không đứng chờ, không xin lỗi.** Bài không mất gì — mọi thứ trước đó vẫn đứng vững.

> ⚠️ **Đừng mở tab HUB trước khi DAG thứ hai xanh.** Trong lúc `tender01_supabase` ghi đè
> 2 bảng, HUB có thể hiện card vàng hoặc số dở dang. Chờ thấy DAG 2 xanh rồi mới F5.

### Nếu mất mạng lớp `192.168.26.x`

**Tin tốt: DEMO 1 hoàn toàn không phụ thuộc mạng lớp.** Mất mạng lớp thì **chỉ mất DEMO 2**.

| | Cách | Ghi chú |
|---|---|---|
| **A** | Mở **ảnh C** (Graph 10 ô xanh), giữ **nguyên lời thoại slide 10** — chỉ đổi câu mở thành *"Đây là lần chạy sáng nay"* | Mặc định. Thông điệp nằm ở **cấu trúc**, không ở nút bấm |
| **B** | Bấm mục **"Mirror Supabase"** ở menu trái *(không cuộn tay — cuộn tay sẽ đi ngang qua đúng khối Superset đang cấm mở)* → chỉ 2 bảng + ngày cập nhật: *"Hai bảng này do chuỗi tự động ghi ra, không ai gõ."* | Vẫn là màn hình thật, đang chạy |
| **C** | Bỏ hẳn slide 10, dồn thời gian cho DEMO 1 | Chỉ khi đang trễ giờ |

---

# PHỤ LỤC B — CHECKLIST TRƯỚC BUỔI

> Làm **tuần tự từ trên xuống**. Thứ tự này có chủ đích: chạy nóng đường ống **trước** khi
> kiểm dịch vụ, vì gate `publish_tuoi_24h` chỉ xanh sau khi luồng chạy xong.

## T−60 phút · Hạ tầng nền

- [ ] **1.** Vào mạng lớp: `Test-NetConnection 192.168.26.5 -Port 8080` → `TcpTestSucceeded : True`
      *(Sai → nhảy xuống phương án dự phòng DEMO 2 ở Phụ lục A)*
- [ ] **2.** Có Internet — HUB đọc số từ Supabase cloud, và **đăng nhập cũng cần Internet**
- [ ] **3.** Kiểm hệ đã chạy chưa: `docker ps` và `Get-NetTCPConnection -State Listen -LocalPort 3000,8000`
      **Đủ 3 container `Up` + 2 cổng đang nghe → BỎ QUA bước 4.**
- [ ] **4.** *(Chỉ khi bước 3 thiếu)* ⚠️ **`start-hub.ps1` việc đầu tiên là `Restart-Service vmcompute` — nó giật đổ WSL2 và làm Docker chết.** Đừng chạy khi hệ đang lên tốt.
      Nếu buộc chạy: mở PowerShell **Run as Administrator** → `powershell -ExecutionPolicy Bypass -File .\start-hub.ps1` → chờ tới 3 phút → đọc `start-hub.log`, khối cuối phải có `=== done ===` và **không** có `engine KHONG len sau 180s`

## T−50 phút · Chạy nóng đường ống *(lớp bảo hiểm DEMO 2 — và là thứ làm gate xanh)*

> ⚠️ **Lần chạy này phải ra ĐÚNG 5 DỰ ÁN.** Trước khi bấm, kiểm SharePoint **chưa có**
> 2 file của dự án thứ 6. Nếu đã lỡ thả lên thì gỡ xuống — `landing_graph.py` chạy chế độ
> đối gương, gỡ khỏi SharePoint là thư mục nguồn tự bớt theo.

- [ ] **5.** Mở `http://192.168.26.5:8080` → DAG `tender01_local` → bấm ▶ **Trigger** một lần thật. **Ghi giờ bấm.**
- [ ] **6.** **~15 phút sau:** `tender01_local` xanh **10/10**.
      *(Tới phút 13 còn ô đang chạy là bình thường — chỉ ô **ĐỎ** mới là hỏng.)*
- [ ] **7.** **~22 phút sau:** `tender01_supabase` **tự nổi lên** một lần chạy và xanh.
      *(Chỉ khi tới phút 22 vẫn chưa thấy DAG 2 mới coi là hỏng.)*
- [ ] **8.** Bấm vào **đúng run xanh 10/10** → **copy URL có `dag_run_id=…`** → để dành cho Tab 3.
      Kiểm: trigger thử rồi F5 trang đó — vẫn phải thấy 10 ô xanh của run cũ. *(Không ghim được thì dùng ảnh C.)*

## T−35 phút · Ba tầng dịch vụ

> ⚠️ Trong PowerShell, `curl` là bí danh của `Invoke-WebRequest` — nó trả về object chứ không in JSON,
> và **ném lỗi** khi HTTP ≠ 2xx. Dùng `irm` (`Invoke-RestMethod`) như dưới đây.

- [ ] **9.** `(irm http://localhost:8088/health)` → `OK`
- [ ] **10.** `irm http://localhost:8000/api/health | ConvertTo-Json -Depth 4` → phải có `"status": "ok"` và `"gate_summary": "7/7 PASS"`
      **Nếu `degraded`:** đọc mảng `gate` xem check nào `passed:false`.
      · `publish_tuoi_24h` → dữ liệu publish quá 24 giờ, **KHÔNG phải lỗi mạng** — phải xong bước 5–7 mới xanh.
      · `supabase` → lúc đó mới đi kiểm Internet.
- [ ] **11.** 🔶 `(irm "http://localhost:8000/api/kpi/1").rows` → 3 dòng và **tổng `so_du_an` = 5** *(không phải 0 — view này luôn trả 3 dòng kể cả khi không đọc được dữ liệu)*
- [ ] **12.** 🔶 `(irm "http://localhost:8000/api/kpi/3").rows` → **10 dòng** (5 dự án × 2 chiều) và `data_status = ok`
- [ ] **13.** *(Chỉ khi định mở khối Superset — kịch bản này thì **KHÔNG**)* Làm mới bản sao Superset cần đủ **3 lệnh**:
      ```powershell
      cd d:\lakehouse-tender\backend ; python scripts\mirror_to_superset_db.py
      docker cp scripts\mirror.sql superset-db:/tmp/mirror.sql
      docker exec superset-db psql -U superset -d lakehouse -f /tmp/mirror.sql
      ```
      *(`DEPLOYMENT.md` §3.3 ghi thiếu — lệnh đầu chỉ sinh file, chưa nạp. Nếu báo `database "lakehouse" does not exist` → `docker exec superset-db psql -U superset -d superset -c "CREATE DATABASE lakehouse;"` rồi nạp lại. Lệnh đầu cần Internet, mất Supabase là script tự dừng.)*

## T−15 phút · Bày màn hình

- [ ] **14. Tab 1 (chính):** `http://localhost:3000` → đăng nhập `admin` / `admin` → **tick "Ghi nhớ đăng nhập"** → chờ hero tải xong → cuộn tới khối bản đồ
- [ ] **15.** Trạng thái sạch: chip 🔶 **"Tất cả (5)"** đang sáng · ô tìm kiếm trống · chưa chọn miền · lưới card đang **đóng**. Thử bấm 1 chấm dự án rồi "⟲ Toàn quốc" → **trả về sạch**
- [ ] **16.** Card sidebar phải hiện đúng chuỗi **`● OK · gate 7/7 PASS`** (chữ xanh lá).
      Vàng là `● DEGRADED · gate 6/7 PASS` → quay lại bước 10
- [ ] **17. Tab 2:** trang DAG `tender01_local`, sẵn nút Trigger
- [ ] **18. Tab 3:** URL run xanh 10/10 đã ghim ở bước 8
- [ ] **19. Tab 4:** bộ slide
- [ ] **20.** Windows: tắt chế độ ngủ · tắt thông báo (Focus assist) · F11 toàn màn hình · zoom 100% · phóng to con trỏ chuột
- [ ] **21.** Hai ảnh dự phòng mở sẵn trong một thư mục: **ảnh C** (Graph 10 ô xanh) và **ảnh D** (khối bản đồ HUB đã lọc đẹp)

## T−10 phút · Nạp đạn cho màn tổng quát hoá

- [ ] **22.** Thả **2 file của dự án thứ 6** (BOQ + thông tin dự án) lên đúng thư mục SharePoint. **Chưa bấm gì trên Airflow.**
- [ ] **23.** F5 Tab 1 → chip vẫn phải hiện **"Tất cả (5)"**. *(Landing chỉ kéo file về khi DAG chạy — thả file lên chưa làm đổi số. Thấy 6 là có lần chạy nào đó đã kịp nuốt, phải xử lý trước khi lên nói.)*
- [ ] **24.** Kiểm `PROJECT_COORDS` / `PROJECT_IMG` trong `frontend/src/components/VnProjectMap.tsx` **đã có `Mapletree BG2`** — nếu chưa, dự án thứ 6 sẽ hiện sai toạ độ và ảnh vỡ đúng lúc chốt bài.

> Nút Trigger **không bấm ở đây** — bấm trước mặt khán giả ở slide 10 (xem Phụ lục A · DEMO 2).

## Nếu mất Internet giữa buổi

- Backend đã làm nóng ở bước 10–12 **vẫn trả số cũ**, card sidebar chuyển vàng → **đừng chỉ vào card đó**
- **Tuyệt đối không bấm Đăng xuất, không mở cửa sổ ẩn danh** — đăng nhập gọi Supabase, mất mạng là không vào lại được. Đã tick "Ghi nhớ đăng nhập" ở bước 14 (token sống 12 giờ)
- Ảnh trong lưới card tải từ Internet → bỏ thao tác bung lưới card, chỉ nói trên bản đồ
- **Đừng khởi động lại backend khi đang mất mạng** — làm vậy bản đồ sẽ trống

---

# PHỤ LỤC C — VẤN ĐÁP

> Không chiếu. Đọc trước buổi. Mỗi câu: trả lời **3–5 câu nói được thành lời**, kèm chỗ tra cứu.

### Q1. "Đề bài mục 4 có Trino, sao nhóm không dùng?"

Trino nhóm chưa dựng, chỉ mới thăm dò — em nói thẳng. `jobs/check_trino.py` là một script *probe*: gọi `SHOW CATALOGS` qua HTTPS tới Trino của lớp. Tài khoản trong `.env.example` để trống, `docker-compose.yml` không có service Trino, chưa có file catalog `.properties`. Vai trò "truy vấn lakehouse" hiện do **Spark SQL trên Iceberg** đảm nhiệm — 15 bảng đọc được bằng `spark.table`, còn dashboard đọc PostgreSQL đã publish. Nên chức năng không thiếu, nhưng đúng là thiếu một công cụ đề bài gọi tên.

*Chỗ tra:* `jobs/check_trino.py:2-5,29-30` · `docs/ARCHITECTURE.md:516` (needs-setup)

### Q2. "Sao không chạy trên cụm Spark của lớp mà chạy `local[*]`?"

Nhóm đã dựng đủ đường lên cụm rồi mới bỏ — không phải né từ đầu. Submit lên cụm treo vô hạn ở `Initial job has not accepted any resources`; đọc log executor thấy nó cố **gọi ngược** về driver ở host Airflow rồi `timed out` sau 120 giây — hạ tầng lớp không mở đường ngược đó, đổi cổng vẫn timeout. Theo em biết đây là ngõ cụt chung của lớp. Nên nhóm giữ thiết kế 2 chế độ: đổi đúng **một biến `SPARK_MASTER`** là chạy trên cụm ngay khi IT mở đường.

*Chỗ tra:* `Nhat_ky…:718-737` (B17) · `:739-749` (B18) · `jobs/spark_session.py:51-54`
*(⚠️ **Không nêu con số thất bại của nhóm bạn**, không nói "em đọc log của nhóm kia". Nhóm bạn tự nêu thì mới hưởng ứng.)*

### Q3. "Hệ mã 5 trục có phải nhóm tự chế không?"

Đúng là nhóm tự thiết kế — em không giấu. Nhưng nó không phải sáng tác tuỳ hứng: nó **kế thừa bộ mã cũ 161 mã của Newtecons** (dấu vết còn ghi trong chú thích từng mã), được **ban hành có phiên bản** với ngày duyệt ghi ngay ô A1 của Rulebook, và được **đo trên dữ liệu thật** 8.024 dòng có giá. Cấu trúc là 5 câu hỏi độc lập; 4 trục có từ vựng đóng, riêng trục 2 để mở vì mỗi dự án chia khối một kiểu. Kèm 64 ca kiểm thử mẫu chạy mỗi lần sửa luật.

*Chỗ tra:* Rulebook sheet `00_INFO` ô A1 · sheet `01_vocab` (76 dòng) · `jobs/rulebook_cn.py:324` (trục 2 không kiểm vocab) · `Codebook_CodeNew.html` §1

### Q4. "Làm sao chứng minh số liệu đúng?"

Ba lớp, mỗi lớp trả lời một câu khác nhau. **Lớp 1 — đối soát từng ô:** so bảng lakehouse với bộ đáp án độc lập; riêng Silver là 397.404 ô lệch 0 (38 cột × 10.458 dòng), Gold so từng ô cả 11 bảng, Public đọc ngược từ PostgreSQL. **Lớp 2 — Great Expectations:** 48 phép kiểm bằng luật, chạy trong DAG. **Lớp 3 — bất biến số học:** 10.458 / 8.024 / Σ 3.487 tỷ phải giữ nguyên qua mọi tầng. Cả ba thi hành bằng một cơ chế: FAIL là `exit 1` nên Airflow đỏ và **không publish**. Điểm quan trọng: lớp 1 chỉ dùng cho 5 dự án đã có đáp án nên nó nằm **ngoài** DAG sản xuất; DAG chỉ mang lớp 2 và 3 vì hai lớp đó đúng với mọi dự án mới.

*Chỗ tra:* `jobs/verify_silver.py:18,84-90` · `jobs/ge_runner.py:185` · `Nhat_ky…:255-262`

### Q5. "Thêm một dự án mới thì tốn bao nhiêu công?"

Đúng **một dòng** trong file danh mục, cộng việc thả 2 file Excel lên SharePoint. Vì sao vẫn cần một dòng tay? Vì tên file BOQ và tên file thông tin dự án **không liên quan gì nhau**, chỉ con người mới ghép được chúng là cùng một dự án. Nhóm đã thử thật: thêm một dự án thứ sáu, bấm một nút, 10/10 bước xanh, và tổng mới **khớp từng đồng** bằng tổng cũ cộng dự án mới — 4.054.575.826.267 đồng.

*Chỗ tra:* `jobs/projects.py:2-5` · `Nhat_ky…:825-827`

> **Đây là câu hỏi anh MUỐN bị hỏi.** Nếu ai hỏi câu này trong lúc chờ luồng chạy xong, trả lời
> ngắn rồi bắc cầu: *"Và thật ra em đang chứng minh nó ngay bây giờ — chuỗi em bấm lúc nãy
> đang nạp đúng một dự án thứ sáu. Xong em xin mở lại màn hình cho các anh chị xem."*
> Nếu không ai hỏi, tự mở màn chốt theo Phụ lục A.

### Q6. "Sửa luật gán mã có phải sửa phần mềm không?"

Thêm một mã mới hay một luật mới thì **chỉ thêm dòng vào bảng Excel**, không đụng code. Riêng đợt nâng từ v1.0 lên v1.1 là thêm hai **năng lực** mới cho engine nên engine phải nâng theo — nhưng giao diện giữ nguyên, file xử lý chính không sửa một dòng logic nào, và ba ổ lỗi hệ thống được sửa bằng **dữ liệu trong bảng** chứ không bằng thêm điều kiện trong code.

*Chỗ tra:* `jobs/rulebook_cn.py:5-7,89-145` · `Nhat_ky…:282-284,288`

### Q7. "Bộ môn cơ điện đi đâu?"

Cơ điện **chưa được thiết kế mã**, hiện gom vào một ô thoát có tên rõ ràng. Lý do: cả 5 gói thầu trong bộ dữ liệu đều là phần xây dựng, cơ điện chiếm tỷ trọng rất nhỏ nên chưa đủ dữ liệu để thiết kế bộ mã cho tử tế. Cần nói rõ: ô thoát đó **không có nghĩa "không biết"** — nó có nghĩa xác định là "ngoài bộ mã", nhìn vào bảng là biết ngay dòng nào chưa được mã hoá. Hệ đã chuẩn bị sẵn đường mở: khi tách cơ điện ra sẽ chuyển sang mã riêng mà **không phải sửa dữ liệu gốc**.

*Chỗ tra:* Rulebook `01_vocab` dòng `T1 | XX` · `Codebook_CodeNew.html` §8, §10
*(⚠️ **Không nêu con số phần trăm.** Con số 2,6% ở tài liệu cũ là % **giá trị** chứ không phải % số dòng, và đo trên bản luật v1.0 trong khi hệ chạy v1.1. Muốn có số phải đo lại trên v1.1 và nạp vào kho số liệu.)*

### Q8. "Sao làm thêm Supabase và Next.js khi đề bài chỉ nói PostgreSQL + Superset?"

PostgreSQL và Superset **vẫn còn nguyên** — Supabase chỉ là bản sao thêm của tầng publish, không thay thế gì cả. Nhóm cố tình không cho nó chạm vào phần được chấm: nó nhân bản từ tầng phục vụ chứ không tính lại từ Gold, nên dashboard không thể hiện số khác báo cáo; và nó nằm ở một DAG riêng, Supabase mất mạng thì chỉ mình nó đỏ. Lý do không đưa Supabase thành tầng public chính: đề gọi tên PostgreSQL đích danh, và đặt public lên cloud sẽ phá tiêu chí "đóng gói tái lập bằng Docker-Compose". Còn HUB Next.js là màn hình tra cứu cho đồng nghiệp dùng thật — nó **không tính lại số**, chỉ đọc và trình bày.

*Chỗ tra:* `Nhat_ky…:319-321` · `jobs/sync_supabase.py:44-62` · `docs/ARCHITECTURE.md:380-388`

### Q9. "Dữ liệu bẩn đến mức nào? Ví dụ cụ thể nhất?"

Ba ca ở slide 7, cộng thêm: `#REF!` nằm trong ô số, đơn vị viết "m m2", mã category gõ sai `M SHEET` vs `M-SHEET` (58 dòng), và mô tả song ngữ Anh–Việt nhét chung một ô. Điểm chung của tất cả: **không báo lỗi, chỉ làm sai số**.

*Chỗ tra:* `Nhat_ky…:395-411` (trang ẩn) · `:153` (ô bóng) · `jobs/boq_parser.py:44-49,71-72,76-87,184-190`

### Q10. "Great Expectations kiểm những gì?"

48 phép kiểm, 3 cổng đặt đúng 3 tầng: Silver 25, Gold 14, Public 9. Gom thành 5 nhóm: **(1) đầy đủ** — 12 cột bắt buộc không rỗng, khoá tự nhiên phải duy nhất; **(2) đúng từ vựng** — mã phải nằm trong từ vựng đọc thẳng từ Rulebook, vùng miền phải thuộc Bắc/Trung/Nam; **(3) quy ước rỗng** — số dòng có thành tiền phải bằng đúng số dòng có giá; **(4) toàn vẹn khoá** — mọi khoá trong bảng fact phải tra được trong bảng chiều; **(5) bất biến kinh doanh** — Σ chi phí theo nhóm phải bằng Σ fact, lệch quá 1 đồng là hỏng. Em nói thật một điểm: bất biến `Thành tiền = Khối lượng × Đơn giá` hiện **mới là thống kê trong parser, chưa nâng thành phép kiểm** — đây là việc còn nợ.

*Chỗ tra:* `jobs/ge_runner.py:80-166` · khoảng trống: `jobs/boq_parser.py:312-315` vs `jobs/silver_build.py:69`

### Q11. "Hệ thống chạy lại được không hay chỉ chạy một lần?"

Chạy lại bao nhiêu lần cũng ra đúng một kết quả — đây là nguyên tắc thiết kế số 1. Toàn bộ 15 bảng ghi đè hoàn toàn, nên không có chuyện chạy hai lần thì số nhân đôi. Cả bước tải file cũng đối gương: bỏ file khỏi SharePoint thì thư mục nguồn tự bớt. Nhóm đã nghiệm thu thật — chạy lại lần thứ hai, số ô không đổi. Giới hạn cần nói rõ: đây là **ghi đè toàn bộ**, chưa có xử lý gia tăng; với mười nghìn dòng thì ổn, dữ liệu lớn hơn nhiều thì phải thiết kế lại.

*Chỗ tra:* `docs/ARCHITECTURE.md:26` · `jobs/bronze_ingest.py:2,98` · `Nhat_ky…:155`

### Q12. "Nếu file BOQ mới có định dạng lạ thì sao?"

Chạy được với đa số biến thể, nhưng có ngưỡng gãy rõ ràng và em nói thẳng. Parser dò dòng tiêu đề trong **15 dòng đầu**, cần có cột mô tả cộng ít nhất một cột đo; không có cột đơn vị thì nó **bỏ qua cả trang đó**. Tên cột nhận theo một danh sách từ đồng nghĩa cố định, nên một file viết "Giá trị" thay vì "Thành tiền" sẽ trượt. Chỉ đọc được `.xlsx`. Rủi ro đáng lo nhất là **bỏ qua thầm lặng**: trang bị bỏ thì pipeline vẫn xanh, chỉ thiếu số — hiện nhóm chưa có phép kiểm tự động bắt ca này, cách chống tạm là người đọc log số dòng theo dự án. Đây là việc còn nợ.

*Chỗ tra:* `jobs/boq_parser.py:170-178,232,243-246,134-151` · `jobs/silver_build.py:144-153`

### Q13. "Bấm vào miền có lọc được không?" *(nếu ai đó soi màn hình)*

Hiện bấm vào miền mới bung danh sách dự án, chưa lọc lại bản đồ và biểu đồ — phần đó nhóm em còn đang làm dở. Bộ lọc chạy đầy đủ là bộ lọc theo **loại hình công trình**.

*Chỗ tra:* `backend/app/routes_kpi.py:26` — `region` chưa được truyền xuống KPI③
*(Trả lời thẳng, một câu, không vòng vo. Đây là câu dễ bị hỏi nhất nếu người xem nghịch màn hình.)*

### Q14. "Nhóm mất bao lâu để làm?"

*(Chuẩn bị số thật trước buổi — không có trong repo.)* Gợi ý khung: kì 3, khoảng 8 tuần, chạy song song với lý thuyết; phần tốn thời gian nhất không phải viết code mà là **hiểu dữ liệu** và **dựng bộ đối soát để tự kiểm chứng**.

### Q15. "Ai trong nhóm làm phần nào?"

*(Chuẩn bị trước buổi.)* Nêu tên từng thành viên và mảng phụ trách. Đây là buổi tổng kết — Ban lãnh đạo muốn biết ai đã học được gì.

---

*Hết tài liệu. Mọi con số đã kiểm về file gốc ngày 2026-08-04, sau đó rà đối kháng 4 góc nhìn và sửa 35 lỗi. Nội dung slide chỉ dùng con số trong "Kho số liệu" ở đầu tài liệu. Các chỗ đánh dấu 🔶 là con số ở trạng thái 5 dự án — chúng sẽ đổi khi dự án thứ 6 lên trong lúc demo, và đó là chủ ý.*
