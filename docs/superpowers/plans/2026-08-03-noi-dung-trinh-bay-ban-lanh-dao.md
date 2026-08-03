# Nội dung chi tiết bài trình bày Ban lãnh đạo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Soạn `docs/bao-cao/trinh-bay-ban-lanh-dao.md` — nội dung chi tiết 18 slide cho bài trình bày đồ án trước Ban lãnh đạo Newtecons, mỗi slide đủ 5 mục, tổng đúng 1650 giây (27:30).

**Architecture:** Một file Markdown duy nhất. Viết theo 4 đợt tương ứng 4 phần của bài (Bài toán → Giải pháp → Giá trị → Con người & Kết), mỗi đợt commit một lần. Sau mỗi đợt chạy 3 lệnh soát tự động (đếm slide · cộng thời lượng · quét thuật ngữ cấm). Đợt cuối soát toàn tài liệu đối chiếu kho số liệu.

**Tech Stack:** Markdown. Công cụ soát: `grep` + `awk` (Git Bash). Không có code chạy được, không có test runner.

**Nguồn sự thật:** [`docs/superpowers/specs/2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md`](../specs/2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md) — spec đã duyệt. Khi plan và spec mâu thuẫn, **spec thắng**.

---

## Đây là việc viết, không phải viết code

Plan chuẩn yêu cầu "show the code" ở mỗi bước. Ở đây thay bằng:

| Trong plan code | Tương đương ở đây |
|---|---|
| Code đầy đủ | **Thông điệp chính viết nguyên văn** + **số liệu chính xác kèm nguồn** + **beat của lời thoại** |
| Test trước | Ràng buộc soát được (thời lượng giây · từ cấm · số ngoài kho) nêu trước khi viết |
| `pytest` | 3 lệnh `grep`/`awk` ở Task 6, chạy lại sau mỗi đợt |

**Người viết KHÔNG được tự quyết:** thông điệp chính, con số, thời lượng. Ba thứ đó đã chốt trong plan này.
**Người viết ĐƯỢC quyết:** cách diễn đạt lời thoại, cách chia bullet trên slide.

---

## File Structure

| File | Trách nhiệm |
|---|---|
| `docs/bao-cao/trinh-bay-ban-lanh-dao.md` | **Tạo mới.** Toàn bộ nội dung 18 slide + phần đầu (phương án co giãn, ô trống chờ điền, ghi chú demo) |

Một file duy nhất là đúng: đây là tài liệu người ta đọc tuần tự từ đầu tới cuối trước khi lên trình bày, tách file sẽ làm mất mạch. Ước ~450 dòng.

Thư mục `docs/bao-cao/` chưa tồn tại — Task 1 tạo.

---

## Ràng buộc bất biến (áp cho MỌI task)

### RB1 — Định dạng mỗi slide, đúng 5 mục, đúng thứ tự

```
## Slide N — <Tiêu đề>

**Thông điệp chính:** <đúng 1 câu>
**Nội dung lên slide:** <bullet, tối đa 5 dòng — CHỮ IN TRÊN SLIDE, không phải lời nói>
**Số liệu / hình:** <con số + nguồn, hoặc mô tả hình cần chuẩn bị>
**Lời thoại gợi ý:** <3–6 câu, ngôn ngữ nói>
**Thời lượng:** <N> giây
```

Dòng thời lượng phải đúng khuôn `**Thời lượng:** <số> giây` — lệnh soát ở Task 6 phụ thuộc vào khuôn này.

### RB2 — Từ CẤM trong mục "Lời thoại gợi ý"

Cấm tuyệt đối trong lời thoại (được phép xuất hiện trong mục "Số liệu / hình" và ghi chú vận hành):

`medallion` · `Iceberg` · `DAG` · `Spark` · `applyInPandas` · `RLS` · `guest token` · `bronze` · `silver` · `gold` · `Airflow` · `Superset` · `FastAPI` · `Next.js` · `Supabase` · `PostgreSQL` · `Trino` · `JDBC` · `parquet` · `regex` · `API` · `catalog` · `pipeline`

Thay bằng:

| Cấm | Nói là |
|---|---|
| pipeline / DAG / Airflow | "luồng tự động", "chuỗi xử lý" |
| bronze / silver / gold / medallion | "các bước làm sạch dần" |
| Iceberg / parquet / catalog | "kho dữ liệu" |
| Superset / dashboard | "màn hình phân tích" |
| Supabase / PostgreSQL | "kho dữ liệu dùng chung" |
| RLS / guest token | "phân quyền theo người dùng" |
| regex | "mẫu nhận dạng" |
| API | (bỏ hẳn, không cần nhắc) |

### RB3 — Chỉ dùng số trong kho §7 của spec

Sao chép sẵn để không phải mở spec:

| Số liệu | Giá trị |
|---|---|
| Số dự án | 5 |
| Tổng chi phí 5 dự án | 3.487.539.341.531 VND |
| Số dòng công tác | 10.458 (8.024 có giá · 2.434 không giá) |
| Ô Excel thô | 186.582 ô / 70 sheet |
| Tổng chi phí khi thêm dự án thứ 6 | 4.054.575.826.267 VND |
| Số bảng dữ liệu | 15 |
| Phép kiểm chất lượng | 48/48 PASS |
| Đối chiếu ô-với-ô | 397.404 ô · lệch 0 |
| Số mã phân loại | 76 mã / 5 trục (8 · 2 · 10 · 23 · 33) |
| Số luật | 254 (103 từ khoá · 8 mẫu nhận dạng khối) |
| Số bước trong luồng tự động | 10 |
| Loại hình | "Nhà ở cao tầng" · "Công nghiệp" |
| Phân bố vùng | Bắc 2 · Trung 0 · Nam 3 |
| Dải đơn giá | 4,29 – 7,19 triệu/m² |
| Chart tự viết | 5 |
| Chart trên màn hình phân tích | 6, phân quyền từng chart |
| MEP chưa có mã | T1 = XX, chiếm 2,6% |
| Dòng suy đoán vùng | 2.562 |

