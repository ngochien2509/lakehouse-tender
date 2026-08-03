# SPEC — Bài trình bày đồ án trước Ban lãnh đạo Newtecons

> Ngày: 2026-08-03 · Trạng thái: dàn ý chính ĐÃ CHỐT, chờ soạn nội dung chi tiết
> Nền tảng: repo `lakehouse-tender` tại commit `c467d2e`
> Bối cảnh: buổi tổng kết khoá Data Engineer (Newtecons × MindX) — đồ án được chọn trình bày

---

## 1. Bối cảnh & mục tiêu

Đồ án `lakehouse-tender` đã hoàn thành phần kỹ thuật: pipeline medallion Spark + Iceberg
chạy trên hạ tầng lớp qua Airflow, tự động từ SharePoint tới Supabase bằng một cú bấm,
kèm dashboard Superset và HUB Next.js có phân quyền từng chart.

Buổi tổng kết khoá có **Ban lãnh đạo Newtecons** tham dự. Bài trình bày này **khác hẳn**
bài bảo vệ học thuật đã thiết kế ở spec `2026-07-25-bao-cao-do-an-design.md`:

| | Bảo vệ học thuật (spec 25/07) | Trình bày Ban lãnh đạo (spec này) |
|---|---|---|
| Người nghe | Giảng viên chấm điểm | Lãnh đạo doanh nghiệp xây dựng |
| Họ quan tâm | Đúng đề bài, đúng kỹ thuật, đủ bằng chứng | Giải quyết được vấn đề gì của công ty |
| Trục chính | Dòng dữ liệu + 23 bẫy đã vấp | Bài toán → giải pháp → giá trị → con người |
| Bẫy kỹ thuật (B1–B23) | Lõi của bài | **Bỏ hoàn toàn** khỏi slide |
| Kết bài | Bài học kỹ thuật | Năng lực + đề xuất ứng dụng |

Hai spec **cùng tồn tại**, không thay thế nhau.

### 1.1 Ba mục tiêu, theo thứ tự ưu tiên (chủ đồ án chốt)

1. **Báo cáo kết quả học tập** — cho lãnh đạo thấy khoá học tạo ra được gì.
2. **Định vị năng lực cá nhân/đội** — người có cả nền chuyên môn xây dựng lẫn kỹ năng
   Data Engineer làm được việc mà người thuần một phía không làm được.
3. **Gợi mở triển khai thật** — có, nhưng **nhẹ**. Kết bằng đề nghị cho thử, không phải
   xin ngân sách.

---

## 2. Ràng buộc đã chốt

| # | Hạng mục | Quyết định |
|---|---|---|
| R1 | Thời lượng | **25–30 phút** (thiết kế 27:30 nội dung + ~2:30 đệm) |
| R2 | Hình thức demo | **Demo trực tiếp toàn bộ** — bấm Airflow thật + mở HUB thật |
| R3 | Nơi trình bày | Đã chạy thử, **vào được mạng công ty**, bấm được hạ tầng lớp |
| R4 | HUB cập nhật | Chủ đồ án xác nhận **HUB tự cập nhật** — không cần thao tác tay giữa buổi |
| R5 | Độ sâu kỹ thuật | Không đi sâu. Kiến trúc chỉ xuất hiện dưới dạng **một sơ đồ đơn giản** |
| R6 | Nền chuyên môn người trình bày | **BIM / Mô hình hoá** — đây là trục của luận điểm "người lai" |
| R7 | Trạng thái CCM | Đã trao đổi miệng, **phản hồi tích cực**. Được nói "CCM đã xem và thấy dùng được"; **không** được nói "CCM đang dùng" |
| R8 | Phần BIM | Do đồng đội thực hiện, **chưa commit**. Slide 12 để trống có nhãn, chờ bàn giao |
| R9 | Con số "TRƯỚC" | Chủ đồ án **có số thực tế đo được** về thời gian làm thủ công — điền khi soạn chi tiết |

---

## 3. Luận điểm trung tâm

> **Hệ mã CodeNew không phải phát minh của một data engineer. Đó là cách một người làm
> BIM vốn đã nhìn công trình, được viết lại thành luật máy chạy được.**

