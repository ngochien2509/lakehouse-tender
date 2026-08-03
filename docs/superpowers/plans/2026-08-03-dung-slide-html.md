# Bộ slide HTML 16:9 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng bộ slide HTML 16:9 tự chứa (18 slide) từ nội dung `docs/bao-cao/trinh-bay-ban-lanh-dao.md`, chạy offline trong phòng họp.

**Architecture:** Ba file. `slides.src.html` là nguồn người sửa được, dùng placeholder `__FONT_*__` / `__IMG_*__` thay cho base64. `build-slides.py` đọc nguồn, nhúng base64, ghi ra `trinh-bay-ban-lanh-dao.html` — bản mang đi họp. Xây theo thứ tự: đường ống build trước (bộ khung đi được), rồi khung trình chiếu, rồi hệ token, rồi nội dung theo từng nhóm bố cục.

**Tech Stack:** HTML + CSS thuần + ~60 dòng JavaScript (điều hướng bàn phím). Python 3 chuẩn (`base64`, `pathlib`) cho build script. Không thư viện ngoài, không CDN.

**Nguồn sự thật:** [`docs/superpowers/specs/2026-08-03-slide-html-16-9-design.md`](../specs/2026-08-03-slide-html-16-9-design.md). Khi plan và spec mâu thuẫn, **spec thắng**.

**Nội dung chữ:** [`docs/bao-cao/trinh-bay-ban-lanh-dao.md`](../../bao-cao/trinh-bay-ban-lanh-dao.md), mục "Nội dung lên slide" của mỗi slide. **Không tự viết lại chữ.**

---

## Sai lệch có chủ đích so với spec

Spec §6 khai **3 ô chờ điền** (T1, T2, T3). Khi rà nội dung 18 slide phát hiện slide 6 cần
**ảnh chụp trang `04_keyword` của Rulebook** (`docs/bao-cao/trinh-bay-ban-lanh-dao.md`,
mục "Số liệu / hình" của slide 6) — ảnh này chủ đồ án chưa có.

⟹ Thêm **ô T6** ở slide 6, xử lý y hệt T2 (viền đứt, class `.todo`). Tổng thành **4 ô** trong HTML.
Cập nhật spec §6 ở Task 8.

---

## File Structure

| File | Trách nhiệm | Ước lượng |
|---|---|---|
| `docs/bao-cao/build-slides.py` | Đọc nguồn → nhúng base64 font/ảnh → ghi bản dùng thật. Tự kiểm không còn placeholder. | ~55 dòng |
| `docs/bao-cao/slides.src.html` | Toàn bộ HTML + CSS + JS của bộ slide, dùng placeholder. **Người sửa nội dung sửa file này.** | ~700 dòng |
| `docs/bao-cao/trinh-bay-ban-lanh-dao.html` | Bản dùng thật, tự chứa. Sinh ra từ 2 file trên — **không sửa tay.** | ~400 KB |

Một file nguồn duy nhất là đúng: bộ slide phải đọc tuần tự khi sửa nội dung, tách CSS ra file
riêng sẽ làm bản dùng thật cần ghép nhiều nguồn mà không được lợi gì.

---

## Ràng buộc bất biến (áp cho MỌI task)

### RB1 — Token màu, khai trên `:root`

```css
:root{
  --paper:#F2F3EF; --ink:#141C27; --ink-mute:#5A6478;
  --accent:#0B4FD9; --warm:#B8690A; --rule:rgba(20,28,39,.14);
  --dark:#0A101E; --dark-ink:#E8EDF7; --dark-mute:#9FB0CC;
  --dark-accent:#41C0F2; --dark-warm:#F5B31A; --dark-rule:rgba(232,237,247,.16);
}
```

Slide sáng dùng `--paper/--ink/--accent/--warm/--rule`; slide tối dùng bộ `--dark-*`.
**KHÔNG** dùng `prefers-color-scheme` — bộ slide cố ý cam kết một thế giới thị giác (spec §4.1).

### RB2 — Ba font, nhúng base64, đúng `unicode-range`

| Biến | File nguồn (trong `frontend/.next/static/media/`) |
|---|---|
| `__FONT_SG_LATIN__` | `0c89a48fa5027cee-s.p.2cyn07wtgehh0.woff2` |
| `__FONT_SG_VN__` | `32687112bd2dd8db-s.p.1gepa_7fcx9fm.woff2` |
| `__FONT_IN_LATIN__` | `83afe278b6a6bb3c-s.p.2bn3s6zvc0dyp.woff2` |
| `__FONT_IN_VN__` | `2bbe8d2671613f1f-s.p.0k62hbripvv8p.woff2` |
| `__FONT_JB_LATIN__` | `70bc3e132a0a741e-s.p.3t6q91iet4nsy.woff2` |
| `__FONT_JB_VN__` | `89b21bb081cb7469-s.p.1fby2rem9ngyr.woff2` |

`unicode-range` cho subset **latin**:
`U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215`

`unicode-range` cho subset **vietnamese**:
`U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01B0,U+1EA0-1EF9,U+20AB`

Đặt `font-display:block` — thà chờ còn hơn nháy chữ hệ thống rồi đổi giữa lúc trình bày.

### RB3 — MỘT ảnh nhúng duy nhất

| Biến | File | Kích thước |
|---|---|---|
| `__IMG_LOGO_WHITE__` | `frontend/public/brand/logo-ngang-white.png` | 18.181 B |

Chỉ dùng trên slide tối (1 và 18).

⛔ **Không nhúng `wordmark.png`** — nó nặng **3,5 MB**, làm file đích phồng lên 4,9 MB.
⛔ **Không nhúng bất kỳ file nào khác trong `frontend/public/media/`** — phần lớn từ 1 tới 4 MB.

`build-slides.py` có chốt chặn `MAX_BYTES = 800_000`: file đích vượt ngưỡng thì thoát mã 1.

### RB4 — Năm slide nền tối, mười ba slide nền sáng

Tối: **1, 2, 10, 14, 18**. Sáng: **3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15, 16, 17**.

### RB5 — Cấm đưa vào HTML