**Số nào không có trong bảng này thì không được lên slide** — trừ 5 ô trống ở RB5.

### RB4 — Điều KHÔNG được nói

| Cấm nói | Vì |
|---|---|
| "CCM đang dùng hệ thống này" | Mới trao đổi miệng, phản hồi tích cực. Chỉ được nói **"CCM đã xem và thấy dùng được"** |
| "Đã tích hợp BIM" | Đồng đội chưa bàn giao |
| "Xử lý được mọi BOQ của công ty" | Mới 5 bộ mẫu |
| Bất kỳ con số nào ngoài RB3 | Nguyên tắc truy nguồn |

### RB5 — Năm ô trống, để nguyên nhãn, KHÔNG bịa

Viết đúng chuỗi `⬜ CHỜ ĐIỀN —` để soát được:

| Mã | Ở đâu | Chờ gì | Ai điền |
|---|---|---|---|
| T1 | Slide 4 | Số đo thật: làm thủ công mất bao lâu / bao nhiêu người cho 5 bộ BOQ | Người trình bày |
| T2 | Slide 3 | 2–3 ảnh chụp BOQ thật | Người trình bày |
| T3 | Slide 12 | Toàn bộ nội dung phần BIM | Đồng đội (bàn giao BIM) |
| T4 | Phần đầu tài liệu | Thời gian chạy thật của luồng 10 bước (bấm giờ) | Người trình bày |
| T5 | Slide 10 | Chốt kịch bản demo 3 thao tác | Người trình bày |

### RB6 — Sợi chỉ "người lai" xuất hiện ở slide 5, 6, 11

Mỗi lần **đúng một câu** trong lời thoại, không giảng giải. Mục đích: đến slide 16 chỉ còn việc kết luận. Ví dụ nhịp:
- Slide 5: *"Tôi nhìn ra được năm trục này vì tôi làm mô hình — đây là cách chúng ta vốn đã phân loại công trình."*
- Slide 6: *"Người viết được luật này phải là người biết cọc khoan nhồi khác cọc ép ở chỗ nào."*
- Slide 11: *"CCM hiểu ngay bảng mã này, vì nó phân loại theo đúng trục mà các anh chị vẫn dùng."*

---

## Task 1: Khung tài liệu + phần đầu

**Files:**
- Create: `docs/bao-cao/trinh-bay-ban-lanh-dao.md`

- [ ] **Step 1: Tạo thư mục**

```bash
mkdir -p "d:/lakehouse-tender/docs/bao-cao"
```

- [ ] **Step 2: Viết phần đầu tài liệu**

Nội dung phần đầu, đặt TRƯỚC slide 1, gồm đúng 5 khối theo thứ tự:

**Khối 1 — Header:**
```markdown
# Bài trình bày đồ án — Ban lãnh đạo Newtecons

> Buổi tổng kết khoá Data Engineer · Newtecons × MindX
> 18 slide · **27 phút 30 giây** nội dung (khung 30 phút, còn ~2:30 đệm)
> Thiết kế theo [spec 2026-08-03](../superpowers/specs/2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md)
```

**Khối 2 — Phương án co giãn + ba chỗ dễ vỡ thời gian.** Viết nguyên văn:

```markdown
## Phương án co giãn (dùng tại chỗ nếu bị đổi thời lượng)

| Khung | Cách xử |
|---|---|
| **20 phút** | 14 slide — xem checklist bên dưới |
| **27:30** | Bản chuẩn — 18 slide như tài liệu này. |
| **35 phút** | Giữ 18 slide, thêm: 1 slide sơ đồ tổng thể sau slide 7 (+90s) · tách slide 11 thành 2 (+120s) · tách slide 12 thành 2 (+120s) · giãn demo 2 lên 5 phút (+120s). |

### Checklist rút xuống 20 phút (14 slide)

Từ bản chuẩn 1650 giây, thực hiện đủ 7 việc dưới đây → còn **1200 giây = 20:00**.

| # | Việc | Thay đổi |
|---|---|---|
| 1 | Bỏ slide 13 (tài sản dùng lại được) | −60s |
| 2 | Bỏ slide 9 (tổng quát hoá) | −90s |
| 3 | Gộp slide 3+4 thành một slide 120 giây | −30s |
| 4 | Gộp slide 17+18 thành một slide 90 giây | −30s |
| 5 | Slide 5, 6, 8, 11, 12 → 90 giây mỗi slide | −150s |
| 6 | Slide 10 (demo 2) → 120 giây | −60s |
| 7 | Slide 15 → 60 giây | −30s |
| | **Tổng cắt** | **−450s** |

⚠️ Ở khung này nhịp demo chỉ còn **~8 phút** (bấm ở slide 7 ≈ phút 7:00, xem lại ở slide 14 ≈ phút 15:00). Nếu luồng chạy lâu hơn 8 phút thì **bỏ demo 1**, dùng ảnh chụp màn hình đã chuẩn bị sẵn.

## Ba chỗ dễ vỡ thời gian

| Chỗ | Rủi ro | Cách chặn |
|---|---|---|
| Slide 5–6 (hệ mã) | Người trình bày am hiểu sâu → rất dễ nói quá 4 phút | Mốc cứng: khung 27:30 → đến phút 8:00 còn ở slide 5/6 thì dừng, sang slide 7. Khung 20 phút → mốc là 6:30. Tập trước có bấm giờ. |
| Slide 10 (demo 2) | Dễ thành 6–7 phút nếu bấm ngẫu hứng | Kịch bản 3 thao tác cố định, viết ra giấy cầm tay |
| Bị hỏi giữa chừng | Trôi toàn bộ phần sau | Cắt slide 13 rồi slide 9. **Tuyệt đối không cắt slide 14** — đó là điểm chốt của demo 1 |
```

**Khối 3 — Ba mốc demo:**