Bằng chứng đặt ngay trên slide 5 — 5 trục của hệ mã trùng khít cách một mô hình BIM
tổ chức thông tin:

| Trục | Mã trong đồ án | Tương ứng trong tư duy BIM |
|---|---|---|
| T1 | ST · AR · FF · IF · LA | Discipline (bộ môn) |
| T2 | Block / zone | Zoning mô hình |
| T3 | BAS ngầm · POD đế · SUP thân · ROF mái · FAC vỏ | Phân vùng cao độ công trình |
| T4 | PIL · FND · COL · SLB · MAS | Category / Family (cấu kiện) |
| T5 | CONC · REBR · FORM · STEL | Material |

*(Nguồn vocab: `docs/ARCHITECTURE.md` §7.3 — đối soát từ `answers/dim_t1.csv`…`dim_t5.csv`)*

Luận điểm này gánh **ba việc cùng lúc**, nên nó phải xuất hiện sớm và được nhắc lại:
- Giải thích vì sao hệ mã **nối được** BOQ ↔ mô hình BIM ↔ CCM (cả ba cùng phân loại
  công trình theo một trục).
- Giải thích vì sao **người thuần DE không nghĩ ra được** hệ mã này.
- Là nền cho slide 16 ("vì sao cần người có cả hai") — để đến cuối bài nó là kết luận
  hiển nhiên, không phải lời tự khen.

**Câu chốt của bài (slide 18):**
> *"Tôi không phát minh hệ mã này. Tôi lấy cách chúng ta vốn đã nhìn công trình,
> và dạy cho máy hiểu."*

---

## 4. Cấu trúc đã chọn — Hướng A

Ba hướng đã cân nhắc:

| Hướng | Mô tả | Kết luận |
|---|---|---|
| **A · Bài toán → giải pháp → giá trị → con người** | Cấu trúc cổ điển tuyến tính | ✅ **CHỦ ĐỒ ÁN CHỌN** |
| B · Theo chân một dòng dữ liệu | Bám 1 dòng BOQ thật đi xuyên hệ thống, mỗi chặng cài 1 điểm "cần người hiểu công trình" | Được khuyến nghị nhưng không chọn |
| C · Ba câu hỏi lãnh đạo hay hỏi | Demo-first, xoay quanh 3 câu hỏi nghiệp vụ | Loại — dễ thành buổi khoe dashboard, làm mờ phần gán mã |

**Điểm yếu đã biết của Hướng A và cách bù:** luận điểm "người lai" nằm ở cuối bài
(slide 15–16) nên dễ nghe như tự khen. **Cách bù:** gài sợi chỉ đó từ slide 5 (hệ mã =
tư duy BIM) và nhắc lại ở slide 6 (luật do người hiểu nghiệp vụ viết) và slide 11
(CCM hiểu được vì cùng trục phân loại). Đến slide 16 chỉ còn việc **kết luận**, không
phải chứng minh từ đầu.

---

## 5. Dàn ý 18 slide (ĐÃ CHỐT)

### Phần 1 — BÀI TOÁN (4 phút)

| # | Slide | Thông điệp duy nhất | Phút |
|---|---|---|---|
| 1 | Bìa | HUB Tra cứu Đơn giá Đấu thầu — Newtecons × MindX | 0:30 |
| 2 | Một câu hỏi chúng ta chưa trả lời nhanh được | *"Dự án cao tầng sắp tới ở miền Nam nên chào bao nhiêu triệu/m²?"* — hôm nay phải đi hỏi người, chờ tìm file, rồi tin vào trí nhớ | 1:00 |
| 3 | Vì sao khó — không phải vì ai lười | 5 file 5 layout, song ngữ, header sai chính tả, sheet ẩn chứa dự án khác, ô gộp. Máy không đọc được, người thì mỗi người gán một kiểu | 1:30 |
| 4 | Cái giá của việc làm tay | Con số THẬT đo được *(chủ đồ án điền)*. Và kết quả không so sánh được giữa các dự án | 1:00 |

### Phần 2 — GIẢI PHÁP (9 phút 30)

