# -*- coding: utf-8 -*-
"""dung-pptx.py — doc geometry.json roi dung file .pptx 16 slide.

Nguyen tac:
  - Moi element sinh mot shape GOC cua PowerPoint (khong anh chup slide).
  - Chu: mot khoi = mot TextBox; moi DONG da do san tu trinh duyet = mot doan;
    chu inline (<em>/<b>/<strong>) = cac RUN trong cung doan.
    => TAT word-wrap, PowerPoint khong bao gio tu ngat lai -> khong lech dong.
  - Gradient tuyen tinh / toa tron, bong do co mau, chu to gradient: XML tho.

Chay: python dung-pptx.py       Ra: trinh-bay-tong-ket-lop.pptx
"""
import json, math, re, os
from lxml import etree
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from PIL import Image, ImageDraw

W_PX, H_PX = 1600, 900
EMU_PX, PT_PX = 7620, 0.6      # 1600px -> 13.333in (960pt)
FONT = 'Space Grotesk'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'

def emu(px): return int(round(px * EMU_PX))
def pt100(px): return int(round(px * PT_PX * 100))
def sub(parent, tag, **kw):
    e = etree.SubElement(parent, f'{{{A}}}{tag}')
    for k, v in kw.items(): e.set(k, str(v))
    return e

# ───────────────── mau & gradient ─────────────────
def parse_color(s):
    if not s: return None
    m = re.match(r'rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.%]+))?\s*\)', s)
    if not m: return None
    r, g, b = (int(round(float(m.group(i)))) for i in (1, 2, 3))
    a = m.group(4)
    al = 1.0 if a is None else (float(a[:-1]) / 100 if a.endswith('%') else float(a))
    return None if al <= 0.004 else (f'{r:02X}{g:02X}{b:02X}', al)

def split_top(s):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch == '(': d += 1
        elif ch == ')': d -= 1
        if ch == ',' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    if cur.strip(): out.append(cur)
    return [x.strip() for x in out]

def parse_gradient(bgi):
    m = re.match(r'(linear|radial)-gradient\((.*)\)$', (bgi or '').strip(), re.S)
    if not m: return None
    kind, parts = m.group(1), split_top(m.group(2))
    angle, cx, cy, head = 180.0, 0.5, 0.5, 0
    if kind == 'linear':
        a0 = parts[0]
        if a0.endswith('deg'): angle = float(a0[:-3]); head = 1
        elif a0.startswith('to '): head = 1
    else:
        if 'rgb' not in parts[0]:
            head = 1
            at = re.search(r'at\s+([-\d.]+)%\s+([-\d.]+)%', parts[0])
            if at: cx, cy = float(at.group(1)) / 100, float(at.group(2)) / 100
    stops = []
    for p in parts[head:]:
        cm = re.match(r'(rgba?\([^)]*\))\s*([\d.]+)?%?', p)
        if not cm: continue
        stops.append([float(cm.group(2)) / 100 if cm.group(2) else None, parse_color(cm.group(1))])
    if len(stops) < 2: return None
    n = len(stops)
    for i, s in enumerate(stops):
        if s[0] is None: s[0] = i / (n - 1)
    return {'kind': kind, 'angle': angle, 'cx': cx, 'cy': cy, 'stops': stops}

def parse_shadow(s):
    if not s or s == 'none': return None
    first = split_top(s)[0]
    cm = re.search(r'rgba?\([^)]*\)', first)
    if not cm: return None
    col = parse_color(cm.group(0))
    nums = [float(x) for x in re.findall(r'(-?[\d.]+)px', first)]
    if not col or len(nums) < 3: return None
    return {'dx': nums[0], 'dy': nums[1],
            'blur': max(nums[2] + (nums[3] if len(nums) > 3 else 0), 0), 'color': col}

def clr(hexv, alpha=1.0):
    c = etree.Element(f'{{{A}}}srgbClr'); c.set('val', hexv)
    if alpha < 0.999: sub(c, 'alpha', val=int(round(alpha * 100000)))
    return c