| Mốc | Slide | Phút thứ | Thao tác |
|---|---|---|---|
| Demo 1 — bấm luồng tự động | 7 | ≈ 8:30 | Bấm chạy rồi **để chạy nền**, chuyển slide ngay |
| Demo 2 — HUB tra cứu | 10 | 13:30 → 16:30 | 3 thao tác cố định (⬜ CHỜ ĐIỀN — T5) |
| Demo 1 (chốt) — xem luồng đã xong | 14 | ≈ 21:30 | Mở lại, chỉ vào mốc thời gian cập nhật |

Kèm ghi chú ngay dưới bảng: `> Mốc trên tính theo khung chuẩn 27:30. Ở khung 20 phút các mốc dịch sớm (xem checklist bên trên); ở khung 35 phút dịch muộn tương ứng.`

Kèm cảnh báo: `⬜ CHỜ ĐIỀN — T4: bấm giờ luồng 10 bước một lần trước buổi. Số 9 phút 56 giây trong nhật ký là của bản 8 bước, KHÔNG dùng được. Nếu thực tế > 13 phút, dời điểm bấm lên đầu slide 6.`

Kèm phương án dự phòng slide 14: nếu luồng chưa xong thì nói *"còn đang chạy, cuối buổi tôi mở lại"* và đi tiếp — **không đứng chờ**.

**Khối 4 — Bảng 5 ô trống** (T1–T5 theo RB5).

**Khối 5 — Bảng điều KHÔNG được nói** (4 dòng theo RB4).

- [ ] **Step 3: Soát khung**

```bash
cd "d:/lakehouse-tender" && grep -c "⬜ CHỜ ĐIỀN" docs/bao-cao/trinh-bay-ban-lanh-dao.md
```
Kỳ vọng: `2` (T4 và T5 xuất hiện ở khối 3; T1–T5 trong khối 4 là bảng liệt kê, dùng cột "Mã" chứ không dùng chuỗi `⬜ CHỜ ĐIỀN`)

- [ ] **Step 4: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: khung tai lieu trinh bay Ban lanh dao + phan dau

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Phần 1 — BÀI TOÁN (slide 1–4, 240 giây)

**Files:**
- Modify: `docs/bao-cao/trinh-bay-ban-lanh-dao.md` (thêm vào cuối)

**Mục tiêu phần này:** KHÔNG thuyết phục lãnh đạo rằng có vấn đề — họ biết rồi. Nhiệm vụ là **đặt tên** cho vấn đề họ vốn đã cảm thấy, trong 4 phút.

- [ ] **Step 1: Viết slide 1 — Bìa (30 giây)**

- **Thông điệp chính (nguyên văn):** `HUB Tra cứu Đơn giá Đấu thầu — sản phẩm cuối khoá Data Engineer.`
- **Nội dung lên slide:** tên đề tài · tên người trình bày + bộ phận · logo Newtecons × MindX · dòng "Tổng kết khoá Data Engineer 2026"
- **Số liệu / hình:** không có số. Logo lấy ở `frontend/public/brand/logo.png`
- **Lời thoại — beat bắt buộc:** (1) tự giới thiệu tên + bộ phận; (2) **nói ngay mình làm BIM/mô hình hoá** — đây là hạt giống đầu tiên của sợi chỉ người lai, gieo từ giây thứ 15; (3) một câu nói bài này dài bao lâu và có 2 lần mở máy chạy thật.
- **Thời lượng:** 30 giây

- [ ] **Step 2: Viết slide 2 — Một câu hỏi chúng ta chưa trả lời nhanh được (60 giây)**

- **Thông điệp chính (nguyên văn):** `Câu hỏi "dự án này nên chào bao nhiêu một mét vuông" hôm nay vẫn phải đi hỏi người và tin vào trí nhớ.`
- **Nội dung lên slide:** một câu hỏi lớn chiếm giữa slide — *"Dự án nhà ở cao tầng sắp tới ở miền Nam, mình nên chào khoảng bao nhiêu triệu/m²?"* — bên dưới 3 dòng nhỏ mô tả đường đi hiện tại: hỏi người đã làm dự án tương tự → chờ họ tìm lại file → tin vào con số họ nhớ.
- **Số liệu / hình:** cố ý KHÔNG có số. Slide này chạy bằng cảm giác nhận ra, không bằng dữ liệu.
- **Lời thoại — beat bắt buộc:** (1) đặt câu hỏi thành tiếng, **im 2 giây** để phòng họp tự trả lời trong đầu; (2) mô tả đường đi hiện tại bằng giọng trung tính, không chê ai; (3) chốt: câu trả lời có tồn tại — nó nằm trong các bộ hồ sơ đã chào thầu, chỉ là không lấy ra nhanh được.
- **Cấm:** không dùng chữ "thủ công", "lạc hậu", "thiếu chuyên nghiệp".
- **Thời lượng:** 60 giây

- [ ] **Step 3: Viết slide 3 — Vì sao khó, không phải vì ai lười (90 giây)**

- **Thông điệp chính (nguyên văn):** `Dữ liệu đã có sẵn, nhưng ở dạng máy không đọc được và người thì mỗi người hiểu một kiểu.`
- **Nội dung lên slide:** ảnh chụp BOQ thật + đúng 4 gạch đầu dòng: mỗi bộ hồ sơ một cách trình bày · tiếng Anh và tiếng Việt lẫn lộn trong cùng một cột · tiêu đề gõ sai chính tả, viết tắt tuỳ người · có sheet ẩn chứa dự án khác.
- **Số liệu / hình:** 5 bộ BOQ · 186.582 ô dữ liệu trên 70 sheet. `⬜ CHỜ ĐIỀN — T2: 2–3 ảnh chụp màn hình BOQ thật, chọn ảnh thể hiện rõ nhất sự lộn xộn (khuyến nghị: 1 ảnh song ngữ lẫn lộn, 1 ảnh header sai chính tả).`
- **Lời thoại — beat bắt buộc:** (1) chỉ vào ảnh, đọc to một tiêu đề sai chính tả có thật; (2) giải thích vì sao đó là chuyện bình thường — mỗi bộ do một người làm, ở một thời điểm, cho một chủ đầu tư khác nhau; (3) chốt vấn đề thật: **không phải người làm sai, mà là không có ngôn ngữ chung**.
- **Thời lượng:** 90 giây

