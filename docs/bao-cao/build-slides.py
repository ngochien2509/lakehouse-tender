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
