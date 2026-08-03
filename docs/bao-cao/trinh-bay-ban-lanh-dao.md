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