| # | Slide | Thông điệp duy nhất | Phút |
|---|---|---|---|
| 5 | Ý tưởng gốc: dạy máy nhìn công trình như người BIM nhìn | Hệ mã 5 trục ≡ Discipline · Zone · Cao độ · Cấu kiện · Vật liệu. Không phát minh gì mới | 2:00 |
| 6 | Gán mã tự động — luật nằm trong bảng, không nằm trong code | 76 mã · 254 luật trong 1 file Excel. Nghiệp vụ đổi thì sửa bảng, không phải đi tìm người viết code | 2:00 |
| 7 | Luồng tự động: một cú bấm từ SharePoint tới màn hình | 🎬 **DEMO 1 — bấm Airflow, để chạy nền** | 2:00 |
| 8 | Vì sao tin được con số này | 3 lớp kiểm chứng độc lập + cổng chặn: sai thì hệ thống tự dừng, không cho ra số | 2:00 |
| 9 | Không phải làm riêng cho 5 file này | Thêm dự án thứ 6 tốn đúng 1 dòng khai báo, tổng chi phí khớp từng đồng | 1:30 |

### Phần 3 — GIÁ TRỊ (9 phút)

| # | Slide | Thông điệp duy nhất | Phút |
|---|---|---|---|
| 10 | Sản phẩm: HUB tra cứu | 🎬 **DEMO 2 — HUB, bản đồ 3 miền, dashboard** | 3:00 |
| 11 | Dùng cho CCM: mã gán ra là ngôn ngữ chung của chi phí | Cùng một mã → so được đơn giá giữa các dự án, kiểm được cơ cấu bất thường. CCM đã xem và thấy dùng được | 2:00 |
| 12 | Nối với dữ liệu BIM ⏸️ | **[CHỜ NỘI DUNG — đồng đội chưa bàn giao]** | 2:00 |
| 13 | Giá trị dài hạn: biến file cũ thành tài sản dùng lại được | Dữ liệu đã chào thầu không còn nằm trong ổ cứng cá nhân. Có phân quyền theo người | 1:00 |
| 14 | Quay lại: luồng vừa nãy đã chạy xong | Số liệu vừa cập nhật ngay trong lúc tôi nói — đó là ý nghĩa của "tự động". **Chốt hạ phần Giá trị bằng bằng chứng sống** | 1:00 |

### Phần 4 — CON NGƯỜI & KẾT (5 phút)

| # | Slide | Thông điệp duy nhất | Phút |
|---|---|---|---|
| 15 | Khoá học đã cho tôi cái gì | Trước: hiểu công trình, không biến thành dữ liệu được. Sau: dựng được đường đi của dữ liệu | 1:30 |
| 16 | Vì sao việc này cần người có cả hai | Bảng 3 cột: DE thuần dừng ở đâu · Chuyên môn thuần dừng ở đâu · Người có cả hai đi tới đâu | 1:30 |
| 17 | Giới hạn — và bước tiếp theo | Nói thẳng cái chưa làm được. Đề xuất nhẹ: cho CCM dùng thử chính thức | 1:30 |
| 18 | Kết | Câu chốt §3 | 0:30 |

---

## 6. Phân tích thời lượng

**Tổng: 27 phút 30 giây nội dung** — 18 slide, trong đó **6 phút là demo trực tiếp**
(slide 7 · 10 · 14). Trong khung 30 phút còn ~2 phút 30 đệm cho trôi và câu hỏi chen ngang.

Cộng theo phần: 4:00 + 9:30 + 9:00 + 5:00 = **27:30**.

### 6.1 Vì sao chia như vậy

- **Phần Giải pháp chiếm nhiều nhất (9:30/27:30 phút)** — có chủ đích. Đây vừa là phần lãnh
  đạo quan tâm nhất (tự động gán mã + luồng tự động), vừa là nơi chứng minh khối lượng
  công việc, phục vụ đúng mục tiêu ưu tiên #1.
- **Phần Bài toán chỉ 4 phút** — lãnh đạo đã biết vấn đề, không cần thuyết phục dài.
  Nhiệm vụ của phần này chỉ là **đặt tên** cho vấn đề họ vốn đã cảm thấy.