def grad_xml(g):
    gf = etree.Element(f'{{{A}}}gradFill'); gf.set('rotWithShape', '1')
    gs = sub(gf, 'gsLst')
    # Toa tron: OOXML di tu MEP (pos 0) vao TAM (pos 100000) -> dao chieu so voi CSS
    stops = list(reversed([[1 - p, c] for p, c in g['stops']])) if g['kind'] == 'radial' else g['stops']
    for pos, col in stops:
        s = sub(gs, 'gs', pos=int(round(max(0, min(1, pos)) * 100000)))
        s.append(clr(*(col if col else ('FFFFFF', 0))))
    if g['kind'] == 'linear':
        sub(gf, 'lin', ang=int(round(((g['angle'] - 90) % 360) * 60000)), scaled=0)
    else:
        p = sub(gf, 'path', path='circle')
        cx, cy = max(0.0, min(1.0, g['cx'])), max(0.0, min(1.0, g['cy']))
        sub(p, 'fillToRect', l=int(cx * 100000), t=int(cy * 100000),
            r=int((1 - cx) * 100000), b=int((1 - cy) * 100000))
    return gf

def set_fill(sp, *, solid=None, grad=None):
    spPr = sp._element.spPr
    for t in ('solidFill', 'gradFill', 'noFill', 'blipFill', 'pattFill'):
        for o in spPr.findall(f'{{{A}}}{t}'): spPr.remove(o)
    new = grad_xml(grad) if grad else (
        (lambda f: (f.append(clr(*solid)), f)[1])(etree.Element(f'{{{A}}}solidFill')) if solid
        else etree.Element(f'{{{A}}}noFill'))
    ln = spPr.find(f'{{{A}}}ln')
    (ln.addprevious(new) if ln is not None else spPr.append(new))

def set_shadow(sp, sh):
    spPr = sp._element.spPr
    for o in spPr.findall(f'{{{A}}}effectLst'): spPr.remove(o)
    lst = sub(spPr, 'effectLst')
    if not sh: return
    d, ang = math.hypot(sh['dx'], sh['dy']), math.degrees(math.atan2(sh['dy'], sh['dx'])) % 360
    o = sub(lst, 'outerShdw', blurRad=emu(sh['blur']), dist=emu(d),
            dir=int(round(ang * 60000)), rotWithShape=0)
    o.append(clr(*sh['color']))

def set_line(sp, box):
    w, col, style = box['bw'][0], parse_color(box['bc'][0]), box['bs']
    if not w or not col or style == 'none':
        sp.line.fill.background(); return
    sp.line.width = Emu(emu(w))
    ln = sp.line._get_or_add_ln()
    for t in ('solidFill', 'noFill'):
        for o in ln.findall(f'{{{A}}}{t}'): ln.remove(o)
    f = etree.Element(f'{{{A}}}solidFill'); f.append(clr(*col)); ln.insert(0, f)
    if style == 'dashed': sub(ln, 'prstDash', val='dash')

# ───────────────── luoi cham (PNG alpha, nung san phan mo dan) ─────────────────
def make_mesh(path, kind):
    if os.path.exists(path): return
    S = 2; w, h = W_PX * S, H_PX * S
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    col = (255, 255, 255) if kind == 'hero' else (11, 79, 217)
    base = 0.42 if kind == 'hero' else 0.60
    for y in range(0, h, 26 * S):
        for x in range(0, w, 26 * S):
            d.ellipse([x, y, x + S, y + S], fill=col + (255,))
    cx, cy = (0.84 * w, 0.0) if kind == 'hero' else (1.00 * w, 0.0)
    rx, ry = (1.08 * w, 0.88 * h) if kind == 'hero' else (0.58 * w, 0.52 * h)
    stop = 0.66 if kind == 'hero' else 0.76
    px = img.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0: continue
            t = math.hypot((x - cx) / rx, (y - cy) / ry)
            f = 1.0 if t <= .04 else (0.0 if t >= stop else 1 - (t - .04) / (stop - .04))
            r, g, b, _ = px[x, y]; px[x, y] = (r, g, b, int(255 * base * f))
    img.save(path)

