# Chuyển bộ slide HTML → PowerPoint

Sinh ra `../trinh-bay-tong-ket-lop.pptx` từ `../trinh-bay-tong-ket-lop.html`.
Mọi phần tử thành **shape gốc của PowerPoint** — sửa chữ, đổi màu, kéo thả được.
Không có ảnh chụp slide nào (trừ lớp lưới chấm).

## Chạy lại sau khi sửa bộ slide HTML

```bash
cd docs/bao-cao
python build-slides.py tong-ket          # 1. dựng lại HTML từ nguồn

cd pptx
npm i puppeteer-core                     # 2. lần đầu: cài thư viện điều khiển Edge
pip install python-pptx pillow lxml      #    và thư viện dựng pptx

node do-hinh-hoc.js                      # 3. Edge headless đo 16 slide → geometry.json
python dung-pptx.py                      # 4. dựng trinh-bay-tong-ket-lop.pptx
```

Bước 5 — **nhúng font** (bắt buộc, nếu không máy khác mở sẽ sai chữ):

```powershell
$pp = New-Object -ComObject PowerPoint.Application
$d = $pp.Presentations.Open("<đường dẫn>\pptx\trinh-bay-tong-ket-lop.pptx", $false, $false, $false)
$d.SaveAs("<đường dẫn>\trinh-bay-tong-ket-lop.pptx", 24, -1)   # 24 = pptx, -1 = nhúng font
$d.Close(); $pp.Quit()
```

## Vì sao phải để trình duyệt đo

Bố cục dùng flexbox — toạ độ chỉ tồn tại lúc render, không đọc được từ CSS.
`do-hinh-hoc.js` mở bộ slide bằng Edge headless, bật từng slide rồi đo `getBoundingClientRect()`
cho mọi phần tử, **kể cả điểm ngắt dòng thật của từng câu**. Nhờ vậy PowerPoint không phải tự
ngắt dòng, nên không bao giờ lệch so với bản HTML.

## Font

`fonts/` chứa Space Grotesk bản tĩnh Regular + Bold (tách từ font biến thiên của Google Fonts,
giấy phép OFL). Font đã được **nhúng sẵn** trong file `.pptx` nên máy khác mở không cần cài.
Chỉ cần cài vào máy khi muốn **dựng lại** file pptx.