- **Phần Con người 5 phút** — đủ để làm rõ mục tiêu #2 mà không sa vào tự thuật.

### 6.2 Nhịp demo — pipeline chạy nền

Mốc thời gian tích luỹ (tính từ lúc bắt đầu nói):

| Mốc | Phút thứ |
|---|---|
| Slide 7 — **bấm Airflow** | 8:00 → 10:00 (bấm ngay đầu slide, ≈ **phút 8:30**) |
| Slide 10 — demo HUB (dữ liệu của lần chạy trước) | 13:30 → 16:30 |
| Slide 14 — **quay lại xem luồng đã xong** | 21:30 → 22:30 |

⟹ Pipeline có **≈ 13 phút** để chạy. Cách này biến thời gian chờ thành hiệu ứng
*"số vừa cập nhật trong lúc tôi đang nói"*, thay vì đứng chờ chết màn hình.

> **Lưu ý thiết kế:** slide "quay lại" được đặt ở **vị trí 14** (cuối phần Giá trị) chứ
> không phải ngay sau demo HUB. Nếu đặt ở vị trí 11 (phút 16:30) thì mới trôi được 8 phút
> kể từ lúc bấm — **không đủ** cho luồng 10 task. Đặt cuối phần Giá trị vừa đủ thời gian,
> vừa cho phép chốt hạ phần này bằng bằng chứng sống.

> ⚠️ **Cần đo lại trước buổi.** Con số **9 phút 56 giây** trong `Nhat_ky_dung_that_lakehouse.md:695`
> là thời gian của bản DAG **8 task**. Bản đang chạy có **10 task** (thêm `landing` tải
> file từ SharePoint qua Graph API + `public_ready`) — thời gian thật chưa được ghi lại.
> Chủ đồ án phải **bấm thử một lần và bấm giờ** để căn đúng nhịp slide 7 → slide 14.
> Nếu thực tế > 13 phút, dời điểm bấm lên đầu slide 6 (được thêm 2 phút).

### 6.3 Ba chỗ dễ vỡ thời gian

| Chỗ | Rủi ro | Cách chặn |
|---|---|---|
| Slide 5–6 (hệ mã) | Chủ đồ án am hiểu sâu → rất dễ nói quá 4 phút | Đặt mốc cứng, tập trước có bấm giờ |
| Demo 2 (slide 10) | Dễ thành 6–7 phút nếu bắt đầu bấm thử nghiệm ngẫu hứng | **Kịch bản bấm cố định đúng 3 thao tác**, viết ra giấy |
| Bị hỏi giữa chừng | Trôi toàn bộ phần sau | Cắt slide 13 rồi slide 9 — mất hai slide này không vỡ mạch. **Tuyệt đối không cắt slide 14** (đó là điểm chốt của demo 1) |

### 6.4 Phương án co giãn

**Bản 20 phút — 14 slide.** Bỏ slide 9 và 13 · gộp 3+4 · gộp 17+18 · rút thời lượng:

| Slide | Phút | | Slide | Phút |
|---|---|---|---|---|
| 1 Bìa | 0:30 | | 8 Vì sao tin được | 1:30 |
| 2 Câu hỏi chưa trả lời được | 1:00 | | 10 HUB 🎬 | 2:00 |
| 3+4 Vì sao khó + cái giá | 2:00 | | 11 CCM | 1:30 |
| 5 Hệ mã = tư duy BIM | 1:30 | | 12 BIM ⏸️ | 1:30 |
| 6 Gán mã tự động | 1:30 | | 14 Quay lại 🎬 | 1:00 |
| 7 Luồng tự động 🎬 | 2:00 | | 15 Khoá học cho tôi gì | 1:00 |
| | | | 16 Cần người có cả hai | 1:30 |
| | | | 17+18 Giới hạn + kết | 1:30 |

**Tổng = 20:00.** Nhịp demo: bấm ở slide 7 (≈ phút 7), quay lại ở slide 14 (≈ phút 15)
→ chỉ **8 phút**. ⚠️ **Nếu DAG chạy quá 8 phút thì bản 20 phút phải bỏ demo 1**, thay bằng
ảnh chụp màn hình Airflow đã chạy xong.

