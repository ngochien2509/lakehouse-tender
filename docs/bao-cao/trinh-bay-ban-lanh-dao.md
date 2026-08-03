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

---

# PHẦN 2 — GIẢI PHÁP (9 phút 30)

> Phần dài nhất và quan trọng nhất. Vừa trả lời mối quan tâm của ban lãnh đạo
> (tự động gán mã + luồng tự động), vừa chứng minh khối lượng công việc đã làm.

## Slide 5 — Dạy máy nhìn công trình như người làm mô hình nhìn

**Thông điệp chính:** Hệ mã này không phải phát minh mới — đó là cách một mô hình công trình vốn đã tổ chức thông tin, được viết lại thành luật máy chạy được.

**Nội dung lên slide:** Một bảng duy nhất, 5 dòng:

| Trục | Ví dụ mã | Tương ứng trong mô hình |
|---|---|---|
| 1 | Kết cấu · Hoàn thiện · Nội thất · Hạ tầng · Cảnh quan | **Bộ môn** |
| 2 | Khối / phân khu | **Phân khu mô hình** |
| 3 | Ngầm · Đế · Thân · Mái · Vỏ | **Phân vùng cao độ** |
| 4 | Cọc · Móng · Cột · Sàn · Tường xây | **Loại cấu kiện** |
| 5 | Bê tông · Cốt thép · Ván khuôn · Thép hình | **Vật liệu** |

**Số liệu / hình:** 76 mã trên 5 trục (8 · 2 · 10 · 23 · 33).

**Lời thoại gợi ý:**
> Mỗi dòng trong hồ sơ được gán năm nhãn. Năm nhãn đó trả lời năm câu hỏi: thuộc bộ môn nào, nằm ở khu nào, ở cao độ nào, là cấu kiện gì, và làm bằng vật liệu gì.
> Các anh chị nhìn cột bên phải sẽ thấy: đây chính là cách một mô hình công trình vốn đã được tổ chức.
> **Em nhìn ra được năm trục này vì em làm mô hình — đây là cách chúng ta vốn đã phân loại công trình, em chỉ viết lại cho máy hiểu.**
> Và đây là điểm quan trọng nhất của cả bài: vì hồ sơ đấu thầu, mô hình công trình và bộ phận quản lý chi phí đều phân loại theo **cùng một trục**, nên ba đầu này nối được với nhau. Lát nữa em sẽ quay lại chuyện này.

*(Sợi chỉ "người có cả hai phía" — lần 1. Đúng một câu, không giảng giải. Không đọc tên viết tắt tiếng Anh của mã quá một lần.)*

**Thời lượng:** 120 giây

## Slide 6 — Luật nằm trong bảng, không nằm trong phần mềm

**Thông điệp chính:** Người hiểu nghiệp vụ sửa được luật bằng một file Excel — công ty không bị khoá vào người viết phần mềm.

**Nội dung lên slide:**
- Ảnh chụp một trang của bảng luật, chiếm nửa slide
- Ba gạch đầu dòng:
  - Toàn bộ luật nằm trong **một file Excel**
  - Sửa một dòng trong bảng là đổi cách máy gán mã
  - Không phải sửa phần mềm, không phải chờ ai

**Số liệu / hình:** 254 luật — gồm 103 từ khoá và 8 mẫu nhận dạng khối — trong 1 file Excel.
Ảnh: chụp trang `04_keyword` của `rules/Rulebook_CodeNew_v1.1.xlsx`.

**Lời thoại gợi ý:**
> Cách máy làm rất đơn giản: nó đọc phần mô tả của một công tác, tra vào bảng luật này, rồi gán ra năm nhãn.
> Điều em muốn các anh chị chú ý không phải là con số hai trăm năm mươi tư luật, mà là **nơi chúng nằm**. Chúng nằm trong một file Excel, không nằm trong phần mềm. Mai này nghiệp vụ thay đổi — có vật liệu mới, có cách gọi mới — thì người trong công ty tự mở file ra sửa.
> **Người viết được bảng luật này phải là người biết cọc khoan nhồi khác cọc ép ở chỗ nào — đó không phải việc của người viết phần mềm.**
> Nghĩa là hệ thống không chết theo một cá nhân nào cả.