# ───────────────── shape ─────────────────
def add_rect(slide, r, *, solid=None, grad=None, radius=0, rot=0):
    shp = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
        Emu(emu(r[0])), Emu(emu(r[1])), Emu(max(emu(r[2]), 1)), Emu(max(emu(r[3]), 1)))
    if radius: shp.adjustments[0] = min(0.5, radius / max(min(r[2], r[3]), 1))
    set_fill(shp, solid=solid, grad=grad)
    shp.line.fill.background(); shp.shadow.inherit = False
    if rot: shp.rotation = rot
    return shp

def add_text(slide, e):
    box, para, r = e['box'], e['para'], e['rect']
    pt_, pr, pb, pl = box['pad']; bt, br_, bb, bl = box['bw']
    # noi long 6px moi ben de chenh lech metric khong bao gio cat chu
    x = r[0] + pl + bl - 6; y = r[1] + pt_ + bt - 3
    w = max(r[2] - pl - pr - bl - br_ + 12, 10); h = max(r[3] - pt_ - pb - bt - bb + 6, 10)
    tb = slide.shapes.add_textbox(Emu(emu(x)), Emu(emu(y)), Emu(emu(w)), Emu(emu(h)))
    tf = tb.text_frame
    tf.word_wrap = False                      # dong da do san -> cam PowerPoint ngat lai
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    bp = tf._bodyPr
    for t in ('normAutofit', 'spAutoFit'):
        for o in bp.findall(f'{{{A}}}{t}'): bp.remove(o)
    sub(bp, 'noAutofit'); bp.set('anchor', 't'); bp.set('wrap', 'none')

    align = {'center': PP_ALIGN.CENTER, 'right': PP_ALIGN.RIGHT,
             'justify': PP_ALIGN.LEFT}.get(para['align'], PP_ALIGN.LEFT)
    for li, line in enumerate(para['lines']):
        p = tf.paragraphs[0] if li == 0 else tf.add_paragraph()
        p.alignment = align
        if para['lh']:
            pPr = p._p.get_or_add_pPr()
            ls = etree.Element(f'{{{A}}}lnSpc'); sub(ls, 'spcPts', val=pt100(para['lh']))
            pPr.insert(0, ls)
        for rn in line:
            if not rn['t']: continue
            st = rn['st']
            run = p.add_run(); run.text = rn['t']
            run.font.size = Pt(round(st['fs'] * PT_PX, 1))
            run.font.bold = int(st['fw']) >= 600
            run.font.name = FONT                       # them <a:latin>
            rPr = run._r.get_or_add_rPr()
            if st['ls']: rPr.set('spc', str(pt100(st['ls'])))
            if st['tt'] == 'uppercase': rPr.set('cap', 'all')
            # THU TU CON CUA rPr: fill -> effectLst -> latin. Chen len dau.
            gt = parse_gradient(st['bgi']) if st['bgClip'] == 'text' else None
            fill = grad_xml(gt) if gt else None
            if fill is None:
                c = parse_color(st['color'])
                if c:
                    fill = etree.Element(f'{{{A}}}solidFill'); fill.append(clr(*c))
            if fill is not None: rPr.insert(0, fill)
            ts = parse_shadow(st['tShadow'])
            if ts:
                lst = etree.Element(f'{{{A}}}effectLst')
                d = math.hypot(ts['dx'], ts['dy'])
                ang = math.degrees(math.atan2(ts['dy'], ts['dx'])) % 360
                o = sub(lst, 'outerShdw', blurRad=emu(ts['blur']), dist=emu(d),
                        dir=int(round(ang * 60000)))
                o.append(clr(*ts['color']))
                rPr.insert(1 if fill is not None else 0, lst)
    return tb

