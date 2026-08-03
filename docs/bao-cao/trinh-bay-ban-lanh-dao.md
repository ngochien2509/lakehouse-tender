# Bài trình bày đồ án — Ban lãnh đạo Newtecons

> Buổi tổng kết khoá Data Engineer · Newtecons × MindX
> 18 slide · **27 phút 30 giây** nội dung (khung 30 phút, còn ~2:30 đệm)
> Thiết kế theo [spec 2026-08-03](../superpowers/specs/2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md)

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

## Ba mốc demo

| Mốc | Slide | Phút thứ | Thao tác |
|---|---|---|---|
| Demo 1 — bấm luồng tự động | 7 | ≈ 8:30 | Bấm chạy rồi **để chạy nền**, chuyển slide ngay |
| Demo 2 — HUB tra cứu | 10 | 13:30 → 16:30 | 3 thao tác cố định (⬜ CHỜ ĐIỀN — T5) |
| Demo 1 (chốt) — xem luồng đã xong | 14 | ≈ 21:30 | Mở lại, chỉ vào mốc thời gian cập nhật |

> Mốc trên tính theo khung chuẩn 27:30. Ở khung 20 phút các mốc dịch sớm (xem checklist bên trên); ở khung 35 phút dịch muộn tương ứng.

⬜ CHỜ ĐIỀN — T4: bấm giờ luồng 10 bước một lần trước buổi. Số 9 phút 56 giây trong nhật ký là của bản 8 bước, KHÔNG dùng được. Nếu thực tế > 13 phút, dời điểm bấm lên đầu slide 6.

Phương án dự phòng slide 14: nếu luồng chưa xong thì nói *"còn đang chạy, cuối buổi tôi mở lại"* và đi tiếp — **không đứng chờ**.

## Năm ô chờ điền

| Mã | Ở đâu | Chờ gì | Ai điền |
|---|---|---|---|
| T1 | Slide 4 | Số đo thật: làm thủ công mất bao lâu / bao nhiêu người cho 5 bộ BOQ | Người trình bày |
| T2 | Slide 3 | 2–3 ảnh chụp BOQ thật | Người trình bày |
| T3 | Slide 12 | Toàn bộ nội dung phần BIM | Đồng đội (bàn giao BIM) |
| T4 | Phần đầu tài liệu | Thời gian chạy thật của luồng 10 bước (bấm giờ) | Người trình bày |
| T5 | Slide 10 | Chốt kịch bản demo 3 thao tác | Người trình bày |

## Điều KHÔNG được nói

| Cấm nói | Vì |
|---|---|
| "CCM đang dùng hệ thống này" | Mới trao đổi miệng, phản hồi tích cực. Chỉ được nói **"CCM đã xem và thấy dùng được"** |
| "Đã tích hợp BIM" | Đồng đội chưa bàn giao |
| "Xử lý được mọi BOQ của công ty" | Mới 5 bộ mẫu |
| Bất kỳ con số nào ngoài kho số liệu | Nguyên tắc truy nguồn |

---

# PHẦN 1 — BÀI TOÁN (4 phút)

> Nhiệm vụ của phần này KHÔNG phải thuyết phục ban lãnh đạo rằng có vấn đề — các anh chị biết rồi.
> Nhiệm vụ là **đặt tên** cho vấn đề mà mọi người vốn đã cảm thấy, trong 4 phút.

## Slide 1 — Bìa

**Thông điệp chính:** HUB Tra cứu Đơn giá Đấu thầu — sản phẩm cuối khoá Data Engineer.

**Nội dung lên slide:**
- Tên đề tài: **HUB Tra cứu Đơn giá Đấu thầu**
- Tên người trình bày + bộ phận
- Logo Newtecons × MindX
- Dòng chân: *Tổng kết khoá Data Engineer · 2026*

**Số liệu / hình:** Không có số. Logo lấy tại `frontend/public/brand/logo.png`.

**Lời thoại gợi ý:**
> Kính chào các anh chị. Em là [tên], bộ phận [bộ phận]. Trước khoá học này, công việc hằng ngày của em là làm mô hình công trình — nói cách khác là sắp xếp thông tin của một toà nhà sao cho máy đọc được. Trong hai mươi tám phút tới, em xin trình bày sản phẩm cuối khoá: một hệ thống tra cứu đơn giá đấu thầu. Có hai lần em sẽ mở máy chạy thật để các anh chị xem, chứ không chỉ chiếu ảnh.

*(Câu thứ hai là hạt giống của toàn bài — gieo ngay ở giây thứ 15, để đến slide 16 không phải chứng minh lại.)*

**Thời lượng:** 30 giây

## Slide 2 — Một câu hỏi chúng ta chưa trả lời nhanh được

**Thông điệp chính:** Câu hỏi "dự án này nên chào bao nhiêu một mét vuông" hôm nay vẫn phải đi hỏi người và tin vào trí nhớ.