*(Sợi chỉ lần 2. Câu cuối là điều ban lãnh đạo quan tâm nhất ở slide này — rủi ro phụ thuộc người.)*

**Thời lượng:** 120 giây

## Slide 7 — Một cú bấm, từ hồ sơ trên mạng nội bộ tới màn hình 🎬

**Thông điệp chính:** Toàn bộ chuỗi xử lý chạy tự động — người chỉ bấm một lần.

**Nội dung lên slide:** Một sơ đồ 5 ô, mũi tên một chiều, **không có tên công nghệ nào**:

`Hồ sơ trên mạng nội bộ → Đọc & làm sạch → Gán mã tự động → Kiểm chất lượng → Màn hình tra cứu`

**Số liệu / hình:** 10 bước tự động nối tiếp nhau.

**Lời thoại gợi ý:**
> *(chỉ vào sơ đồ, đọc 5 ô trong khoảng 20 giây, không giải thích sâu)*
> Điều duy nhất con người phải làm là: đặt file vào đúng thư mục, rồi bấm chạy. Từ đó trở đi không ai can thiệp nữa.
> Và em xin bấm chạy ngay bây giờ. *(**bấm thật**)* Nó chạy mất khoảng [số phút đo được]. Em để nó chạy nền, lát nữa quay lại xem kết quả.

**⚠️ Ghi chú vận hành:** Đây là điểm bấm của Demo 1. Bấm xong **chuyển slide ngay**, KHÔNG để màn hình đang chạy làm nền — nó kéo hết sự chú ý. Xem lại ở slide 14.
Con số phút phải lấy từ **T4** (bấm giờ thật) — đừng nói "mười phút" theo thói quen, vì nếu thực tế là mười bốn phút thì slide 14 sẽ hụt.

**Thời lượng:** 120 giây

## Slide 8 — Vì sao tin được con số này

**Thông điệp chính:** Nếu số sai, hệ thống tự dừng và không cho ra kết quả.

**Nội dung lên slide:** Ba lớp xếp dọc, đánh số:
1. Đối chiếu **từng ô** với bộ số chuẩn đã kiểm tay
2. **48 phép kiểm tự động** chạy xen giữa các bước
3. **Cổng chặn** — không đạt thì dừng, không xuất số

**Số liệu / hình:** 397.404 ô đối chiếu · lệch 0 · 48/48 phép kiểm đạt · tổng chi phí 5 dự án 3.487.539.341.531 đồng.

**Lời thoại gợi ý:**
> Câu hỏi đầu tiên các anh chị sẽ đặt ra là: máy gán mã thì lấy gì bảo đảm nó gán đúng?
> Em trả lời bằng ba lớp. Lớp thứ nhất: em có một bộ số chuẩn làm tay từ trước, và em đối chiếu **từng ô một** — **gần bốn trăm nghìn ô, không lệch một ô nào**.
> Lớp thứ hai: bốn mươi tám phép kiểm tự động chạy xen giữa các bước. Lớp thứ ba, và là lớp quan trọng nhất: **cổng chặn**. Ví dụ, nếu tổng chi phí sau khi gộp theo nhóm mà không khớp tổng ban đầu, hệ thống dừng ngay tại đó và không xuất số ra ngoài.
> Cho nên cái đáng tin ở đây không phải là hệ thống chạy đúng — mà là **khi nó sai thì nó không im lặng**.

*(Nói "gần bốn trăm nghìn ô, không lệch một ô nào" — KHÔNG đọc trần "397.404 ô lệch 0".)*

**Thời lượng:** 120 giây

## Slide 9 — Không phải làm riêng cho 5 bộ hồ sơ này

> ✂️ Slide cắt được nếu trôi thời gian.

