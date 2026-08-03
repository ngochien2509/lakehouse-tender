# SPEC — Bộ slide HTML 16:9 trình bày Ban lãnh đạo

> Ngày: 2026-08-03 · Trạng thái: thiết kế ĐÃ DUYỆT, chờ lập kế hoạch dựng
> Nguồn nội dung: [`docs/bao-cao/trinh-bay-ban-lanh-dao.md`](../../bao-cao/trinh-bay-ban-lanh-dao.md) (18 slide, 27:30)
> Spec nội dung: [`2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md`](./2026-08-03-bai-trinh-bay-ban-lanh-dao-design.md)
> Nhánh: `docs/trinh-bay-ban-lanh-dao`

---

## 1. Mục tiêu

Biến nội dung 18 slide đã soạn thành **một file HTML trình chiếu 16:9 tự chứa**, chạy offline
trong phòng họp, thiết kế đủ chỉn chu để đứng trước Ban lãnh đạo.

Đây là bước **dựng hình**, không phải viết lại nội dung. Chữ trên slide lấy nguyên từ mục
"Nội dung lên slide" của tài liệu nguồn.

---

## 2. Ràng buộc đã chốt

| # | Hạng mục | Quyết định | Nguồn |
|---|---|---|---|
| R1 | Lời thoại, ghi chú vận hành, ô chờ điền dạng ghi chú | **BỎ HẲN** khỏi HTML — chỉ giữ chữ lên slide. Lời thoại ở lại file Markdown | Chủ đồ án chốt |
| R2 | Chỗ chưa có nội dung (T1 số đo · T2 ảnh BOQ · T3 phần BIM) | **Ô viền đứt màu cam**, ghi rõ cần điền gì | Chủ đồ án chốt |
| R3 | Hướng thị giác | **Hướng C — Hai nhịp**: tối cho slide bản lề, sáng cho slide nội dung | Chủ đồ án chọn sau khi xem bản dựng thử |
| R4 | Đóng gói | **Một file `.html` tự chứa** — font + ảnh nhúng base64, chạy offline, copy sang máy nào cũng được | Quyết định kỹ thuật |
| R5 | Điều khiển | Phím mũi tên + toàn màn hình | Quyết định kỹ thuật |
| R6 | Font | Nhúng base64. **KHÔNG dùng CDN** — phòng họp có thể không có mạng, và font hỏng thì mất dấu tiếng Việt | Quyết định kỹ thuật |

---

## 3. Quy tắc hai nhịp

> **Nền tối dùng cho 5 slide không có con số nào trên màn hình.**

| Slide | Tên | Vì sao tối |
|---|---|---|
| 1 | Bìa | Chưa có gì để đọc |
| 2 | Câu hỏi chưa trả lời nhanh được | Cố ý không có số — chạy bằng cảm giác nhận ra |
| 10 | Sản phẩm: HUB tra cứu 🎬 | Chuyển sang màn hình thật, slide chỉ là bản lề |
| 14 | Quay lại: luồng đã chạy xong 🎬 | Cũng chuyển sang màn hình thật |
| 18 | Kết | Một câu duy nhất |

**13 slide còn lại dùng nền sáng.**

Quy tắc này không phải thẩm mỹ thuần tuý — nó tự động bảo đảm **slide tối luôn là slide thưa
nhất**, nên không bao giờ có bảng dày đặt trên nền đen. Tương phản mang nghĩa: *tối = dừng lại
nghe · sáng = đọc số*.

---

## 4. Hệ thiết kế

### 4.1 Màu

| Vai trò | Token | Sáng | Tối |
|---|---|---|---|
| Nền | `--bg` | `#F2F3EF` | `#0A101E` |
| Chữ chính | `--ink` | `#141C27` | `#E8EDF7` |
| Chữ phụ | `--ink-mute` | `#5A6478` | `#9FB0CC` |
| Nhấn chính | `--accent` | `#0B4FD9` | `#41C0F2` |
| Nhấn phụ | `--warm` | `#B8690A` | `#F5B31A` |
| Đường kẻ | `--rule` | `rgba(20,28,39,.14)` | `rgba(232,237,247,.16)` |