**Nội dung lên slide:**
- Giữa slide, chữ lớn: **"Dự án nhà ở cao tầng sắp tới ở miền Nam — mình nên chào khoảng bao nhiêu triệu/m²?"**
- Ba dòng nhỏ bên dưới, xếp dọc như một quy trình:
  - Hỏi người đã từng làm dự án tương tự
  - Chờ người đó tìm lại hồ sơ cũ
  - Tin vào con số họ nhớ được

**Số liệu / hình:** Cố ý KHÔNG có số. Slide này chạy bằng cảm giác nhận ra, không bằng dữ liệu.

**Lời thoại gợi ý:**
> Em xin bắt đầu bằng một câu hỏi. *(đọc to câu hỏi trên slide, rồi **im 2 giây** để phòng họp tự trả lời trong đầu)*
> Hôm nay, để trả lời câu này, chúng ta thường phải đi hỏi người đã từng làm dự án tương tự. Người đó tìm lại hồ sơ cũ — có khi mất vài hôm. Rồi chúng ta tin vào con số họ nhớ được.
> Em muốn nói rõ một điều: câu trả lời cho câu hỏi này **đã tồn tại**. Nó nằm trong những bộ hồ sơ mà công ty đã chào thầu. Vấn đề chỉ là chúng ta chưa lấy nó ra nhanh được.

*(Giọng trung tính. Không dùng chữ "thủ công", "lạc hậu", "thiếu chuyên nghiệp" — trong phòng có người đang làm theo cách đó.)*

**Thời lượng:** 60 giây

## Slide 3 — Vì sao khó — không phải vì ai lười

**Thông điệp chính:** Dữ liệu đã có sẵn, nhưng ở dạng máy không đọc được và người thì mỗi người hiểu một kiểu.

**Nội dung lên slide:**
- Ảnh chụp BOQ thật chiếm nửa slide
- Bốn gạch đầu dòng bên cạnh:
  - Mỗi bộ hồ sơ một cách trình bày
  - Tiếng Anh và tiếng Việt lẫn lộn trong cùng một cột
  - Tiêu đề gõ sai chính tả, viết tắt tuỳ người
  - Có trang ẩn bên trong chứa dự án khác

**Số liệu / hình:** 5 bộ BOQ · 186.582 ô dữ liệu trên 70 trang tính.
`⬜ CHỜ ĐIỀN — T2: 2–3 ảnh chụp màn hình BOQ thật. Chọn ảnh thể hiện rõ nhất sự lộn xộn — khuyến nghị 1 ảnh song ngữ lẫn lộn, 1 ảnh tiêu đề gõ sai chính tả.`

**Lời thoại gợi ý:**
> Đây là hồ sơ thật của chúng ta. *(chỉ vào ảnh, **đọc to một tiêu đề gõ sai chính tả có thật**)*
> Chuyện này hoàn toàn bình thường. Mỗi bộ hồ sơ do một người làm, ở một thời điểm khác nhau, cho một chủ đầu tư khác nhau. Không ai làm sai cả.
> Nhưng hệ quả thì có thật: cùng một công tác, hai dự án ghi hai kiểu. Máy không đọc được, mà người thì mỗi người hiểu một kiểu. Vấn đề của chúng ta không phải là ai đó làm ẩu — mà là **chúng ta chưa có một ngôn ngữ chung**.

**Thời lượng:** 90 giây

## Slide 4 — Cái giá của việc làm tay

**Thông điệp chính:** Làm tay không chỉ chậm — cái mất lớn hơn là kết quả không so sánh được giữa các dự án.

**Nội dung lên slide:** Hai khối cạnh nhau.
- **Khối trái — "Chậm":** số đo thật cho 5 bộ hồ sơ
- **Khối phải — "Không so sánh được":** cùng một công tác, hai dự án ghi hai kiểu → không cộng được, không đối chiếu được, không rút ra mặt bằng giá

**Số liệu / hình:** 5 bộ BOQ = 10.458 dòng công tác.
`⬜ CHỜ ĐIỀN — T1: số đo thật — làm thủ công mất bao lâu / bao nhiêu người cho 5 bộ BOQ này.`

**Lời thoại gợi ý:**
> Năm bộ hồ sơ này có hơn mười nghìn dòng công tác. Làm bằng tay thì mất [số đo thật].
> Nhưng em xin nói thẳng: chậm không phải là cái mất lớn nhất. Chậm thì thuê thêm người là xong.
> Cái mất lớn hơn nằm ở vế thứ hai: kết quả làm ra **không so sánh được giữa các dự án**. Và cái đó thì bao nhiêu người cũng không giải quyết được, vì mỗi người vẫn sẽ ghi một kiểu.
> Cho nên việc đầu tiên phải làm không phải là làm nhanh hơn — mà là làm cho mọi bộ hồ sơ nói cùng một thứ tiếng.

**Thời lượng:** 60 giây