Lời thoại gợi ý · ghi chú vận hành (⚠️) · thời lượng · phương án co giãn · bảng điều cấm nói ·
mọi thứ trong phần đầu tài liệu Markdown. HTML **chỉ** chứa mục "Nội dung lên slide".

### RB6 — Bốn ô chờ điền

| Ô | Slide | Chữ trong ô |
|---|---|---|
| T1 | 4 | `ĐIỀN SỐ ĐO THẬT — làm thủ công mất bao lâu / bao nhiêu người` |
| T2 | 3 | `ĐẶT ẢNH CHỤP BOQ THẬT — 2–3 ảnh, chọn ảnh lộn xộn rõ nhất` |
| T6 | 6 | `ĐẶT ẢNH CHỤP BẢNG LUẬT — trang 04_keyword của Rulebook` |
| T3 | 12 | `CHỜ ĐỒNG ĐỘI BÀN GIAO NỘI DUNG BIM` |

Tất cả mang class `.todo`.

---

## Task 1: Đường ống build (bộ khung đi được)

**Files:**
- Create: `docs/bao-cao/build-slides.py`
- Create: `docs/bao-cao/slides.src.html` (bản tối thiểu, chỉ để chứng minh đường ống)

- [ ] **Step 1: Viết `build-slides.py`**

```python
# -*- coding: utf-8 -*-
"""build-slides.py — nhung font + anh base64 vao slides.src.html.

Chay:  python docs/bao-cao/build-slides.py
Ra  :  docs/bao-cao/trinh-bay-ban-lanh-dao.html  (tu chua, chay offline)
"""
import base64
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent                      # goc repo
MEDIA = ROOT / "frontend" / ".next" / "static" / "media"
SRC = HERE / "slides.src.html"
OUT = HERE / "trinh-bay-ban-lanh-dao.html"

ASSETS = {
    "__FONT_SG_LATIN__": (MEDIA / "0c89a48fa5027cee-s.p.2cyn07wtgehh0.woff2", "font/woff2"),
    "__FONT_SG_VN__":    (MEDIA / "32687112bd2dd8db-s.p.1gepa_7fcx9fm.woff2", "font/woff2"),
    "__FONT_IN_LATIN__": (MEDIA / "83afe278b6a6bb3c-s.p.2bn3s6zvc0dyp.woff2", "font/woff2"),
    "__FONT_IN_VN__":    (MEDIA / "2bbe8d2671613f1f-s.p.0k62hbripvv8p.woff2", "font/woff2"),
    "__FONT_JB_LATIN__": (MEDIA / "70bc3e132a0a741e-s.p.3t6q91iet4nsy.woff2", "font/woff2"),
    "__FONT_JB_VN__":    (MEDIA / "89b21bb081cb7469-s.p.1fby2rem9ngyr.woff2", "font/woff2"),
    "__IMG_LOGO_WHITE__": (ROOT / "frontend/public/brand/logo-ngang-white.png", "image/png"),
}

# Ngan phinh file: ban mang di hop phai nhe. Nguong 800 KB la co y - font
# chiem ~181 KB, logo ~24 KB, con lai la HTML/CSS/JS.
MAX_BYTES = 800_000


def main():
    thieu = [str(p) for p, _ in ASSETS.values() if not p.exists()]
    if thieu:
        sys.exit("*** thieu file:\n  " + "\n  ".join(thieu))

    html = SRC.read_text(encoding="utf-8")
    for key, (path, mime) in ASSETS.items():
        if key not in html:
            sys.exit(f"*** placeholder {key} khong co trong {SRC.name}")
        b64 = base64.b64encode(path.read_bytes()).decode()
        html = html.replace(key, b64)
        print(f"  {key:22s} {path.stat().st_size:8,d} B -> {len(b64):9,d} b64")

    con_lai = re.findall(r"__[A-Z0-9_]+__", html)
    if con_lai:
        sys.exit(f"*** con placeholder chua thay: {sorted(set(con_lai))}")

    OUT.write_text(html, encoding="utf-8", newline="\n")
    kich_thuoc = OUT.stat().st_size
    n_slide = html.count('class="slide')
    print(f"\n[OK] {OUT}  ({kich_thuoc:,d} B · {n_slide} slide)")
    if kich_thuoc > MAX_BYTES:
        sys.exit(f"*** file {kich_thuoc:,d} B vuot nguong {MAX_BYTES:,d} B "
                 f"— kiem lai anh nhung, dung nhet anh nhieu MB vao")


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Viết `slides.src.html` bản tối thiểu**

Chỉ đủ để chứng minh đường ống — sẽ bị thay hoàn toàn ở Task 2.

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Bộ khung — kiểm đường ống</title>
<style>
@font-face{font-family:SG;src:url(data:font/woff2;base64,__FONT_SG_LATIN__)format("woff2");font-weight:300 700;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215;font-display:block}
@font-face{font-family:SG;src:url(data:font/woff2;base64,__FONT_SG_VN__)format("woff2");font-weight:300 700;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01B0,U+1EA0-1EF9,U+20AB;font-display:block}
@font-face{font-family:IN;src:url(data:font/woff2;base64,__FONT_IN_LATIN__)format("woff2");font-weight:100 900;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215;font-display:block}
@font-face{font-family:IN;src:url(data:font/woff2;base64,__FONT_IN_VN__)format("woff2");font-weight:100 900;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01B0,U+1EA0-1EF9,U+20AB;font-display:block}
@font-face{font-family:JB;src:url(data:font/woff2;base64,__FONT_JB_LATIN__)format("woff2");font-weight:100 800;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215;font-display:block}
@font-face{font-family:JB;src:url(data:font/woff2;base64,__FONT_JB_VN__)format("woff2");font-weight:100 800;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01B0,U+1EA0-1EF9,U+20AB;font-display:block}
body{font-family:IN;padding:40px}
h1{font-family:SG}
code{font-family:JB}
</style>
</head>
<body>
<h1>Kiểm đường ống — Đầy đủ dấu tiếng Việt</h1>
<p>Đường ống hoạt động: Ệ Ộ Ữ Ỹ Ự Ằ Đ ữ ị ẩ ợ — <code>397.404 ô · lệch 0</code></p>
<img src="data:image/png;base64,__IMG_LOGO_WHITE__" alt="logo" style="background:#0A101E;padding:16px;width:280px">
</body>
</html>
```