`#0B4FD9` là token thật của HUB (`frontend/src/app/globals.css` → `--primary`). Nền sáng
`#F2F3EF` **không phải trắng thuần** — lệch nhẹ về xanh-xám để ăn với mực xanh và đỡ chói
khi chiếu. Nhấn phụ bản sáng dùng `#B8690A` (sẫm hơn `#e09c00` của HUB) để đủ tương phản
trên nền giấy.

Triển khai bằng custom property trên `:root`, hai bộ giá trị chuyển qua class `.dark` / `.light`
đặt trên từng slide — **không** dùng `prefers-color-scheme` (bộ slide này cố ý cam kết một
thế giới thị giác, không chạy theo cài đặt máy).

### 4.2 Chữ

| Vai trò | Font | Ghi chú |
|---|---|---|
| Tiêu đề | **Space Grotesk** 300–700 | `letter-spacing: -.025em`, `text-wrap: balance` |
| Nội dung | **Inter** 100–900 | thân chữ, gạch đầu dòng |
| Số · mã · nhãn | **JetBrains Mono** 100–800 | `font-variant-numeric: tabular-nums` cho mọi cột số |

Cả ba là **variable font** — một file phủ mọi độ đậm.

### 4.3 File font cần nhúng (đã xác minh)

Lấy từ cache của `next/font` tại `frontend/.next/static/media/`. Ánh xạ đọc được từ
`frontend/.next/dev/static/chunks/[next]_internal_font_google_*_module_css_*.css`.
Subset tiếng Việt nhận ra bằng `unicode-range: U+102-103`.

| Font | Subset | File | Kích thước |
|---|---|---|---|
| Space Grotesk | latin | `0c89a48fa5027cee-s.p.2cyn07wtgehh0.woff2` | 22.320 B |
| Space Grotesk | vietnamese | `32687112bd2dd8db-s.p.1gepa_7fcx9fm.woff2` | 6.772 B |
| Inter | latin | `83afe278b6a6bb3c-s.p.2bn3s6zvc0dyp.woff2` | 48.432 B |
| Inter | vietnamese | `2bbe8d2671613f1f-s.p.0k62hbripvv8p.woff2` | 10.280 B |
| JetBrains Mono | latin | `70bc3e132a0a741e-s.p.3t6q91iet4nsy.woff2` | 40.480 B |
| JetBrains Mono | vietnamese | `89b21bb081cb7469-s.p.1fby2rem9ngyr.woff2` | 7.468 B |

Tổng 135.752 B → base64 ≈ 181.012 B. **Đã dựng thử và chạy được** (xem §9).

Không nhúng subset `latin-ext` — chỉ phục vụ ngôn ngữ châu Âu khác, không cần cho bộ slide này.
Mỗi `@font-face` phải khai đúng `unicode-range` để trình duyệt chọn đúng file.

### 4.4 Ảnh nhúng — chỉ MỘT file

| Placeholder | File | Kích thước | Dùng ở |
|---|---|---|---|
| `__IMG_LOGO_WHITE__` | `frontend/public/brand/logo-ngang-white.png` | 18.181 B | Slide 1 (bìa) và slide 18 (kết) — cả hai đều nền tối |

Slide sáng **không dùng logo** — khung tên đã mang định danh bằng chữ, thêm logo vào mỗi
slide là nhiễu.

**Không dùng `wordmark.png`.** Bản đầu của spec này có nhúng nó vào slide 1, cho tới khi
build thật lộ ra nó nặng **3.537.859 B** — làm file đích phồng lên 4,9 MB, gấp 8 lần mục tiêu.
Slide 1 vốn đã có logo cộng tiêu đề chữ Space Grotesk 78px, thêm ảnh wordmark là thừa.
Bỏ nó, file còn **207.101 B**.