**Bản chuẩn 27:30 (khung 30 phút)** — 18 slide như §5.

**Bản 35 phút.** Giữ nguyên 18 slide và thêm: 1 slide sơ đồ kiến trúc đơn giản sau slide 7
(+1:30) · tách slide 11 (CCM) thành 2 slide (+2:00) · tách slide 12 (BIM) thành 2 slide
(+2:00) · giãn demo 2 lên 5 phút (+2:00) → **35:00**.

---

## 7. Kho số liệu được phép dùng

**Nguyên tắc: mọi con số lên slide phải nằm trong bảng này hoặc do chủ đồ án cung cấp.
Không có số "nghe nói".**

| Số liệu | Giá trị | Nguồn |
|---|---|---|
| Số dự án (hiện trạng) | 5 | `data/raw/boq` + `data/raw/project_info` |
| Tổng chi phí 5 dự án | 3.487.539.341.531 VND | `jobs/silver_build.py:149` |
| Số dòng silver | 10.458 (8.024 có giá · 2.434 không giá) | `jobs/silver_build.py:149` |
| Ô Excel thô tầng Bronze | 186.582 ô / 70 sheet | spec `2026-07-25` §4 slide 5 |
| Tổng chi phí khi thêm dự án thứ 6 | 4.054.575.826.267 VND (= Σ5 + Mapletree BG2, khớp từng đồng) | `Nhat_ky…:826` |
| Số bảng dữ liệu đã dựng | 15 bảng Iceberg (2 bronze · 2 silver · 11 gold) | `Nhat_ky…:696` |
| Phép kiểm chất lượng | 48/48 PASS (silver 25 · gold 14 · public 9) | `expectations/results/ge_*.json` |
| Đối chiếu ô-với-ô | 397.404 ô · lệch 0 | commit `da0236b` |
| Số mã phân loại | 76 mã / 5 trục (8 · 2 · 10 · 23 · 33) | spec `2026-07-25` §6 |
| Số luật trong Rulebook | 254 luật (103 keyword · 8 regex block) | spec `2026-07-25` §6 |
| Số task trong luồng tự động | 10 task | `dags/tender01_local.py:78` |
| Loại hình công trình thật | "Nhà ở cao tầng" · "Công nghiệp" | `docs/TECHNICAL.md` §2.1 |
| Phân bố vùng | Bắc 2 · Trung 0 · Nam 3 | `backend/tests/fixtures/p_agg_project.json` |
| Dải đơn giá | 4,29 – 7,19 triệu/m² | `docs/TECHNICAL.md` §2.1 |
| Chart custom tự viết | 5 viz plugin | `plugin-chart-newtecons-barbreaks/src/index.ts:5-8` |
| Chart trên dashboard | 6 chart, phân quyền từng chart | `backend/app/routes_superset.py:23` |

### 7.1 Giới hạn phải nói thẳng ở slide 17

Nói ra làm **tăng** tín nhiệm trước lãnh đạo và chặn trước câu hỏi khó:

- Mới chạy trên **5 bộ BOQ mẫu**, chưa phải toàn bộ kho của công ty.
- **Bộ môn MEP chưa thiết kế mã** (T1 = XX, chiếm 2,6%).
- **2.562 dòng** có trục T3 do suy đoán về vùng `SUP` — đã đếm và công khai.
- 3/5 dự án chỉ có tín hiệu từ mô tả, không có mã cost-code hỗ trợ.
- Trino (SQL engine) mới ở mức thăm dò, chưa dựng.

### 7.2 Điều KHÔNG được nói

| Không nói | Vì |
|---|---|
| "CCM đang dùng hệ thống này" | R7 — mới trao đổi miệng |
| "Đã tích hợp BIM" | R8 — chưa bàn giao, chưa kiểm chứng |
| "Xử lý được mọi BOQ của công ty" | Mới 5 bộ mẫu |
| Bất kỳ con số nào ngoài §7 | Nguyên tắc truy nguồn |

---

## 8. Chỗ trống cần chủ đồ án điền