- [ ] **Step 3: Chạy build, kỳ vọng THÀNH CÔNG**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py
```
Kỳ vọng: in 7 dòng asset, kết bằng `[OK] ...trinh-bay-ban-lanh-dao.html (... B · 0 slide)`.
`0 slide` là đúng ở bước này — chưa có slide nào.

- [ ] **Step 4: Kiểm build script BẮT được lỗi**

Tạm đổi `__FONT_SG_VN__` trong `slides.src.html` thành `__FONT_SG_SAI__`, chạy lại:

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py; echo "exit=$?"
```
Kỳ vọng: `*** placeholder __FONT_SG_VN__ khong co trong slides.src.html` và `exit=1`.
**Sửa lại tên đúng** rồi chạy lại Step 3 cho PASS.

- [ ] **Step 5: Mở bằng trình duyệt, kiểm dấu tiếng Việt**

```bash
cd "d:/lakehouse-tender" && powershell -c "Start-Process 'docs\bao-cao\trinh-bay-ban-lanh-dao.html'"
```
Kỳ vọng: dòng `Ệ Ộ Ữ Ỹ Ự Ằ Đ ữ ị ẩ ợ` hiện đủ dấu, **không** ô vuông; logo hiện trên nền đen.

- [ ] **Step 6: Thêm `.gitignore` cho bản build? KHÔNG**

Bản dùng thật **có commit** — đó là thứ mang đi họp. Xác nhận không có rule nào chặn:

```bash
cd "d:/lakehouse-tender" && git check-ignore -v docs/bao-cao/trinh-bay-ban-lanh-dao.html; echo "exit=$? (1 = khong bi ignore, dung)"
```

- [ ] **Step 7: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/build-slides.py docs/bao-cao/slides.src.html docs/bao-cao/trinh-bay-ban-lanh-dao.html && git commit -m "feat: duong ong build slide - nhung font + anh base64

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Khung trình chiếu

**Files:**
- Modify: `docs/bao-cao/slides.src.html` (thay toàn bộ `<body>` và phần CSS sau `@font-face`)

Mục tiêu: sân khấu 1600×900 co theo cửa sổ, điều hướng bàn phím, thanh tiến độ, CSS in.
Dùng **2 slide giả** để kiểm; nội dung thật vào từ Task 4.

- [ ] **Step 1: Thay phần CSS khung (đặt NGAY SAU khối `@font-face`)**

```css
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;background:#1b1f27}
body{font-family:IN,system-ui,sans-serif}

/* san khau 1600x900 co theo cua so, can giua */
#stage{position:fixed;left:50%;top:50%;width:1600px;height:900px;
       transform:translate(-50%,-50%) scale(var(--k,1));transform-origin:center center}
.slide{position:absolute;inset:0;display:none;overflow:hidden}
.slide.on{display:block}

/* thanh tien do */
#bar{position:fixed;left:0;bottom:0;height:3px;background:var(--accent);
     width:0;transition:width .25s ease;z-index:9}
@media (prefers-reduced-motion:reduce){#bar{transition:none}}

/* trang thai focus nhin thay duoc */
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}

/* in ra PDF: moi slide 1 trang ngang */
@page{size:1600px 900px;margin:0}
@media print{
  html,body{overflow:visible;background:#fff}
  #stage{position:static;transform:none;width:auto;height:auto}
  #bar{display:none}
  .slide{position:relative;display:block!important;width:1600px;height:900px;
         page-break-after:always;break-after:page}
}
```

- [ ] **Step 2: Thay `<body>` bằng khung + 2 slide giả**

```html
<body>
<div id="stage">
  <section class="slide dark on"><div style="padding:120px;color:#E8EDF7;font-family:SG;font-size:64px">Slide giả 1 — nền tối</div></section>
  <section class="slide light"><div style="padding:120px;color:#141C27;font-family:SG;font-size:64px">Slide giả 2 — nền sáng</div></section>
</div>
<div id="bar"></div>
<script>
(function(){
  var s = [].slice.call(document.querySelectorAll('.slide')), i = 0;
  function fit(){
    document.documentElement.style.setProperty('--k',
      Math.min(innerWidth/1600, innerHeight/900).toFixed(4));
  }
  function show(n){
    i = Math.max(0, Math.min(s.length-1, n));
    s.forEach(function(el,k){ el.classList.toggle('on', k===i); });
    document.getElementById('bar').style.width = ((i+1)/s.length*100)+'%';
    location.hash = i+1;
  }
  addEventListener('resize', fit);
  addEventListener('keydown', function(e){
    var k = e.key;
    if(k==='ArrowRight'||k===' '||k==='PageDown'){ e.preventDefault(); show(i+1); }
    else if(k==='ArrowLeft'||k==='PageUp'){ e.preventDefault(); show(i-1); }
    else if(k==='Home'){ e.preventDefault(); show(0); }
    else if(k==='End'){ e.preventDefault(); show(s.length-1); }
    else if(k==='f'||k==='F'){ e.preventDefault();
      if(document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen(); }
  });
  addEventListener('click', function(){ show(i+1); });
  fit();
  show(Math.max(0, (parseInt(location.hash.slice(1),10)||1) - 1));
})();
</script>
</body>
```