- [ ] **Step 4: Viết slide 4 — Cái giá của việc làm tay (60 giây)**

- **Thông điệp chính (nguyên văn):** `Làm tay không chỉ chậm — cái mất lớn hơn là kết quả không so sánh được giữa các dự án.`
- **Nội dung lên slide:** 2 khối. Khối trái "Chậm": số đo thật. Khối phải "Không so sánh được": cùng một công tác, hai dự án ghi hai kiểu → không cộng được, không đối chiếu được.
- **Số liệu / hình:** `⬜ CHỜ ĐIỀN — T1: số đo thật (bao lâu / bao nhiêu người cho 5 bộ BOQ).` Kèm số đã có: 5 bộ BOQ = 10.458 dòng công tác.
- **Lời thoại — beat bắt buộc:** (1) nêu số đo thật; (2) **nhấn ý thứ hai mạnh hơn ý thứ nhất** — chậm thì thuê thêm người là xong, còn không so sánh được thì bao nhiêu người cũng không giải quyết được; (3) câu chuyển sang phần giải pháp: *"Nên việc đầu tiên phải làm không phải là làm nhanh hơn, mà là làm cho mọi bộ hồ sơ nói cùng một thứ tiếng."*
- **Thời lượng:** 60 giây

- [ ] **Step 5: Soát phần 1**

```bash
cd "d:/lakehouse-tender" && grep -c '^## Slide' docs/bao-cao/trinh-bay-ban-lanh-dao.md && grep -oE '\*\*Thời lượng:\*\* [0-9]+' docs/bao-cao/trinh-bay-ban-lanh-dao.md | grep -oE '[0-9]+' | awk '{s+=$1} END {print "tong giay:", s}'
```
Kỳ vọng: `4` và `tong giay: 240`

- [ ] **Step 6: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: phan 1 Bai toan - slide 1-4 (240s)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Phần 2 — GIẢI PHÁP (slide 5–9, 570 giây)

**Files:**
- Modify: `docs/bao-cao/trinh-bay-ban-lanh-dao.md`

**Mục tiêu phần này:** phần dài nhất và quan trọng nhất. Vừa trả lời mối quan tâm của lãnh đạo (tự động gán mã + luồng tự động), vừa chứng minh khối lượng công việc đã làm.

- [ ] **Step 1: Viết slide 5 — Dạy máy nhìn công trình như người làm mô hình nhìn (120 giây)** ⭐

Slide quan trọng nhất của cả bài về mặt luận điểm.

- **Thông điệp chính (nguyên văn):** `Hệ mã này không phải phát minh mới — đó là cách một mô hình công trình vốn đã tổ chức thông tin, được viết lại thành luật máy chạy được.`
- **Nội dung lên slide:** bảng 5 dòng, 3 cột (Trục · Ví dụ mã · Tương ứng trong mô hình):

| Trục | Ví dụ mã | Tương ứng trong mô hình |
|---|---|---|
| 1 | ST · AR · FF · IF · LA | Bộ môn |
| 2 | Khối / phân khu | Phân khu mô hình |
| 3 | Ngầm · Đế · Thân · Mái · Vỏ | Phân vùng cao độ |
| 4 | Cọc · Móng · Cột · Sàn · Tường xây | Loại cấu kiện |
| 5 | Bê tông · Cốt thép · Ván khuôn · Thép hình | Vật liệu |

- **Số liệu / hình:** 76 mã trên 5 trục (8 · 2 · 10 · 23 · 33)
- **Lời thoại — beat bắt buộc:** (1) một dòng BOQ được gán năm nhãn, mỗi nhãn trả lời một câu hỏi: thuộc bộ môn nào, nằm ở khu nào, cao độ nào, là cấu kiện gì, làm bằng gì; (2) **sợi chỉ người lai lần 1** — đúng một câu, đại ý *"tôi nhìn ra được năm trục này vì tôi làm mô hình; đây là cách chúng ta vốn đã phân loại công trình, tôi chỉ viết lại cho máy hiểu"*; (3) hệ quả then chốt: vì cả BOQ, mô hình và bộ phận chi phí đều phân loại theo cùng một trục nên **ba đầu này nối được với nhau** — đặt nền cho slide 11 và 12.
- **Cấm:** không đọc tên viết tắt tiếng Anh của mã (ST/AR/FF...) quá một lần; nói bằng tiếng Việt.
- **Thời lượng:** 120 giây

- [ ] **Step 2: Viết slide 6 — Luật nằm trong bảng, không nằm trong phần mềm (120 giây)**

- **Thông điệp chính (nguyên văn):** `Người hiểu nghiệp vụ sửa được luật bằng một file Excel — công ty không bị khoá vào người viết phần mềm.`
- **Nội dung lên slide:** ảnh chụp một sheet của Rulebook + 3 gạch đầu dòng: toàn bộ luật nằm trong 1 file Excel · sửa một dòng trong bảng là đổi cách máy gán mã · không phải sửa phần mềm, không phải chờ ai
- **Số liệu / hình:** 254 luật (103 từ khoá · 8 mẫu nhận dạng khối) trong 1 file Excel. Ảnh: chụp sheet `04_keyword` của `rules/Rulebook_CodeNew_v1.1.xlsx`
- **Lời thoại — beat bắt buộc:** (1) giải thích đơn giản cách máy đọc mô tả công tác rồi tra bảng luật để gán mã; (2) **sợi chỉ người lai lần 2** — đúng một câu, đại ý *"người viết được bảng luật này phải là người biết cọc khoan nhồi khác cọc ép ở chỗ nào — đó không phải việc của người viết phần mềm"*; (3) **giá trị lãnh đạo quan tâm nhất**: khi nghiệp vụ thay đổi, người trong công ty tự sửa bảng, hệ thống không chết theo một cá nhân.
- **Cấm:** không dùng "regex" — nói "mẫu nhận dạng".
- **Thời lượng:** 120 giây