| # | Chỗ | Cần gì |
|---|---|---|
| T1 | Slide 4 | Con số thực tế đo được: làm thủ công mất bao lâu / bao nhiêu người cho 5 bộ BOQ |
| T2 | Slide 3 | 2–3 ảnh chụp màn hình BOQ thật thể hiện sự lộn xộn (song ngữ, header sai, sheet ẩn) |
| T3 | Slide 12 | Toàn bộ nội dung phần BIM — chờ đồng đội bàn giao |
| T4 | §6.2 | Thời gian chạy thật của DAG 10 task (bấm giờ) |
| T5 | Slide 10 | Chốt kịch bản demo 3 thao tác cố định |

---

## 9. Định dạng nội dung chi tiết (đợt sau)

Sản phẩm bàn giao: **`docs/bao-cao/trinh-bay-ban-lanh-dao.md`** — mỗi slide gồm 1 dòng
tiêu đề + đúng 5 mục:

```
## Slide N — <Tiêu đề>
**Thông điệp chính:** <đúng 1 câu — điều duy nhất người nghe phải nhớ>
**Nội dung lên slide:** <bullet ngắn, tối đa 5 dòng — chữ trên slide, không phải lời nói>
**Số liệu / hình:** <con số cụ thể + nguồn theo §7, hoặc mô tả hình cần chuẩn bị>
**Lời thoại gợi ý:** <3–6 câu, ngôn ngữ nói, không thuật ngữ kỹ thuật>
**Thời lượng:** <giây>
```

### 9.1 Nguyên tắc viết lời thoại

- **Ngôn ngữ của người nghe, không phải của người làm.** Không dùng: medallion, Iceberg,
  DAG, Spark, applyInPandas, RLS, guest token. Thay bằng: "kho dữ liệu nhiều tầng",
  "luồng tự động", "phân quyền theo người".
- **Mỗi slide đúng một thông điệp.** Nếu viết được 2 câu chốt thì tách slide.
- **Con số đi kèm ý nghĩa.** Không nói "397.404 ô lệch 0" trần trụi mà nói "chúng tôi đối
  chiếu từng ô một, gần bốn trăm nghìn ô, không lệch một ô nào".
- **Sợi chỉ người lai** phải xuất hiện ở slide 5, 6, 11 — mỗi lần một câu, không giảng giải.
  Đây là cách bù điểm yếu của Hướng A (xem §4): đến slide 16 chỉ còn việc kết luận.

---

## 10. Ngoài phạm vi đợt này

- File trình chiếu thật (.pptx / Google Slides) — bàn giao là **nội dung** dạng Markdown.
- Kịch bản demo chi tiết từng cú bấm (sẽ làm sau khi chốt nội dung chi tiết).
- 23 bẫy kỹ thuật B1–B23 — thuộc bài bảo vệ học thuật, **không** đưa vào bài này.
- Sửa bất kỳ dòng code nào trong `jobs/` `dags/` `backend/` `frontend/` — đợt này thuần
  tài liệu.
- Bốn tài liệu của spec `2026-07-25` (`KIEN-TRUC-HE-THONG.md`, `slides.md`,
  `phu-luc-van-dap.md`, `bao-cao.md`) — chưa viết, thuộc đợt khác.

---

## 11. Tiêu chí hoàn thành

1. Tài liệu `docs/bao-cao/trinh-bay-ban-lanh-dao.md` tồn tại, tiếng Việt, đủ 18 slide,
   mỗi slide đủ 5 mục theo §9.
2. Mọi con số trên slide truy được về §7 hoặc là số chủ đồ án cung cấp — không có số
   không nguồn.
3. Không vi phạm §7.2 (điều không được nói).
4. Tổng thời lượng cộng lại = **27:30** (khớp §6), sai số ≤ 30 giây.
5. Slide 12 (BIM) và các ô trống §8 được đánh dấu rõ ràng, không bịa nội dung thay thế.
6. Lời thoại không chứa thuật ngữ kỹ thuật trong danh sách cấm ở §9.1.
7. Có mục "phương án co giãn 20 / 28 / 35 phút" ở đầu tài liệu để dùng tại chỗ.