- [ ] **Step 3: Build và mở**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py && powershell -c "Start-Process 'docs\bao-cao\trinh-bay-ban-lanh-dao.html'"
```
Kỳ vọng: in `2 slide`.

- [ ] **Step 4: Kiểm bằng tay trên trình duyệt — 6 việc**

| Việc | Kỳ vọng |
|---|---|
| Bấm `→` rồi `←` | Đổi qua lại 2 slide giả |
| Bấm `Home` / `End` | Về slide 1 / tới slide 2 |
| Bấm `F` | Vào toàn màn hình; bấm lại thoát |
| Kéo nhỏ cửa sổ còn ~1000px | Slide co lại **nguyên tỷ lệ**, không vỡ chữ, không có thanh cuộn |
| Lăn chuột | **Không** cuộn được |
| `Ctrl+P` | Xem trước in: 2 trang, mỗi trang 1 slide, khổ ngang |

Ghi lại việc nào fail; sửa rồi kiểm lại trước khi commit.

- [ ] **Step 5: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: khung trinh chieu 16:9 - dieu huong ban phim, thanh tien do, CSS in

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Hệ token + hai template nền

**Files:**
- Modify: `docs/bao-cao/slides.src.html` (thêm CSS; giữ 2 slide giả)

- [ ] **Step 1: Thêm token màu + kiểu chữ (đặt TRƯỚC CSS khung của Task 2)**

```css
:root{
  --paper:#F2F3EF; --ink:#141C27; --ink-mute:#5A6478;
  --accent:#0B4FD9; --warm:#B8690A; --rule:rgba(20,28,39,.14);
  --dark:#0A101E; --dark-ink:#E8EDF7; --dark-mute:#9FB0CC;
  --dark-accent:#41C0F2; --dark-warm:#F5B31A; --dark-rule:rgba(232,237,247,.16);
}
.num,.mono{font-family:JB;font-variant-numeric:tabular-nums}
h1,h2,h3,.h{font-family:SG;letter-spacing:-.025em;text-wrap:balance}
```

- [ ] **Step 2: Thêm template nền SÁNG**

```css
.light{background:var(--paper);color:var(--ink)}
.light .grid{position:absolute;inset:38px;pointer-events:none;
  background-image:linear-gradient(rgba(20,28,39,.055) 1px,transparent 1px),
                   linear-gradient(90deg,rgba(20,28,39,.055) 1px,transparent 1px);
  background-size:60px 60px}
.light .frame{position:absolute;inset:38px;border:1.5px solid var(--rule);pointer-events:none}
.light .body{position:absolute;inset:38px;padding:62px 72px 132px;display:flex;flex-direction:column}
.light .eyebrow{font-family:JB;font-size:20px;letter-spacing:.24em;color:var(--accent);
  font-weight:700;margin-bottom:24px}
.light .h{font-size:58px;font-weight:700;line-height:1.1;max-width:20ch}

/* khung ten goc phai duoi */
.light .tblock{position:absolute;right:38px;bottom:38px;background:var(--paper);
  border-left:1.5px solid var(--rule);border-top:1.5px solid var(--rule);
  padding:16px 26px 16px 30px;display:flex;gap:34px;align-items:flex-end}
.tb-l{font-family:JB;font-size:15px;letter-spacing:.14em;color:var(--ink-mute);text-transform:uppercase}
.tb-n{font-family:JB;font-size:34px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
```

- [ ] **Step 3: Thêm template nền TỐI**

```css
.dark{background:var(--dark);color:var(--dark-ink)}
.dark .glow{position:absolute;width:1000px;height:1000px;left:50%;top:-380px;
  transform:translateX(-50%);pointer-events:none;
  background:radial-gradient(circle,rgba(11,79,217,.34),transparent 60%);filter:blur(24px)}
.dark .body{position:absolute;inset:0;padding:0 120px;display:flex;flex-direction:column;
  justify-content:center;align-items:center;text-align:center}
.dark .eyebrow{font-family:JB;font-size:19px;letter-spacing:.3em;color:var(--dark-accent);
  font-weight:700;margin-bottom:34px}
.dark .h{font-size:72px;font-weight:700;line-height:1.16;max-width:20ch}
.dark .rule{width:120px;height:3px;background:var(--dark-warm);margin:44px 0 34px}
.dark .sub{display:flex;gap:46px;font-size:24px;color:var(--dark-mute)}
```

- [ ] **Step 4: Thêm ô chờ điền**

```css
.todo{border:2px dashed var(--warm);background:rgba(184,105,10,.06);
  color:var(--warm);font-family:JB;font-size:22px;font-weight:700;
  letter-spacing:.12em;text-transform:uppercase;line-height:1.5;
  padding:34px 38px;display:flex;align-items:center;justify-content:center;text-align:center}
.dark .todo{border-color:var(--dark-warm);background:rgba(245,179,26,.08);color:var(--dark-warm)}
```

- [ ] **Step 5: Đổi 2 slide giả sang dùng template thật**

```html
<section class="slide dark on">
  <div class="glow"></div>
  <div class="body">
    <p class="eyebrow">KIỂM TEMPLATE TỐI</p>
    <p class="h">Đủ dấu tiếng Việt — Ệ Ộ Ữ Ỹ Ự Đ</p>
    <div class="rule"></div>
    <div class="sub"><span>Một</span><span>Hai</span><span>Ba</span></div>
  </div>
</section>
<section class="slide light">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">KIỂM TEMPLATE SÁNG</p>
    <p class="h">Khung tên góc phải dưới phải hiện</p>
    <div class="todo" style="margin-top:40px">Ô chờ điền mẫu — viền đứt phải thấy rõ</div>
  </div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">02</p></div>
    <div><p class="tb-l">Phần 1 · Bài toán</p><p class="tb-n">·</p></div>
  </div>
</section>
```

- [ ] **Step 6: Build + kiểm mắt**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py && powershell -c "Start-Process 'docs\bao-cao\trinh-bay-ban-lanh-dao.html'"
```

Kỳ vọng: slide 1 nền xanh-đen có quầng sáng, chữ căn giữa, gạch vàng; slide 2 nền giấy có
lưới mờ + khung viền + khung tên góc phải dưới + ô viền đứt cam.

- [ ] **Step 7: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: he token mau + 2 template nen sang/toi + o cho dien

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Năm slide nền tối (1, 2, 10, 14, 18)

**Files:**
- Modify: `docs/bao-cao/slides.src.html` (thay 2 slide giả bằng slide thật)

- [ ] **Step 1: Slide 1 — Bìa**

```html
<section class="slide dark on" id="s1">
  <div class="glow"></div>
  <div class="body">
    <img src="data:image/png;base64,__IMG_LOGO_WHITE__" alt="Newtecons" style="width:300px;margin-bottom:56px">
    <p class="h" style="font-size:78px">HUB Tra cứu Đơn giá Đấu thầu</p>
    <div class="rule"></div>
    <p style="font-size:28px;color:var(--dark-mute)">[Tên người trình bày] · [Bộ phận]</p>
    <p class="mono" style="font-size:19px;letter-spacing:.24em;color:var(--dark-accent);margin-top:56px">
      TỔNG KẾT KHOÁ DATA ENGINEER · NEWTECONS × MINDX · 2026</p>
  </div>
</section>
```

> `[Tên người trình bày] · [Bộ phận]` giữ nguyên dạng ngoặc vuông — chủ đồ án tự điền,
> đây KHÔNG phải ô `.todo` vì không cần khung cảnh báo.

- [ ] **Step 2: Slide 2 — Câu hỏi mở**

```html
<section class="slide dark" id="s2">
  <div class="glow"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 1 · BÀI TOÁN</p>
    <p class="h">Dự án nhà ở cao tầng sắp tới ở miền Nam — mình nên chào khoảng bao nhiêu triệu/m²?</p>
    <div class="rule"></div>
    <div class="sub">
      <span>Hỏi người đã từng làm</span>
      <span>Chờ tìm lại hồ sơ cũ</span>
      <span>Tin vào con số họ nhớ</span>
    </div>
  </div>
</section>
```

- [ ] **Step 3: Slide 10, 14, 18**

Ba slide còn lại dùng đúng cấu trúc Step 2 (`.dark` → `.glow` → `.body` → `.eyebrow` +
`.h` [+ `.rule` + `.sub`]). Nội dung:

| id | eyebrow | h | Phần dưới |
|---|---|---|---|
| `s10` | `PHẦN 3 · GIÁ TRỊ` | Câu hỏi mở đầu buổi hôm nay, giờ trả lời trong vài giây. | `.rule` + `.sub` một mục: `Chuyển sang màn hình thật` |
| `s14` | `PHẦN 3 · GIÁ TRỊ` | Số trên màn hình vừa được cập nhật trong lúc em đang nói. | `.rule` + `.sub` một mục: `Đó là ý nghĩa thật của chữ "tự động"` |
| `s18` | *(bỏ eyebrow)* | Em không phát minh hệ mã này. Em lấy cách chúng ta vốn đã nhìn công trình, và dạy cho máy hiểu. | Logo trắng 240px dưới câu chốt, `margin-top:64px` |

Slide 18 dùng `font-size:64px` cho `.h` (câu dài hơn) và **không** có `.eyebrow`.

- [ ] **Step 4: Build + kiểm**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py
```
Kỳ vọng: `5 slide`.

Mở trình duyệt, bấm `→` 4 lần: 5 slide tối hiện đúng thứ tự, chữ không tràn khung, dấu tiếng Việt đủ.

- [ ] **Step 5: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: 5 slide nen toi (1, 2, 10, 14, 18)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Bố cục bảng — slide 5, 15, 16

**Files:**
- Modify: `docs/bao-cao/slides.src.html`

- [ ] **Step 1: Thêm CSS bảng**

```css
.light table{width:100%;border-collapse:collapse;margin-top:30px;font-size:24px}
.light th{font-family:JB;font-size:16px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--ink-mute);text-align:left;padding:0 0 12px;
  border-bottom:1.5px solid rgba(20,28,39,.24);font-weight:700}