- [ ] **Step 3: Viết slide 7 — Một cú bấm, từ hồ sơ trên mạng nội bộ tới màn hình (120 giây)** 🎬 DEMO 1

- **Thông điệp chính (nguyên văn):** `Toàn bộ chuỗi xử lý chạy tự động — người chỉ bấm một lần.`
- **Nội dung lên slide:** sơ đồ 5 ô, mũi tên một chiều, KHÔNG tên công nghệ:
  `Hồ sơ trên mạng nội bộ → Đọc & làm sạch → Gán mã tự động → Kiểm chất lượng → Màn hình tra cứu`
- **Số liệu / hình:** 10 bước tự động nối tiếp nhau
- **Lời thoại — beat bắt buộc:** (1) chỉ vào sơ đồ, đọc 5 ô trong 20 giây, không giải thích sâu; (2) nói rõ điều duy nhất người phải làm: **đặt file vào đúng thư mục và bấm chạy**; (3) **bấm chạy thật ngay tại đây**, nói *"nó chạy mất khoảng mười phút, tôi để nó chạy nền, lát nữa quay lại"*; (4) chuyển slide **ngay**, không đứng nhìn màn hình.
- **Ghi chú vận hành:** đây là điểm bấm của Demo 1. Sau khi bấm, chuyển màn hình về slide, KHÔNG để màn hình chạy làm nền gây phân tán.
- **Thời lượng:** 120 giây

- [ ] **Step 4: Viết slide 8 — Vì sao tin được con số này (120 giây)**

- **Thông điệp chính (nguyên văn):** `Nếu số sai, hệ thống tự dừng và không cho ra kết quả.`
- **Nội dung lên slide:** 3 lớp xếp dọc: (1) đối chiếu từng ô với bộ số chuẩn đã kiểm tay · (2) 48 phép kiểm tự động chạy giữa các bước · (3) cổng chặn — không đạt thì dừng, không xuất số
- **Số liệu / hình:** 397.404 ô đối chiếu · lệch 0 · 48/48 phép kiểm đạt · tổng chi phí 5 dự án 3.487.539.341.531 đồng
- **Lời thoại — beat bắt buộc:** (1) diễn đạt con số cho người nghe hiểu ngay: *"gần bốn trăm nghìn ô, đối chiếu từng ô một, không lệch một ô nào"* — **không** đọc trần "397.404 ô lệch 0"; (2) giải thích cổng chặn bằng ví dụ: nếu tổng chi phí sau khi gộp nhóm không khớp tổng ban đầu, hệ thống dừng ngay tại đó; (3) chốt bằng câu lãnh đạo cần nghe: *"cái đáng tin không phải là hệ thống chạy đúng, mà là khi nó sai thì nó không im lặng."*
- **Thời lượng:** 120 giây

- [ ] **Step 5: Viết slide 9 — Không phải làm riêng cho 5 bộ hồ sơ này (90 giây)**

*(Slide này nằm trong danh sách cắt được nếu bị trôi thời gian — ghi chú ngay trong tài liệu.)*

- **Thông điệp chính (nguyên văn):** `Thêm một dự án mới tốn đúng một dòng khai báo.`
- **Nội dung lên slide:** 3 dòng: đăng ký dự án thứ 6 = 1 dòng · chạy lại y nguyên, không sửa gì · tổng chi phí mới = tổng cũ + dự án mới, khớp từng đồng
- **Số liệu / hình:** 5 dự án → 3.487.539.341.531 đồng; thêm dự án thứ 6 → 4.054.575.826.267 đồng
- **Lời thoại — beat bắt buộc:** (1) nêu vì sao phép thử này quan trọng — nó phân biệt "làm được cho 5 file mẫu" với "làm được cho kho hồ sơ của công ty"; (2) nhấn "khớp từng đồng" là bằng chứng chuỗi xử lý không bịa và không bỏ sót; (3) một câu về chi phí mở rộng: dự án thứ 7, 8, 50 đều cùng một thao tác.
- **Ghi chú:** thêm dòng `> ✂️ Slide cắt được nếu trôi thời gian.` ngay dưới tiêu đề slide.
- **Thời lượng:** 90 giây

- [ ] **Step 6: Soát phần 2**

```bash
cd "d:/lakehouse-tender" && grep -c '^## Slide' docs/bao-cao/trinh-bay-ban-lanh-dao.md && grep -oE '\*\*Thời lượng:\*\* [0-9]+' docs/bao-cao/trinh-bay-ban-lanh-dao.md | grep -oE '[0-9]+' | awk '{s+=$1} END {print "tong giay:", s}'
```
Kỳ vọng: `9` và `tong giay: 810` (240 + 570)

- [ ] **Step 7: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: phan 2 Giai phap - slide 5-9 (570s)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Phần 3 — GIÁ TRỊ (slide 10–14, 540 giây)

**Files:**
- Modify: `docs/bao-cao/trinh-bay-ban-lanh-dao.md`

- [ ] **Step 1: Viết slide 10 — HUB tra cứu (180 giây)** 🎬 DEMO 2

- **Thông điệp chính (nguyên văn):** `Câu hỏi mở đầu buổi hôm nay, giờ trả lời trong vài giây.`
- **Nội dung lên slide:** slide gần như trống — chỉ tiêu đề + 1 dòng nhắc lại câu hỏi ở slide 2. Toàn bộ thời gian dành cho màn hình thật.
- **Số liệu / hình:** 5 dự án · Bắc 2 · Trung 0 · Nam 3 · dải đơn giá 4,29 – 7,19 triệu/m² · 2 loại hình: Nhà ở cao tầng, Công nghiệp
- **Kịch bản demo:** `⬜ CHỜ ĐIỀN — T5: chốt đúng 3 thao tác và viết ra giấy.` Đề xuất mặc định: (1) mở bản đồ 3 miền, bấm miền Nam; (2) mở một dự án, đọc đơn giá trên m²; (3) mở màn hình cơ cấu chi phí theo nhóm công tác.
- **Lời thoại — beat bắt buộc:** (1) nhắc lại nguyên văn câu hỏi ở slide 2 rồi trả lời bằng thao tác; (2) mỗi thao tác nói đúng một câu, **không bình luận giao diện**; (3) chốt: từ lúc có hồ sơ tới lúc có câu trả lời không cần hỏi ai.
- **Cấm:** không nói tên công nghệ nào; gọi là "màn hình tra cứu" và "màn hình phân tích". Không bấm ngẫu hứng ngoài 3 thao tác đã chốt.
- **Thời lượng:** 180 giây

