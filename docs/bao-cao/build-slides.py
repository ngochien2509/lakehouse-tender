# -*- coding: utf-8 -*-
"""build-slides.py — nhung font + anh base64 vao file nguon slide.

Chay:
    python docs/bao-cao/build-slides.py                # bo Ban lanh dao (mac dinh)
    python docs/bao-cao/build-slides.py tong-ket       # bo Tong ket khoa
    python docs/bao-cao/build-slides.py --all          # dung ca hai

Ra: file .html tu chua, mo la chay, khong can mang.
"""
import base64
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent                      # goc repo
MEDIA = ROOT / "frontend" / ".next" / "static" / "media"

# Moi bo slide: ten -> (file nguon, file dich)
DECKS = {
    "ban-lanh-dao": ("slides.src.html",           "trinh-bay-ban-lanh-dao.html"),
    "tong-ket":     ("slides-tong-ket.src.html",  "trinh-bay-tong-ket-lop.html"),
}
MAC_DINH = "ban-lanh-dao"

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


def dung(ten: str) -> int:
    """Dung mot bo slide. Tra ve 0 neu OK, khac 0 neu loi."""
    src_name, out_name = DECKS[ten]
    src, out = HERE / src_name, HERE / out_name

    if not src.exists():
        print(f"*** khong tim thay file nguon {src}")
        return 1

    print(f"\n=== {ten} : {src_name} -> {out_name} ===")
    html = src.read_text(encoding="utf-8")

    khong_dung = []
    for key, (path, _mime) in ASSETS.items():
        if key not in html:
            khong_dung.append(key)
            continue
        if not path.exists():
            print(f"*** thieu file asset: {path}")
            return 1
        b64 = base64.b64encode(path.read_bytes()).decode()
        html = html.replace(key, b64)
        print(f"  {key:22s} {path.stat().st_size:8,d} B -> {len(b64):9,d} b64")

    if khong_dung:
        print(f"  (bo nguon nay khong dung: {', '.join(khong_dung)})")

    # Chot chan: con placeholder nao chua thay = go sai ten bien
    con_lai = re.findall(r"__[A-Z0-9_]+__", html)
    if con_lai:
        print(f"*** con placeholder chua thay: {sorted(set(con_lai))}")
        return 1

    out.write_text(html, encoding="utf-8", newline="\n")
    kich_thuoc = out.stat().st_size
    n_slide = html.count('class="slide')
    # hai bo dung ten lop khac nhau: dark/light (ban-lanh-dao) vs dk/lt (tong-ket)
    n_toi = (html.count('class="slide dark') + html.count('class="slide dk')
             + html.count('class="slide hero'))
    n_sang = (html.count('class="slide light') + html.count('class="slide lt')
              + html.count('class="slide pg'))
    n_todo = html.count('class="todo')
    print(f"[OK] {out.name}  ({kich_thuoc:,d} B · {n_slide} slide "
          f"= {n_toi} toi + {n_sang} sang · {n_todo} o cho anh)")

    if kich_thuoc > MAX_BYTES:
        print(f"*** file {kich_thuoc:,d} B vuot nguong {MAX_BYTES:,d} B "
              f"— kiem lai anh nhung, dung nhet anh nhieu MB vao")
        return 1
    return 0


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else MAC_DINH
    if arg == "--all":
        ten_list = list(DECKS)
    elif arg in DECKS:
        ten_list = [arg]
    else:
        sys.exit(f"*** khong biet bo slide {arg!r}. "
                 f"Chon mot trong: {', '.join(DECKS)} — hoac --all")

    ma = 0
    for ten in ten_list:
        ma |= dung(ten)
    sys.exit(ma)


if __name__ == "__main__":
    main()