**Không dùng** 12 file media còn lại (`region-*-neon.png`, `marker-neon.png`, `hero-visual.png`,
`light-bg.png`, `vn-map.png`…). Chúng được tạo cho hero của HUB ở độ phân giải rất cao —
phần lớn từ 1 tới 4 MB mỗi file. Nếu sau này muốn thêm ảnh thì **phải nén trước**, và
`build-slides.py` sẽ chặn nếu file đích vượt ngưỡng.

**Chốt chặn kích thước:** `build-slides.py` thoát mã 1 nếu file đích vượt **800.000 B**.
Ngưỡng này có chủ đích — font chiếm ~181 KB, logo ~24 KB, phần còn lại là HTML/CSS/JS.
Vượt ngưỡng nghĩa là ai đó vừa nhét một ảnh nhiều MB vào.

### 4.5 Cấu trúc slide sáng

- Khung viền `1.5px` màu `--rule`, thụt vào 38px
- Lưới mờ 60×60px, alpha ~0.055 — gợi giấy kẻ ô của bản vẽ
- **Khung tên góc phải dưới**: số slide (2 chữ số) + tên phần đang trình bày

Khung tên là quy ước bản vẽ mà phòng họp đọc hằng ngày, và nó **mã hoá thông tin thật**:
người nghe luôn biết đang ở phần nào trong bốn phần.

---

## 5. Năm bố cục cho 13 slide sáng

| Bố cục | Slide | Hình dạng |
|---|---|---|
| `L-bang` | 5 · 15 · 16 | Tiêu đề + bảng 2–3 cột, cột đầu là mã/số dùng JetBrains Mono |
| `L-danhsach` | 3 · 6 · 8 · 9 · 11 · 13 · 17 | Tiêu đề + 3–5 gạch đầu dòng; số lớn đặt bên phải khi có |
| `L-sodo` | 7 | 5 ô luồng nối bằng mũi tên một chiều |
| `L-haikhoi` | 4 | Hai khối cạnh nhau: "Chậm" ↔ "Không so sánh được" |
| `L-chodien` | 12 | Khung viền đứt chiếm gần trọn slide |

Slide 3 và 4 dùng bố cục chuẩn của mình nhưng **có nhúng ô chờ điền** (T2, T1).

---

## 6. Ô chờ điền

Bốn ô, đều mang class `.todo` để tìm và xoá nhanh:

| Mã | Slide | Nội dung ô |
|---|---|---|
| T1 | 4 | `ĐIỀN SỐ ĐO THẬT — làm thủ công mất bao lâu / bao nhiêu người` |
| T2 | 3 | `ĐẶT ẢNH CHỤP BOQ THẬT — 2–3 ảnh, chọn ảnh lộn xộn rõ nhất` |
| T6 | 6 | `ĐẶT ẢNH CHỤP BẢNG LUẬT — trang 04_keyword của Rulebook` |
| T3 | 12 | `CHỜ ĐỒNG ĐỘI BÀN GIAO NỘI DUNG BIM` |

> **T6 phát sinh khi dựng.** Bản đầu của spec này chỉ khai 3 ô. Khi rà nội dung 18 slide mới
> thấy slide 6 cần ảnh chụp bảng luật (`trinh-bay-ban-lanh-dao.md`, mục "Số liệu / hình" của
> slide 6) — ảnh chủ đồ án chưa có. Xử lý y hệt T2.

Kiểu dáng: viền đứt `2px dashed var(--warm)`, nền `rgba(184,105,10,.06)`, chữ JetBrains Mono
in hoa, `letter-spacing: .12em`. Cố ý **dễ thấy** — nếu lỡ chiếu thì nhìn ra ngay là chưa xong.

**T5** (kịch bản demo 3 thao tác) không lên HTML — đó là việc chuẩn bị, không phải chữ trên slide.

---

## 7. Kiến trúc file

| File | Vai trò |
|---|---|
| `docs/bao-cao/slides.src.html` | **Nguồn.** Toàn bộ HTML/CSS/JS, dùng placeholder `__FONT_SG_VN__`, `__IMG_LOGO__`… thay cho base64 |
| `docs/bao-cao/build-slides.py` | Đọc nguồn, thay placeholder bằng base64, ghi ra file đích. ~30 dòng, chỉ dùng thư viện chuẩn |
| `docs/bao-cao/trinh-bay-ban-lanh-dao.html` | **Bản dùng thật.** Tự chứa, mở là chạy |