- [ ] **Step 2: Viết slide 11 — Dùng cho bộ phận quản lý chi phí (120 giây)**

- **Thông điệp chính (nguyên văn):** `Mã gán ra là ngôn ngữ chung để so sánh chi phí giữa các dự án.`
- **Nội dung lên slide:** 3 việc làm được: so đơn giá cùng một loại cấu kiện giữa các dự án · nhìn ra cơ cấu chi phí bất thường so với mặt bằng chung · có mốc tham chiếu khi duyệt giá dự án mới
- **Số liệu / hình:** cơ cấu theo nhóm công tác trên 2 loại hình (Nhà ở cao tầng · Công nghiệp)
- **Lời thoại — beat bắt buộc:** (1) nêu vì sao trước đây không so được — hai dự án viết cùng một công tác theo hai cách; (2) **sợi chỉ người lai lần 3** — đúng một câu, đại ý *"bảng mã này bộ phận chi phí hiểu ngay, vì nó phân loại theo đúng trục mà các anh chị vẫn dùng"*; (3) nêu trạng thái **chính xác**: *"tôi đã trao đổi với bộ phận quản lý chi phí, các anh chị đã xem và thấy dùng được"*.
- **CẤM TUYỆT ĐỐI:** nói hoặc viết "CCM đang dùng", "đã triển khai cho CCM", "CCM đã áp dụng".
- **Thời lượng:** 120 giây

- [ ] **Step 3: Viết slide 12 — Nối với dữ liệu mô hình ⏸️ (120 giây)**

Giữ nguyên khung 5 mục nhưng đánh dấu chờ bàn giao. KHÔNG bịa nội dung thay thế.

- **Thông điệp chính:** `⬜ CHỜ ĐIỀN — T3`
- **Nội dung lên slide:** `⬜ CHỜ ĐIỀN — T3`
- **Số liệu / hình:** `⬜ CHỜ ĐIỀN — T3`
- **Lời thoại gợi ý:** `⬜ CHỜ ĐIỀN — T3`
- **Thời lượng:** 120 giây

Kèm ngay dưới tiêu đề slide một khối ghi rõ **3 câu hỏi cần đồng đội trả lời** để lắp nội dung vào: (a) phần đó làm bằng gì và đã chạy tới đâu; (b) nó nối với hệ mã 5 trục ở điểm nào; (c) có ảnh/màn hình nào chiếu được không. Kèm dòng: `Nếu tới ngày trình bày vẫn chưa có → bỏ slide này, chuyển 120 giây sang slide 10 (demo) và slide 16.`

- [ ] **Step 4: Viết slide 13 — Biến hồ sơ cũ thành tài sản dùng lại được (60 giây)**

*(Slide này nằm trong danh sách cắt được nếu bị trôi thời gian.)*

- **Thông điệp chính (nguyên văn):** `Số liệu đã chào thầu không còn nằm trong ổ cứng của từng người.`
- **Nội dung lên slide:** 2 dòng: kho chung, ai cũng tra được thay vì đi hỏi · phân quyền theo người — mỗi tài khoản chỉ thấy phần được cấp
- **Số liệu / hình:** 6 màn hình phân tích, phân quyền tới từng màn hình
- **Lời thoại — beat bắt buộc:** (1) mỗi lần chào thầu là một lần công ty đã trả tiền để biết thêm về giá — nhưng hiểu biết đó trước nay nằm rải rác; (2) phân quyền tới từng màn hình, nói ngắn, đây là điều lãnh đạo sẽ hỏi về bảo mật.
- **Ghi chú:** thêm dòng `> ✂️ Slide cắt được nếu trôi thời gian.`
- **Thời lượng:** 60 giây

- [ ] **Step 5: Viết slide 14 — Quay lại: luồng vừa nãy đã chạy xong (60 giây)** 🎬

- **Thông điệp chính (nguyên văn):** `Số trên màn hình vừa được cập nhật trong lúc tôi đang nói — đó là ý nghĩa thật của chữ "tự động".`
- **Nội dung lên slide:** gần như trống, chỉ tiêu đề. Toàn bộ dành cho màn hình thật.
- **Số liệu / hình:** mốc thời gian cập nhật hiển thị trên màn hình
- **Lời thoại — beat bắt buộc:** (1) mở lại màn hình, chỉ vào mốc thời gian cập nhật; (2) một câu: từ lúc bấm tới giờ khoảng mười ba phút, không ai can thiệp; (3) chốt phần Giá trị: *"đây là thứ chạy được hằng ngày, không phải bản trình diễn."*
- **Ghi chú vận hành:** `⚠️ Nếu luồng chưa xong: nói "còn đang chạy, cuối buổi tôi mở lại" rồi đi tiếp — KHÔNG đứng chờ. Nếu luồng lỗi: chuyển sang ảnh chụp đã chuẩn bị, nói ngắn gọn rồi đi tiếp.`
- **CẤM:** tuyệt đối không cắt slide này khi rút thời lượng — đây là điểm chốt của Demo 1.
- **Thời lượng:** 60 giây

- [ ] **Step 6: Soát phần 3**

```bash
cd "d:/lakehouse-tender" && grep -c '^## Slide' docs/bao-cao/trinh-bay-ban-lanh-dao.md && grep -oE '\*\*Thời lượng:\*\* [0-9]+' docs/bao-cao/trinh-bay-ban-lanh-dao.md | grep -oE '[0-9]+' | awk '{s+=$1} END {print "tong giay:", s}'
```
Kỳ vọng: `14` và `tong giay: 1350` (240 + 570 + 540)