**Thông điệp chính:** Thêm một dự án mới tốn đúng một dòng khai báo.

**Nội dung lên slide:** Ba dòng, xếp dọc:
- Đăng ký dự án thứ 6 = **1 dòng khai báo**
- Chạy lại y nguyên — không sửa gì trong hệ thống
- Tổng chi phí mới = tổng cũ + dự án mới, **khớp từng đồng**

**Số liệu / hình:** 5 dự án → 3.487.539.341.531 đồng. Thêm dự án thứ 6 → 4.054.575.826.267 đồng.

**Lời thoại gợi ý:**
> Phép thử này quan trọng, vì nó phân biệt hai chuyện rất khác nhau: "làm được cho năm bộ hồ sơ mẫu" và "làm được cho kho hồ sơ của công ty".
> Em đăng ký thêm một dự án thứ sáu — tốn đúng một dòng khai báo — rồi cho chạy lại, không sửa gì cả. Tổng chi phí mới bằng đúng tổng cũ cộng dự án mới, **khớp từng đồng**.
> Khớp từng đồng là bằng chứng chuỗi xử lý không bịa thêm và cũng không bỏ sót. Và chi phí để mở rộng thì không đổi: dự án thứ bảy, thứ tám, hay thứ năm mươi đều cùng một thao tác đó.

**Thời lượng:** 90 giây

---

# PHẦN 3 — GIÁ TRỊ (9 phút)

## Slide 10 — Sản phẩm: HUB tra cứu 🎬

**Thông điệp chính:** Câu hỏi mở đầu buổi hôm nay, giờ trả lời trong vài giây.

**Nội dung lên slide:** Slide gần như trống — chỉ tiêu đề và một dòng nhắc lại câu hỏi ở slide 2. Toàn bộ thời gian dành cho màn hình thật.

**Số liệu / hình:** 5 dự án · Bắc 2 · Trung 0 · Nam 3 · dải đơn giá 4,29 – 7,19 triệu/m² · 2 loại hình: Nhà ở cao tầng, Công nghiệp.

**Kịch bản demo:** `⬜ CHỜ ĐIỀN — T5: chốt đúng 3 thao tác và VIẾT RA GIẤY cầm tay.`
Đề xuất mặc định:
1. Mở bản đồ ba miền → bấm miền Nam
2. Mở một dự án → đọc to đơn giá trên mét vuông
3. Mở màn hình cơ cấu chi phí theo nhóm công tác

**Lời thoại gợi ý:**
> Đầu buổi em có đặt một câu hỏi: dự án nhà ở cao tầng ở miền Nam nên chào bao nhiêu một mét vuông. Giờ em xin trả lời bằng thao tác.
> *(thao tác 1)* Đây là toàn bộ dự án đã chào thầu, chia theo ba miền. Miền Nam có ba dự án.
> *(thao tác 2)* Mở một dự án ra — đơn giá là [số trên màn hình] triệu một mét vuông. Cả danh mục hiện nằm trong khoảng bốn phẩy ba đến bảy phẩy hai.
> *(thao tác 3)* Và đây là cơ cấu: trong một mét vuông sàn thì phần nào chiếm bao nhiêu.
> Từ lúc có hồ sơ tới lúc có câu trả lời — không cần hỏi ai.

**⚠️ Ghi chú vận hành:** Chỉ bấm đúng 3 thao tác đã chốt. **Không bấm ngẫu hứng** — đây là chỗ dễ trôi thành 6–7 phút nhất. Không bình luận giao diện, không nói tên công nghệ.

**Thời lượng:** 180 giây

## Slide 11 — Dùng cho bộ phận quản lý chi phí

**Thông điệp chính:** Mã gán ra là ngôn ngữ chung để so sánh chi phí giữa các dự án.

**Nội dung lên slide:** Ba việc làm được, xếp dọc:
- So đơn giá **cùng một loại cấu kiện** giữa các dự án
- Nhìn ra cơ cấu chi phí **bất thường** so với mặt bằng chung
- Có **mốc tham chiếu** khi duyệt giá dự án mới