**Vì sao tách nguồn thay vì sinh thẳng một file:** chủ đồ án **chắc chắn phải sửa** — còn 3 ô
chờ điền và nhiều khả năng chỉnh chữ sau khi tập nói. File đích chứa vài trăm KB chuỗi base64
liền mạch — sửa chữ trong đó là cực hình, và mỗi lần sửa git lại ghi nhận cả khối. Sửa file
nguồn thì bình thường, chạy lại script là ra bản mới.

Cả ba file đều commit. File đích là thứ mang đi họp nên phải có sẵn, không bắt người dùng
chạy script mới có.

---

## 8. Hành vi trình chiếu

| Việc | Cách |
|---|---|
| Khổ | Cố định 1600×900 CSS px, `transform: scale()` co theo cửa sổ, căn giữa — bố cục **giống hệt** trên mọi màn hình |
| Tiến | `→` · `Space` · `PageDown` |
| Lùi | `←` · `PageUp` |
| Đầu / cuối | `Home` · `End` |
| Toàn màn hình | `F` (và `Esc` để thoát) |
| Chỉ báo | Thanh tiến độ mảnh dưới cùng + số slide trong khung tên |
| In PDF | `Ctrl+P` → mỗi slide một trang ngang (`@page { size: landscape }`), làm phương án dự phòng khi máy chiếu trục trặc |

Trang **không cuộn** (`overflow: hidden`). Chuyển slide bằng đổi lớp hiển thị, không dùng
hiệu ứng trượt nặng. Tôn trọng `prefers-reduced-motion`. Phím Tab có trạng thái focus nhìn thấy được.

---

## 9. Đã dựng thử và xác nhận chạy

Bản dựng thử 3 hướng tại
`<scratchpad>/huong-thiet-ke.html` đã chứng minh:

- Kỹ thuật nhúng 6 font base64 chạy đúng — file 199.349 B, 0 placeholder còn sót
- Dấu tiếng Việt hiển thị đủ ở cả ba font
- Khung 16:9 1600×900 thu nhỏ bằng `transform: scale()` giữ nguyên bố cục

Kỹ thuật này áp thẳng vào bản dựng thật.

---

## 10. Ngoài phạm vi

- Sửa nội dung slide — chữ lấy nguyên từ `trinh-bay-ban-lanh-dao.md`. Nếu phát hiện nội dung
  cần sửa thì sửa file Markdown trước, rồi mới dựng lại.
- Lời thoại, ghi chú vận hành, phương án co giãn 20/35 phút (R1 — ở lại Markdown)
- Điền nội dung cho T1, T2, T3
- Xuất file `.pptx`
- Ảnh chụp màn hình HUB/Airflow nhúng vào slide — nếu sau này muốn, thêm placeholder ảnh mới

---

## 11. Tiêu chí hoàn thành

1. Mở `trinh-bay-ban-lanh-dao.html` bằng trình duyệt, **ngắt mạng**, vẫn hiển thị đúng font
   và đủ dấu tiếng Việt.
2. Đủ **18 slide**, đúng thứ tự, chữ khớp mục "Nội dung lên slide" của tài liệu Markdown.
3. Đúng **5 slide nền tối** (1, 2, 10, 14, 18); 13 slide còn lại nền sáng.
4. Không có lời thoại, ghi chú vận hành hay thời lượng nào lọt vào HTML.
5. Bốn ô chờ điền T1, T2, T6, T3 hiện rõ với viền đứt.
6. Phím `→` `←` `Home` `End` `F` hoạt động; trang không cuộn được.
7. `Ctrl+P` ra PDF, mỗi slide một trang ngang, không vỡ bố cục.
8. Bố cục không đổi khi thay đổi kích thước cửa sổ (kiểm ở 1366×768 và 1920×1080).
9. Chạy lại `build-slides.py` cho ra file giống hệt (không còn placeholder nào).