- [ ] **Step 7: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: phan 3 Gia tri - slide 10-14 (540s)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Phần 4 — CON NGƯỜI & KẾT (slide 15–18, 300 giây)

**Files:**
- Modify: `docs/bao-cao/trinh-bay-ban-lanh-dao.md`

**Mục tiêu phần này:** phục vụ trực tiếp mục tiêu #1 (báo cáo kết quả học tập) và #2 (định vị năng lực). Giọng phải **điềm đạm, không tự khen** — ba slide trước đã chứng minh hộ rồi.

- [ ] **Step 1: Viết slide 15 — Khoá học đã cho tôi cái gì (90 giây)**

- **Thông điệp chính (nguyên văn):** `Trước khoá học tôi hiểu công trình nhưng không biến được nó thành dữ liệu dùng được.`
- **Nội dung lên slide:** hai cột. **Trước:** hiểu cấu kiện và cách phân loại công trình · đọc được hồ sơ · dừng lại ở file Excel rời rạc. **Sau:** dựng được đường đi của dữ liệu từ nguồn tới màn hình · biết cách kiểm chứng để tin được số · biết tự động hoá việc lặp lại.
- **Số liệu / hình:** 15 bảng dữ liệu · 10 bước tự động · 48 phép kiểm — nêu như **khối lượng đã dựng**, không phải khoe kỹ thuật
- **Lời thoại — beat bắt buộc:** (1) nói thẳng cái mình không làm được trước khoá học; (2) nêu cái học được, bằng ngôn ngữ kết quả chứ không phải tên công nghệ; (3) một câu về việc tự tay làm: toàn bộ chuỗi này do mình dựng và tự kiểm chứng.
- **Cấm:** không liệt kê tên công nghệ đã học.
- **Thời lượng:** 90 giây

- [ ] **Step 2: Viết slide 16 — Vì sao việc này cần người có cả hai (90 giây)**

Slide gánh mục tiêu #2. Sức thuyết phục nằm ở **ví dụ cụ thể**, không ở tính từ.

- **Thông điệp chính (nguyên văn):** `Bài toán này nằm đúng chỗ giao nhau — thiếu một trong hai phía đều không đi hết được.`
- **Nội dung lên slide:** bảng 3 cột:

| Chỉ giỏi dữ liệu | Chỉ giỏi chuyên môn | Có cả hai |
|---|---|---|
| Nhìn thấy cột và dòng, không biết "Bill 3" là phần nào của công trình | Gán đúng, nhưng bằng tay và mỗi người một kiểu | Viết được luật vì hiểu công trình |
| Không biết cọc khoan nhồi khác cọc ép ở đâu → gán theo mặt chữ, sai mà không biết sai | Không lặp lại được cho dự án sau | Dựng được đường đi để chạy tự động |
| Dựng được chuỗi xử lý nhưng số ra không dùng được | Không kiểm chứng nổi gần 400 nghìn ô | Tự kiểm chứng được kết quả của chính mình |

- **Số liệu / hình:** 397.404 ô đối chiếu (dùng lại, nhắc để nối về slide 8)
- **Lời thoại — beat bắt buộc:** (1) đọc một ví dụ cụ thể ở cột 1 — cọc khoan nhồi và cọc ép — cho phòng họp thấy ngay lỗ hổng; (2) cột 2 nói nhẹ tay, đây là cách làm hiện tại của đồng nghiệp, **không chê**; (3) chốt bằng câu điềm đạm: *"tôi không nói mình giỏi hơn ai; tôi nói bài toán này đòi hỏi đứng được ở cả hai phía."*
- **Cấm:** không dùng từ "người lai", "hybrid", "unicorn". Nói "người đứng được ở cả hai phía".
- **Thời lượng:** 90 giây

- [ ] **Step 3: Viết slide 17 — Giới hạn và bước tiếp theo (90 giây)**

Nói thẳng giới hạn làm **tăng** tín nhiệm và chặn trước câu hỏi khó.

- **Thông điệp chính (nguyên văn):** `Tôi biết rõ ranh giới của cái mình làm ra.`
- **Nội dung lên slide:** hai khối. **Giới hạn:** mới chạy trên 5 bộ hồ sơ mẫu, chưa phải toàn bộ kho công ty · bộ môn cơ điện chưa thiết kế mã (2,6% số dòng) · 2.562 dòng có phân vùng do suy đoán — đã đếm và ghi công khai. **Bước tiếp theo:** đề nghị cho bộ phận quản lý chi phí dùng thử trên một dự án đang chào.
- **Số liệu / hình:** 5 bộ mẫu · 2,6% · 2.562 dòng
- **Lời thoại — beat bắt buộc:** (1) nêu giới hạn bằng giọng bình thản, không xin lỗi; (2) nhấn: **chỗ nào máy suy đoán thì đếm và ghi ra**, không giấu; (3) đề xuất bước tiếp theo **nhẹ và cụ thể** — một dự án, một bộ phận, không xin ngân sách, không xin người.
- **Thời lượng:** 90 giây

- [ ] **Step 4: Viết slide 18 — Kết (30 giây)**

- **Thông điệp chính (nguyên văn):** `Tôi không phát minh hệ mã này. Tôi lấy cách chúng ta vốn đã nhìn công trình, và dạy cho máy hiểu.`
- **Nội dung lên slide:** đúng câu chốt trên, cỡ chữ lớn, không thêm gì khác
- **Số liệu / hình:** không
- **Lời thoại — beat bắt buộc:** (1) đọc câu chốt, chậm; (2) cảm ơn; (3) mời câu hỏi. Tổng không quá 3 câu.
- **Thời lượng:** 30 giây

- [ ] **Step 5: Soát phần 4**

```bash
cd "d:/lakehouse-tender" && grep -c '^## Slide' docs/bao-cao/trinh-bay-ban-lanh-dao.md && grep -oE '\*\*Thời lượng:\*\* [0-9]+' docs/bao-cao/trinh-bay-ban-lanh-dao.md | grep -oE '[0-9]+' | awk '{s+=$1} END {print "tong giay:", s}'
```
Kỳ vọng: `18` và `tong giay: 1650`