**Số liệu / hình:** Cơ cấu theo nhóm công tác trên 2 loại hình (Nhà ở cao tầng · Công nghiệp).

**Lời thoại gợi ý:**
> Trước đây vì sao không so được? Vì hai dự án viết cùng một công tác theo hai cách khác nhau — máy không gộp được, người thì phải ngồi đối chiếu tay.
> Giờ mọi dòng đều mang cùng một bộ nhãn, nên ba việc này làm được ngay: so đơn giá cùng loại cấu kiện giữa các dự án; nhìn ra chỗ nào cơ cấu bất thường so với mặt bằng chung; và có mốc tham chiếu khi duyệt giá một dự án mới.
> **Bảng mã này bên chi phí hiểu ngay, vì nó phân loại theo đúng trục mà các anh chị vẫn dùng.**
> Em đã trao đổi với bộ phận quản lý chi phí — **các anh chị đã xem và thấy dùng được**.

*(Sợi chỉ lần 3. **CẤM TUYỆT ĐỐI** nói "CCM đang dùng", "đã triển khai cho CCM", "CCM đã áp dụng".)*

**Thời lượng:** 120 giây

## Slide 12 — Nối với dữ liệu mô hình ⏸️

> **CHỜ BÀN GIAO.** Phần này do đồng đội thực hiện, chưa bàn giao. Không bịa nội dung thay thế.
>
> **Ba câu hỏi cần đồng đội trả lời để lắp nội dung vào:**
> 1. Phần đó làm bằng gì, và đã chạy tới đâu (thử nghiệm một dự án hay đang dùng thật)?
> 2. Nó nối với hệ mã 5 trục ở điểm nào?
> 3. Có ảnh hoặc màn hình nào chiếu được không?
>
> **Nếu tới ngày trình bày vẫn chưa có** → bỏ slide này, chuyển 120 giây sang slide 10 (demo) và slide 16.

**Thông điệp chính:** `⬜ CHỜ ĐIỀN — T3`

**Nội dung lên slide:** `⬜ CHỜ ĐIỀN — T3`

**Số liệu / hình:** `⬜ CHỜ ĐIỀN — T3`

**Lời thoại gợi ý:** `⬜ CHỜ ĐIỀN — T3`

**Thời lượng:** 120 giây

## Slide 13 — Biến hồ sơ cũ thành tài sản dùng lại được

> ✂️ Slide cắt được nếu trôi thời gian.

**Thông điệp chính:** Số liệu đã chào thầu không còn nằm trong ổ cứng của từng người.

**Nội dung lên slide:** Hai dòng:
- Kho chung — ai cũng tra được, thay vì phải đi hỏi
- **Phân quyền theo người** — mỗi tài khoản chỉ thấy phần được cấp

**Số liệu / hình:** 6 màn hình phân tích, phân quyền tới từng màn hình.

**Lời thoại gợi ý:**
> Mỗi lần chào thầu là một lần công ty đã trả tiền để biết thêm một điều về giá. Nhưng từ trước tới nay, hiểu biết đó nằm rải rác trong máy của từng người.
> Giờ nó nằm ở một chỗ, và tra được.
> Về bảo mật: phân quyền tới từng màn hình — mỗi tài khoản chỉ thấy đúng phần được cấp, không thấy phần còn lại.

**Thời lượng:** 60 giây

## Slide 14 — Quay lại: luồng vừa nãy đã chạy xong 🎬

**Thông điệp chính:** Số trên màn hình vừa được cập nhật trong lúc em đang nói — đó là ý nghĩa thật của chữ "tự động".

**Nội dung lên slide:** Gần như trống, chỉ tiêu đề. Toàn bộ dành cho màn hình thật.

**Số liệu / hình:** Mốc thời gian cập nhật hiển thị trên màn hình.