.light td{padding:15px 0;border-bottom:1px solid rgba(20,28,39,.1);vertical-align:baseline}
.light td.k{font-family:JB;font-weight:700;color:var(--accent);width:72px;font-size:26px;
  font-variant-numeric:tabular-nums}
.light td.r{font-weight:600;text-align:right}
.light .mute{color:var(--ink-mute)}
```

- [ ] **Step 2: Slide 5 — Hệ mã 5 trục (mẫu chuẩn của bố cục bảng)**

```html
<section class="slide light" id="s5">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 2 · GIẢI PHÁP</p>
    <p class="h">Dạy máy nhìn công trình như người làm mô hình nhìn</p>
    <table>
      <tr><th>Trục</th><th>Ví dụ mã</th><th>Tương ứng trong mô hình</th></tr>
      <tr><td class="k">1</td><td class="mute">Kết cấu · Hoàn thiện · Nội thất · Hạ tầng · Cảnh quan</td><td class="r">Bộ môn</td></tr>
      <tr><td class="k">2</td><td class="mute">Khối / phân khu</td><td class="r">Phân khu mô hình</td></tr>
      <tr><td class="k">3</td><td class="mute">Ngầm · Đế · Thân · Mái · Vỏ</td><td class="r">Phân vùng cao độ</td></tr>
      <tr><td class="k">4</td><td class="mute">Cọc · Móng · Cột · Sàn · Tường xây</td><td class="r">Loại cấu kiện</td></tr>
      <tr><td class="k">5</td><td class="mute">Bê tông · Cốt thép · Ván khuôn · Thép hình</td><td class="r">Vật liệu</td></tr>
    </table>
  </div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">05</p></div>
    <div><p class="tb-l">76 mã · 5 trục</p><p class="tb-n">CN</p></div>
  </div>
</section>
```

- [ ] **Step 3: Slide 15 và 16**

Dùng đúng cấu trúc Step 2. Nội dung:

**`s15`** — eyebrow `PHẦN 4 · CON NGƯỜI`, h `Khoá học đã cho em cái gì`, khung tên
`Slide 15` + `15 bảng · 10 bước · 48 kiểm`. Bảng 2 cột `TRƯỚC` / `SAU`, **không** dùng `td.k`:

| TRƯỚC | SAU |
|---|---|
| Hiểu cấu kiện và cách phân loại công trình | Dựng được đường đi của dữ liệu từ nguồn tới màn hình |
| Đọc được hồ sơ, biết chỗ nào là chỗ nào | Biết cách kiểm chứng để tin được con số |
| Dừng lại ở những file Excel rời rạc | Biết tự động hoá việc lặp đi lặp lại |

**`s16`** — eyebrow `PHẦN 4 · CON NGƯỜI`, h `Vì sao việc này cần người có cả hai`, khung tên
`Slide 16` + `397.404 ô`. Bảng 3 cột, **không** dùng `td.k`, cỡ chữ `font-size:21px`
(nội dung dài hơn slide 5):

| Chỉ giỏi dữ liệu | Chỉ giỏi chuyên môn | Có cả hai |
|---|---|---|
| Nhìn thấy cột và dòng, không biết "Bill 3" là phần nào của công trình | Gán đúng, nhưng bằng tay và mỗi người một kiểu | Viết được luật, vì hiểu công trình |
| Không biết cọc khoan nhồi khác cọc ép ở đâu → gán theo mặt chữ, sai mà không biết sai | Không lặp lại được cho dự án sau | Dựng được đường đi để chạy tự động |
| Dựng được chuỗi xử lý, nhưng số ra không dùng được | Không kiểm chứng nổi gần bốn trăm nghìn ô | Tự kiểm chứng được kết quả của chính mình |

Cột 3 của `s16` dùng `class="r"`; cột 3 của `s15` dùng `class="r"`.

- [ ] **Step 4: Build + kiểm chữ không tràn**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py
```
Kỳ vọng: `8 slide`. Mở trình duyệt, xem slide 16 — **bảng 3 cột chữ dài nhất**. Nếu tràn
xuống khung tên thì giảm `font-size` bảng đó xuống `19px`.