- [ ] **Step 6: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: phan 4 Con nguoi va Ket - slide 15-18 (300s)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Soát toàn tài liệu

**Files:**
- Modify: `docs/bao-cao/trinh-bay-ban-lanh-dao.md` (sửa lỗi tìm được)

- [ ] **Step 1: Soát cấu trúc — đủ 18 slide, đủ 5 mục mỗi slide**

```bash
cd "d:/lakehouse-tender" && for k in "Thông điệp chính" "Nội dung lên slide" "Số liệu / hình" "Lời thoại gợi ý" "Thời lượng"; do printf "%-22s %s\n" "$k" "$(grep -c "\*\*$k:\*\*" docs/bao-cao/trinh-bay-ban-lanh-dao.md)"; done
```
Kỳ vọng: cả 5 dòng đều `18`. Thiếu dòng nào thì bổ sung mục đó vào slide còn thiếu.

- [ ] **Step 2: Soát tổng thời lượng**

```bash
cd "d:/lakehouse-tender" && grep -oE '\*\*Thời lượng:\*\* [0-9]+' docs/bao-cao/trinh-bay-ban-lanh-dao.md | grep -oE '[0-9]+' | awk '{s+=$1} END {printf "tong: %d giay = %d:%02d\n", s, s/60, s%60}'
```
Kỳ vọng: `tong: 1650 giay = 27:30`. Lệch thì sửa slide sai về đúng giá trị trong plan này — **không** cân lại bằng cách đổi slide khác.

- [ ] **Step 3: Soát từ cấm trong lời thoại**

```bash
cd "d:/lakehouse-tender" && grep -inE 'medallion|iceberg|\bDAG\b|\bSpark\b|applyInPandas|\bRLS\b|guest token|\bbronze\b|\bsilver\b|\bgold\b|Airflow|Superset|FastAPI|Next\.js|Supabase|PostgreSQL|Trino|JDBC|parquet|regex|\bAPI\b|\bcatalog\b|pipeline' docs/bao-cao/trinh-bay-ban-lanh-dao.md
```

Xét **từng dòng trả về**:
- Nằm trong mục **Lời thoại gợi ý** → **LỖI**, phải thay theo bảng RB2.
- Nằm trong **Số liệu / hình** hoặc **Ghi chú vận hành** (ví dụ "ảnh chụp sheet `04_keyword`") → chấp nhận.
- Nếu không còn dòng nào cần sửa, ghi lại số dòng đã xét vào commit message.

- [ ] **Step 4: Soát con số ngoài kho**

```bash
cd "d:/lakehouse-tender" && grep -nE '[0-9]{1,3}[.,][0-9]{3}|[0-9]+([.,][0-9]+)?%|[0-9]+ (dự án|dòng|ô|mã|luật|bảng|bước|phép kiểm|chart|màn hình)' docs/bao-cao/trinh-bay-ban-lanh-dao.md
```

Đối chiếu **từng con số** với bảng RB3. Số nào không có trong bảng và không phải ô `⬜ CHỜ ĐIỀN` → **xoá hoặc thay bằng số có trong bảng**. Không "làm tròn cho đẹp".

- [ ] **Step 5: Soát điều không được nói**

```bash
cd "d:/lakehouse-tender" && grep -inE 'CCM đang dùng|CCM đã áp dụng|đã triển khai cho CCM|tích hợp BIM|đã tích hợp|mọi BOQ|toàn bộ BOQ|tất cả hồ sơ' docs/bao-cao/trinh-bay-ban-lanh-dao.md
```
Kỳ vọng: **không có dòng nào**. Có dòng nào thì sửa theo RB4.

- [ ] **Step 6: Soát ô trống còn đủ nhãn**

```bash
cd "d:/lakehouse-tender" && grep -n "⬜ CHỜ ĐIỀN" docs/bao-cao/trinh-bay-ban-lanh-dao.md
```
Kỳ vọng: có mặt đủ **T1** (slide 4) · **T2** (slide 3) · **T3** (slide 12, xuất hiện 4 lần cho 4 mục) · **T4** (phần đầu) · **T5** (phần đầu + slide 10). Thiếu mã nào thì bổ sung — **không** được thay bằng nội dung tự nghĩ.

- [ ] **Step 7: Soát sợi chỉ người lai**

Đọc tay lời thoại slide 5, 6, 11. Mỗi slide phải có **đúng một câu** về việc hiểu công trình. Nếu slide nào thiếu → thêm. Nếu slide nào có 2 câu trở lên → rút còn 1 (thừa sẽ thành tự khen).

- [ ] **Step 8: Commit cuối**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/trinh-bay-ban-lanh-dao.md && git commit -m "docs: soat toan tai lieu trinh bay - 18 slide, 1650 giay

Da soat: du 5 muc/slide, tong 27:30, tu cam trong loi thoai,
so lieu doi chieu kho §7, dieu khong duoc noi, 5 o cho dien.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Tiêu chí hoàn thành (đối chiếu §11 của spec)

| # | Tiêu chí | Kiểm bằng |
|---|---|---|
| 1 | Đủ 18 slide, mỗi slide đủ 5 mục | Task 6 Step 1 |
| 2 | Mọi con số truy được về kho §7 hoặc là ô chờ điền | Task 6 Step 4 |
| 3 | Không vi phạm điều không được nói | Task 6 Step 5 |
| 4 | Tổng thời lượng = 1650 giây (27:30) | Task 6 Step 2 |
| 5 | Slide 12 và 5 ô trống đánh dấu rõ, không bịa | Task 6 Step 6 |
| 6 | Lời thoại không chứa thuật ngữ kỹ thuật | Task 6 Step 3 |
| 7 | Có phương án co giãn 20 / 27:30 / 35 phút ở đầu tài liệu | Task 1 Step 2, khối 2 |