**Lời thoại gợi ý:**
> Các anh chị còn nhớ lúc nãy em bấm chạy không. *(mở lại màn hình, **chỉ vào mốc thời gian cập nhật**)*
> Từ lúc bấm tới giờ khoảng mười ba phút. Trong mười ba phút đó không ai can thiệp gì cả — hồ sơ được đọc, được gán mã, được kiểm chất lượng, rồi số lên màn hình.
> Đây là thứ chạy được hằng ngày, không phải một bản trình diễn.

**⚠️ Ghi chú vận hành:**
- Nếu luồng **chưa xong**: nói *"còn đang chạy, cuối buổi em mở lại"* rồi đi tiếp — **KHÔNG đứng chờ**.
- Nếu luồng **lỗi**: chuyển sang ảnh chụp đã chuẩn bị sẵn, nói ngắn gọn rồi đi tiếp.
- **CẤM cắt slide này** khi rút thời lượng — đây là điểm chốt của Demo 1.

**Thời lượng:** 60 giây

---

# PHẦN 4 — CON NGƯỜI & KẾT (5 phút)

> Giọng phải **điềm đạm, không tự khen** — ba phần trước đã chứng minh hộ rồi.
> Phần này phục vụ trực tiếp hai mục tiêu: báo cáo kết quả học tập, và định vị năng lực.

## Slide 15 — Khoá học đã cho em cái gì

**Thông điệp chính:** Trước khoá học em hiểu công trình, nhưng không biến được nó thành dữ liệu dùng được.

**Nội dung lên slide:** Hai cột.

| TRƯỚC | SAU |
|---|---|
| Hiểu cấu kiện và cách phân loại công trình | Dựng được đường đi của dữ liệu từ nguồn tới màn hình |
| Đọc được hồ sơ, biết chỗ nào là chỗ nào | Biết cách kiểm chứng để **tin được** con số |
| Dừng lại ở những file Excel rời rạc | Biết tự động hoá việc lặp đi lặp lại |

**Số liệu / hình:** 15 bảng dữ liệu · 10 bước tự động · 48 phép kiểm — nêu như **khối lượng đã dựng**, không phải để khoe kỹ thuật.

**Lời thoại gợi ý:**
> Em xin nói thẳng cái em **không** làm được trước khoá học. Em hiểu công trình, em đọc được hồ sơ, em biết chỗ nào là chỗ nào. Nhưng em dừng lại ở đó — ở những file Excel rời rạc, và mỗi lần cần thì lại mở ra làm tay từ đầu.
> Khoá học cho em ba thứ: dựng được đường đi của dữ liệu; biết cách kiểm chứng để tin được con số mình làm ra; và biết tự động hoá việc lặp lại.
> Toàn bộ chuỗi các anh chị vừa xem — mười lăm bảng dữ liệu, mười bước tự động, bốn mươi tám phép kiểm — là do em tự dựng và tự kiểm chứng.

*(Không liệt kê tên công nghệ đã học. Nói bằng ngôn ngữ kết quả.)*

**Thời lượng:** 90 giây

## Slide 16 — Vì sao việc này cần người có cả hai

**Thông điệp chính:** Bài toán này nằm đúng chỗ giao nhau — thiếu một trong hai phía đều không đi hết được.

**Nội dung lên slide:** Bảng ba cột.

| Chỉ giỏi dữ liệu | Chỉ giỏi chuyên môn | Có cả hai |
|---|---|---|
| Nhìn thấy cột và dòng, không biết "Bill 3" là phần nào của công trình | Gán đúng, nhưng bằng tay và mỗi người một kiểu | Viết được luật, vì hiểu công trình |
| Không biết cọc khoan nhồi khác cọc ép ở đâu → gán theo mặt chữ, sai mà không biết sai | Không lặp lại được cho dự án sau | Dựng được đường đi để chạy tự động |
| Dựng được chuỗi xử lý, nhưng số ra không dùng được | Không kiểm chứng nổi gần bốn trăm nghìn ô | Tự kiểm chứng được kết quả của chính mình |

**Số liệu / hình:** 397.404 ô đối chiếu — nhắc lại để nối về slide 8.