- [ ] **Step 5: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: bo cuc bang + slide 5, 15, 16

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Bố cục danh sách — slide 3, 6, 8, 9, 11, 13, 17

**Files:**
- Modify: `docs/bao-cao/slides.src.html`

- [ ] **Step 1: Thêm CSS danh sách + khối số**

```css
.light .list{margin-top:34px;display:flex;flex-direction:column;gap:20px;font-size:27px;max-width:34ch}
.light .list span{display:flex;gap:18px;align-items:baseline}
.light .list i{width:9px;height:9px;background:var(--warm);border-radius:50%;flex:none;
  font-style:normal;transform:translateY(-4px)}
.light .list .n{font-family:JB;color:var(--accent);font-weight:700;flex:none;
  font-variant-numeric:tabular-nums}
.light .cols{display:flex;gap:56px;align-items:flex-start}
.light .figs{margin-left:auto;display:flex;flex-direction:column;gap:26px;text-align:right}
.light .fig{font-family:JB;font-size:52px;font-weight:700;color:var(--accent);line-height:1;
  font-variant-numeric:tabular-nums}
.light .fig-l{font-size:17px;color:var(--ink-mute);margin-top:6px}
```

- [ ] **Step 2: Slide 8 — mẫu chuẩn của bố cục danh sách**

```html
<section class="slide light" id="s8">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 2 · GIẢI PHÁP</p>
    <p class="h">Vì sao tin được con số này</p>
    <div class="cols">
      <div class="list">
        <span><span class="n">1</span>Đối chiếu từng ô với bộ số chuẩn đã kiểm tay</span>
        <span><span class="n">2</span>48 phép kiểm tự động chạy xen giữa các bước</span>
        <span><span class="n">3</span>Cổng chặn — không đạt thì dừng, không xuất số</span>
      </div>
      <div class="figs">
        <div><p class="fig">397.404</p><p class="fig-l">Ô ĐỐI CHIẾU · LỆCH 0</p></div>
        <div><p class="fig">48/48</p><p class="fig-l">PHÉP KIỂM ĐẠT</p></div>
      </div>
    </div>
  </div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">08</p></div>
    <div><p class="tb-l">Σ 3.487.539.341.531 đồng</p><p class="tb-n">·</p></div>
  </div>
</section>
```

- [ ] **Step 3: Sáu slide còn lại**

Dùng đúng cấu trúc Step 2. Gạch đầu dòng không đánh số dùng `<i></i>` thay `<span class="n">`.

| id | eyebrow | h | Danh sách | Khối số (`.figs`) | Khung tên phải |
|---|---|---|---|---|---|
| `s3` | PHẦN 1 · BÀI TOÁN | Vì sao khó — không phải vì ai lười | Mỗi bộ hồ sơ một cách trình bày · Tiếng Anh và tiếng Việt lẫn lộn trong cùng một cột · Tiêu đề gõ sai chính tả, viết tắt tuỳ người · Có trang ẩn bên trong chứa dự án khác | **Thay bằng ô `.todo` T2** (xem Step 4) | `186.582 ô · 70 trang` |
| `s6` | PHẦN 2 · GIẢI PHÁP | Luật nằm trong bảng, không nằm trong phần mềm | Toàn bộ luật nằm trong một file Excel · Sửa một dòng trong bảng là đổi cách máy gán mã · Không phải sửa phần mềm, không phải chờ ai | **Thay bằng ô `.todo` T6** | `254 luật` |
| `s9` | PHẦN 2 · GIẢI PHÁP | Không phải làm riêng cho 5 bộ hồ sơ này | Đăng ký dự án thứ 6 = 1 dòng khai báo · Chạy lại y nguyên, không sửa gì trong hệ thống · Tổng chi phí mới = tổng cũ + dự án mới, khớp từng đồng | `4.054.575.826.267` / `TỔNG KHI THÊM DỰ ÁN THỨ 6` | `khớp từng đồng` |
| `s11` | PHẦN 3 · GIÁ TRỊ | Dùng cho bộ phận quản lý chi phí | So đơn giá cùng một loại cấu kiện giữa các dự án · Nhìn ra cơ cấu chi phí bất thường so với mặt bằng chung · Có mốc tham chiếu khi duyệt giá dự án mới | `2` / `LOẠI HÌNH: NHÀ Ở CAO TẦNG · CÔNG NGHIỆP` | `Slide 11` |
| `s13` | PHẦN 3 · GIÁ TRỊ | Biến hồ sơ cũ thành tài sản dùng lại được | Kho chung — ai cũng tra được, thay vì phải đi hỏi · Phân quyền theo người — mỗi tài khoản chỉ thấy phần được cấp | `6` / `MÀN HÌNH, PHÂN QUYỀN TỪNG MÀN` | `Slide 13` |
| `s17` | PHẦN 4 · CON NGƯỜI | Giới hạn — và bước tiếp theo | Mới chạy trên 5 bộ hồ sơ mẫu, chưa phải toàn bộ kho công ty · Bộ môn cơ điện chưa thiết kế mã · 2.562 dòng có phân vùng do máy suy đoán, đã đếm và ghi công khai | `2,6%` / `SỐ DÒNG CHƯA CÓ MÃ CƠ ĐIỆN` | `Slide 17` |