def pseudo_rect(pr, ps):
    f = lambda v: (float(v[:-2]) if isinstance(v, str) and v.endswith('px') else None)
    x0, y0, w0, h0 = pr
    L, R, T, B, W, H = f(ps['left']), f(ps['right']), f(ps['top']), f(ps['bottom']), f(ps['w']), f(ps['h'])
    if W is None and L is not None and R is not None: W = w0 - L - R
    if H is None and T is not None and B is not None: H = h0 - T - B
    if W is None or H is None: return None
    X = x0 + (L if L is not None else (w0 - R - W if R is not None else 0))
    Y = y0 + (T if T is not None else (h0 - B - H if B is not None else 0))
    return [X, Y, W, H]

def radius_of(box):
    m = re.match(r'([\d.]+)px', box['radius'] or '')
    return float(m.group(1)) if m else 0

def build():
    data = json.load(open('geometry.json', encoding='utf-8'))
    os.makedirs('assets', exist_ok=True)
    for k in ('hero', 'pg'): make_mesh(f'assets/mesh-{k}.png', k)

    prs = Presentation()
    prs.slide_width, prs.slide_height = Emu(emu(W_PX)), Emu(emu(H_PX))
    blank = prs.slide_layouts[6]
    n = 0
    for s in data:
        sl = prs.slides.add_slide(blank)
        g, c = parse_gradient(s['box']['bgi']), parse_color(s['box']['bg'])
        add_rect(sl, [0, 0, W_PX, H_PX], grad=g, solid=None if g else (c or ('FFFFFF', 1))); n += 1

        for e in s['els']:
            box, r, cls = e['box'], e['rect'], (e['cls'] or '')
            if r[2] <= 0 or r[3] <= 0: continue

            if 'mesh' in cls.split():
                sl.shapes.add_picture(f'assets/mesh-{s["kind"]}.png', Emu(emu(r[0])), Emu(emu(r[1])),
                                      Emu(emu(r[2])), Emu(emu(r[3]))); n += 1; continue

            # element to gradient vao CHU thi nen cua no khong duoc ve thanh hinh
            if box.get('bgClip') == 'text':
                gg, cc = None, None
            else:
                gg, cc = parse_gradient(box['bgi']), parse_color(box['bg'])
            has_border = any(w > 0 for w in box['bw']) and box['bs'] != 'none'
            if gg or cc or has_border:
                rot = 0
                m = re.match(r'matrix\(([-\d.]+),\s*([-\d.]+)', box['transform'] or '')
                if m: rot = round(math.degrees(math.atan2(float(m.group(2)), float(m.group(1)))), 2)
                shp = add_rect(sl, r, grad=gg, solid=None if gg else cc,
                               radius=radius_of(box), rot=rot)
                set_line(shp, box); set_shadow(shp, parse_shadow(box['shadow'])); n += 1

            for key in ('before', 'after'):
                ps = e[key]
                if not ps: continue
                prr = pseudo_rect(r, ps)
                if not prr or prr[2] <= 0 or prr[3] <= 0: continue
                pg_, pc = parse_gradient(ps['bgi']), parse_color(ps['bg'])
                if not (pg_ or pc): continue
                shp = add_rect(sl, prr, grad=pg_, solid=None if pg_ else pc,
                               radius=radius_of({'radius': ps['radius']}))
                set_shadow(shp, parse_shadow(ps['shadow'])); n += 1

            if e['para'] and any(any(x['t'] for x in l) for l in e['para']['lines']):
                add_text(sl, e); n += 1

    prs.save('trinh-bay-tong-ket-lop.pptx')
    print(f'  [OK] {len(data)} slide · {n} shape · '
          f'{os.path.getsize("trinh-bay-tong-ket-lop.pptx"):,} B')

if __name__ == '__main__':
    build()