**Lời thoại gợi ý:**
> Em xin lấy một ví dụ rất cụ thể ở cột đầu. Một người chỉ giỏi dữ liệu, khi gặp dòng "cọc khoan nhồi" và dòng "cọc ép", sẽ thấy hai chuỗi chữ gần giống nhau và gán chung một mã. Số vẫn ra, hệ thống vẫn chạy, không có lỗi nào cả — nhưng số đó sai, và **sai một cách im lặng**.
> Cột giữa là cách chúng ta vẫn làm hôm nay: gán đúng, vì người làm hiểu công trình. Chỉ có điều làm bằng tay, mỗi người một kiểu, và không ai ngồi đối chiếu nổi gần bốn trăm nghìn ô.
> Em không nói mình giỏi hơn ai. Em nói **bài toán này đòi hỏi đứng được ở cả hai phía** — và đó là chỗ khoá học vừa rồi đã bù vào cho em.

*(Cột giữa nói **nhẹ tay** — đó là cách làm của đồng nghiệp đang ngồi trong phòng. Không dùng chữ "người lai", "hybrid", "unicorn".)*

**Thời lượng:** 90 giây

## Slide 17 — Giới hạn — và bước tiếp theo

**Thông điệp chính:** Em biết rõ ranh giới của cái mình làm ra.

**Nội dung lên slide:** Hai khối.
- **Giới hạn:**
  - Mới chạy trên **5 bộ hồ sơ mẫu**, chưa phải toàn bộ kho của công ty
  - Bộ môn cơ điện **chưa thiết kế mã** — chiếm 2,6% số dòng
  - **2.562 dòng** có phân vùng do máy suy đoán — đã đếm và ghi công khai
- **Bước tiếp theo:** đề nghị cho bộ phận quản lý chi phí **dùng thử trên một dự án đang chào**

**Số liệu / hình:** 5 bộ mẫu · 2,6% · 2.562 dòng.

**Lời thoại gợi ý:**
> Em xin nói phần giới hạn, vì em nghĩ nó quan trọng ngang phần kết quả.
> Thứ nhất: mới năm bộ hồ sơ mẫu, chưa phải toàn bộ kho của công ty. Thứ hai: bộ môn cơ điện em chưa thiết kế mã — chiếm khoảng hai phẩy sáu phần trăm số dòng. Thứ ba: có hai nghìn năm trăm sáu mươi hai dòng mà máy phải suy đoán phân vùng thay vì đọc được chắc chắn.
> Điểm em muốn nhấn: **chỗ nào máy suy đoán thì em đếm và ghi ra**, không giấu. Con số đáng tin là con số biết rõ phần nào của nó chưa chắc.
> Còn bước tiếp theo, em xin đề nghị một việc nhỏ thôi: cho bộ phận quản lý chi phí dùng thử trên **một dự án đang chào**, để xem nó có thật sự đỡ việc không.

*(Giọng bình thản, **không xin lỗi**. Đề xuất nhẹ và cụ thể — một dự án, một bộ phận. Không xin ngân sách, không xin người.)*

**Thời lượng:** 90 giây

## Slide 18 — Kết

**Thông điệp chính:** Em không phát minh hệ mã này. Em lấy cách chúng ta vốn đã nhìn công trình, và dạy cho máy hiểu.

**Nội dung lên slide:** Đúng một câu, cỡ chữ lớn, không thêm gì khác:

> **"Em không phát minh hệ mã này.
> Em lấy cách chúng ta vốn đã nhìn công trình, và dạy cho máy hiểu."**

**Số liệu / hình:** Không.

**Lời thoại gợi ý:**
> *(đọc câu chốt, chậm)*
> Em xin cảm ơn các anh chị đã lắng nghe.
> Em sẵn sàng nhận câu hỏi ạ.

*(Tổng không quá 3 câu. Đừng thêm lời cảm ơn dài — câu chốt cần khoảng lặng sau nó.)*

**Thời lượng:** 30 giây