`s17` thêm một dòng dưới danh sách, cỡ `26px`, màu `var(--accent)`, đậm:
`Bước tiếp theo: cho bộ phận quản lý chi phí dùng thử trên một dự án đang chào.`

- [ ] **Step 4: Ô chờ điền T2 (slide 3) và T6 (slide 6)**

Đặt vào vị trí `.figs`, chiếm chỗ ảnh:

```html
<div class="todo" style="width:520px;min-height:300px;margin-left:auto">
  ĐẶT ẢNH CHỤP BOQ THẬT<br>2–3 ảnh, chọn ảnh lộn xộn rõ nhất
</div>
```

Slide 6 dùng y hệt, đổi chữ thành `ĐẶT ẢNH CHỤP BẢNG LUẬT<br>trang 04_keyword của Rulebook`.

- [ ] **Step 5: Build + kiểm**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py && grep -o 'class="todo' docs/bao-cao/trinh-bay-ban-lanh-dao.html | wc -l
```
Kỳ vọng: `15 slide` và `2` ô todo (T2, T6 — T1 và T3 vào ở Task 7).

- [ ] **Step 6: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: bo cuc danh sach + 7 slide (3, 6, 8, 9, 11, 13, 17) + o cho dien T2, T6

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Ba bố cục còn lại — slide 7, 4, 12

**Files:**
- Modify: `docs/bao-cao/slides.src.html`

- [ ] **Step 1: CSS sơ đồ, hai khối, chờ điền toàn slide**

```css
/* so do 5 o (slide 7) */
.light .flow{margin-top:56px;display:flex;align-items:stretch;gap:0}
.light .flow .box{flex:1;border:1.5px solid var(--rule);background:rgba(255,255,255,.55);
  padding:30px 22px;font-size:23px;font-weight:600;line-height:1.35;display:flex;
  align-items:center;justify-content:center;text-align:center;min-height:180px}
.light .flow .arw{display:flex;align-items:center;padding:0 14px;color:var(--accent);
  font-size:34px;font-weight:700}

/* hai khoi (slide 4) */
.light .duo{margin-top:44px;display:grid;grid-template-columns:1fr 1fr;gap:48px}
.light .duo section{border-top:3px solid var(--accent);padding-top:26px}
.light .duo h3{font-family:JB;font-size:18px;letter-spacing:.16em;text-transform:uppercase;
  color:var(--accent);font-weight:700;margin-bottom:20px}
.light .duo p{font-size:26px;line-height:1.45}

/* cho dien toan slide (slide 12) */
.light .todo-full{position:absolute;inset:110px 110px 150px;font-size:30px}
```

- [ ] **Step 2: Slide 7 — sơ đồ luồng**

```html
<section class="slide light" id="s7">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 2 · GIẢI PHÁP</p>
    <p class="h">Một cú bấm, từ hồ sơ trên mạng nội bộ tới màn hình</p>
    <div class="flow">
      <div class="box">Hồ sơ trên<br>mạng nội bộ</div><div class="arw">→</div>
      <div class="box">Đọc &amp;<br>làm sạch</div><div class="arw">→</div>
      <div class="box">Gán mã<br>tự động</div><div class="arw">→</div>
      <div class="box">Kiểm<br>chất lượng</div><div class="arw">→</div>
      <div class="box">Màn hình<br>tra cứu</div>
    </div>
  </div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">07</p></div>
    <div><p class="tb-l">Bước tự động</p><p class="tb-n">10</p></div>
  </div>
</section>
```

- [ ] **Step 3: Slide 4 — hai khối**

```html
<section class="slide light" id="s4">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 1 · BÀI TOÁN</p>
    <p class="h">Cái giá của việc làm tay</p>
    <div class="duo">
      <section>
        <h3>Chậm</h3>
        <div class="todo" style="min-height:170px">ĐIỀN SỐ ĐO THẬT<br>làm thủ công mất bao lâu / bao nhiêu người</div>
      </section>
      <section>
        <h3>Không so sánh được</h3>
        <p>Cùng một công tác, hai dự án ghi hai kiểu — không cộng được, không đối chiếu được, không rút ra mặt bằng giá.</p>
      </section>
    </div>
  </div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">04</p></div>
    <div><p class="tb-l">Dòng công tác</p><p class="tb-n">10.458</p></div>
  </div>
</section>
```

- [ ] **Step 4: Slide 12 — chờ điền toàn slide**

```html
<section class="slide light" id="s12">
  <div class="grid"></div><div class="frame"></div>
  <div class="body">
    <p class="eyebrow">PHẦN 3 · GIÁ TRỊ</p>
    <p class="h">Nối với dữ liệu mô hình</p>
  </div>
  <div class="todo todo-full">CHỜ ĐỒNG ĐỘI BÀN GIAO NỘI DUNG BIM<br><br>
    Nếu tới ngày trình bày vẫn chưa có → bỏ slide này</div>
  <div class="tblock">
    <div><p class="tb-l">Slide</p><p class="tb-n">12</p></div>
    <div><p class="tb-l">Chờ bàn giao</p><p class="tb-n">·</p></div>
  </div>
</section>
```

- [ ] **Step 5: Sắp lại thứ tự 18 slide trong DOM**

Thứ tự trong `<div id="stage">` phải là `s1 … s18` **theo đúng số**. JS điều hướng chạy theo
thứ tự DOM, không theo id.

```bash
cd "d:/lakehouse-tender" && grep -oE 'id="s[0-9]+"' docs/bao-cao/slides.src.html | sed 's/[^0-9]//g' | tr '\n' ' '
```
Kỳ vọng: `1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18`

- [ ] **Step 6: Build + kiểm**

```bash
cd "d:/lakehouse-tender" && python docs/bao-cao/build-slides.py && grep -o 'class="todo' docs/bao-cao/trinh-bay-ban-lanh-dao.html | wc -l
```
Kỳ vọng: `18 slide` và `4` ô todo.

- [ ] **Step 7: Commit**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ && git commit -m "feat: so do luong, hai khoi, cho dien - slide 7, 4, 12 (du 18 slide)

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Soát cuối theo tiêu chí spec

**Files:**
- Modify: `docs/bao-cao/slides.src.html` (sửa lỗi tìm được)
- Modify: `docs/superpowers/specs/2026-08-03-slide-html-16-9-design.md` (cập nhật 3 ô → 4 ô)

- [ ] **Step 1: Soát máy — 6 phép**

```bash
cd "d:/lakehouse-tender" && H=docs/bao-cao/trinh-bay-ban-lanh-dao.html && \
echo "slide      : $(grep -o 'class=\"slide' $H | wc -l)/18" && \
echo "toi        : $(grep -o 'class=\"slide dark' $H | wc -l)/5" && \
echo "sang       : $(grep -o 'class=\"slide light' $H | wc -l)/13" && \
echo "o cho dien : $(grep -o 'class=\"todo' $H | wc -l)/4" && \
echo "placeholder: $(grep -oE '__[A-Z0-9_]+__' $H | wc -l) (phai = 0)" && \
echo "kich thuoc : $(stat -c%s $H) B"
```

Kỳ vọng: `18/18` · `5/5` · `13/13` · `4/4` · `0` · dưới `800000` B (chốt chặn của build script).

> Lưu ý: slide 1 mang `class="slide dark on"` — mẫu `class="slide dark` vẫn khớp.

- [ ] **Step 2: Soát rò rỉ nội dung cấm (RB5)**

```bash
cd "d:/lakehouse-tender" && grep -inE 'Lời thoại|Thời lượng|Ghi chú vận hành|Thông điệp chính|Nội dung lên slide|Số liệu / hình|✂️|⚠️|CHỜ ĐIỀN —' docs/bao-cao/trinh-bay-ban-lanh-dao.html
```
Kỳ vọng: **không dòng nào**. Có dòng nào là lỡ chép nhầm từ Markdown sang — xoá.

> **KHÔNG** thêm `giây` vào mẫu tìm: slide 10 có câu hợp lệ *"giờ trả lời trong vài giây"*.
> Chỉ `Thời lượng` mới là dấu hiệu chép nhầm.
> `CHỜ ĐIỀN —` có gạch ngang để không bắt nhầm ô todo slide 12 (`CHỜ ĐỒNG ĐỘI BÀN GIAO`).

- [ ] **Step 3: Kiểm mắt trên trình duyệt — 8 việc**

```bash
cd "d:/lakehouse-tender" && powershell -c "Start-Process 'docs\bao-cao\trinh-bay-ban-lanh-dao.html'"
```

| # | Việc | Kỳ vọng |
|---|---|---|
| 1 | Bấm `→` từ đầu tới cuối | 18 slide, đúng thứ tự, không slide nào trống |
| 2 | Slide 1, 2, 10, 14, 18 | Nền tối |
| 3 | Slide còn lại | Nền sáng, có khung tên góc phải dưới đúng số |
| 4 | Mọi slide | Chữ **không tràn** ra ngoài khung, không đè khung tên |
| 5 | Dấu tiếng Việt | Đủ ở mọi slide, không ô vuông |
| 6 | Cửa sổ 1366×768 rồi 1920×1080 | Bố cục giống hệt, chỉ đổi kích thước |
| 7 | `F` toàn màn hình | Vào/ra được |
| 8 | `Ctrl+P` | 18 trang ngang, mỗi trang 1 slide |

- [ ] **Step 4: Kiểm chạy offline**

Ngắt Wi-Fi, `Ctrl+Shift+R` tải lại. Kỳ vọng: font vẫn đúng, dấu tiếng Việt vẫn đủ.
Nếu chữ đổi sang font hệ thống → có `@font-face` nào đó còn trỏ ra ngoài, phải sửa.

- [ ] **Step 5: Cập nhật spec — 3 ô thành 4 ô**

Trong `docs/superpowers/specs/2026-08-03-slide-html-16-9-design.md` §6, thêm dòng vào bảng:

```markdown
| T6 | 6 | `ĐẶT ẢNH CHỤP BẢNG LUẬT — trang 04_keyword của Rulebook` |
```

Sửa câu mở §6 từ `Ba ô` thành `Bốn ô`, và §11 tiêu chí 5 từ `Ba ô chờ điền T1, T2, T3`
thành `Bốn ô chờ điền T1, T2, T6, T3`.

- [ ] **Step 6: Commit cuối**

```bash
cd "d:/lakehouse-tender" && git add docs/bao-cao/ docs/superpowers/specs/2026-08-03-slide-html-16-9-design.md && git commit -m "feat: soat cuoi bo slide - 18 slide, 5 toi/13 sang, 4 o cho dien

Da kiem: khong ro ri loi thoai/thoi luong vao HTML, chay offline dung font,
bo cuc khong doi giua 1366x768 va 1920x1080, Ctrl+P ra 18 trang ngang.
Cap nhat spec §6: 3 o -> 4 o (them T6 anh bang luat slide 6).

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>"
```

---

## Tiêu chí hoàn thành (đối chiếu §11 của spec)

| # | Tiêu chí spec | Kiểm bằng |
|---|---|---|
| 1 | Offline vẫn đúng font + dấu tiếng Việt | Task 8 Step 4 |
| 2 | Đủ 18 slide, chữ khớp Markdown | Task 8 Step 1 + Step 3 việc 1 |
| 3 | Đúng 5 slide tối / 13 sáng | Task 8 Step 1 |
| 4 | Không lọt lời thoại / ghi chú / thời lượng | Task 8 Step 2 |
| 5 | Ô chờ điền hiện rõ viền đứt | Task 8 Step 1 (đếm 4) + Step 3 |
| 6 | Phím điều hướng chạy, trang không cuộn | Task 2 Step 4 + Task 8 Step 3 việc 7 |
| 7 | `Ctrl+P` ra PDF trang ngang | Task 8 Step 3 việc 8 |
| 8 | Bố cục không đổi khi resize | Task 8 Step 3 việc 6 |
| 9 | Chạy lại build cho kết quả sạch | Task 1 Step 3 + Task 8 Step 1 (0 placeholder) |
