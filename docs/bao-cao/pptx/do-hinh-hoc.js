// do-hinh-hoc.js — do TUNG element cua 17 slide bang Edge headless.
// Khac ban dau: chu duoc gom thanh KHOI (block) gom nhieu RUN, va diem NGAT DONG
// duoc do that tu trinh duyet -> PowerPoint khong phai tu ngat, nen khong bao gio lech.
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const SRC  = 'file:///d:/lakehouse-tender/docs/bao-cao/trinh-bay-tong-ket-lop.html';

(async () => {
  const b = await puppeteer.launch({
    executablePath: EDGE, headless: 'new',
    args: ['--allow-file-access-from-files', '--font-render-hinting=none'],
  });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await pg.goto(SRC, { waitUntil: 'networkidle0' });
  await pg.evaluate(() => document.fonts.ready);

  const data = await pg.evaluate(() => {
    const st0 = document.getElementById('stage');
    st0.style.transform = 'none'; st0.style.left = '0'; st0.style.top = '0'; st0.style.margin = '0';
    const px = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

    function boxStyle(cs) {
      return {
        bg: cs.backgroundColor, bgi: cs.backgroundImage, radius: cs.borderRadius,
        bw: [px(cs.borderTopWidth), px(cs.borderRightWidth), px(cs.borderBottomWidth), px(cs.borderLeftWidth)],
        bc: [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor],
        bs: cs.borderTopStyle, shadow: cs.boxShadow, transform: cs.transform,
        bgClip: cs.webkitBackgroundClip || cs.backgroundClip,
        op: px(cs.opacity), pad: [px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom), px(cs.paddingLeft)],
      };
    }
    function runStyle(cs) {
      return {
        fs: px(cs.fontSize), fw: cs.fontWeight, color: cs.color,
        ls: cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing),
        tt: cs.textTransform,
        bgClip: cs.webkitBackgroundClip || cs.backgroundClip, bgi: cs.backgroundImage,
        tShadow: cs.textShadow,
      };
    }
    function pseudo(el, which) {
      const cs = getComputedStyle(el, which);
      if (!cs || cs.content === 'none' || cs.content === 'normal') return null;
      return { pos: cs.position, left: cs.left, right: cs.right, top: cs.top, bottom: cs.bottom,
               w: cs.width, h: cs.height, bg: cs.backgroundColor, bgi: cs.backgroundImage,
               shadow: cs.boxShadow, radius: cs.borderRadius };
    }

    const INLINE = new Set(['SPAN','EM','STRONG','B','I','S','SUB','SUP','BR','A','SMALL','CODE']);
    const isInlineChild = c => INLINE.has(c.tagName) || getComputedStyle(c).display.startsWith('inline');
    const hasText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());

    // Khoi chu: gom moi run + ngat dong THAT do tu trinh duyet
    // do dong cho MOT text node roi nam truc tiep trong container flex/grid
    function loneText(el, node) {
      const rng = document.createRange();
      const st = runStyle(getComputedStyle(el));
      const lines = []; let cur = []; let lastTop = null; let buf = '';
      for (let i = 0; i < node.length; i++) {
        rng.setStart(node, i); rng.setEnd(node, i + 1);
        const r = rng.getClientRects()[0];
        if (r && r.width > 0) {
          if (lastTop === null) lastTop = r.top;
          else if (r.top - lastTop > 1.5) { if (buf) cur.push({ t: buf, st }); buf = '';
                                            lines.push(cur); cur = []; lastTop = r.top; }
        }
        buf += node.textContent[i];
      }
      if (buf) cur.push({ t: buf, st });
      lines.push(cur);
      return lines.map(rs => rs.map(r => ({ t: r.t.replace(/\s+/g, ' ').trim(), st: r.st }))
                              .filter(r => r.t !== ''))
                  .filter(rs => rs.length);
    }

    function textBlock(el) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      const rng = document.createRange();
      const lines = [];           // [[{t,st},...], ...]
      let cur = [];               // run cua dong hien tai
      let lastTop = null;
      const push = (t, st) => { if (t) cur.push({ t, st }); };

      const walkNode = (node) => {
        for (const n of node.childNodes) {
          if (n.nodeType === 3) {
            const st = runStyle(getComputedStyle(n.parentElement));
            let buf = '';
            for (let i = 0; i < n.length; i++) {
              rng.setStart(n, i); rng.setEnd(n, i + 1);
              const r = rng.getClientRects()[0];
              if (r && r.width > 0) {
                if (lastTop === null) lastTop = r.top;
                else if (r.top - lastTop > 1.5) {          // sang dong moi
                  push(buf, st); buf = '';
                  lines.push(cur); cur = [];
                  lastTop = r.top;
                }
              }
              buf += n.textContent[i];
            }
            push(buf, st);
          } else if (n.tagName === 'BR') {
            lines.push(cur); cur = []; lastTop = null;      // ngat dong tuong minh
          } else {
            walkNode(n);
          }
        }
      };
      walkNode(el);
      lines.push(cur);
      // gom khoang trang thua giong cach trinh duyet lam
      return lines.map(rs => rs
          .map(r => ({ t: r.t.replace(/\s+/g, ' '), st: r.st }))
          .filter((r, i, a) => r.t !== '' || (i > 0 && i < a.length - 1)))
        .map((rs, li, all) => {
          if (rs.length) { rs[0] = { ...rs[0], t: rs[0].t.replace(/^ /, '') };
                           rs[rs.length-1] = { ...rs[rs.length-1], t: rs[rs.length-1].t.replace(/ $/, '') }; }
          return rs;
        })
        .filter(rs => rs.some(r => r.t !== ''));
    }

    const out = [];
    const slides = [...document.querySelectorAll('.slide')];
    slides.forEach((sl, si) => {
      slides.forEach(x => x.classList.remove('on'));
      sl.classList.add('on');
      sl.style.animation = 'none';
      const base = sl.getBoundingClientRect();
      const els = [];
      let i = 0;

      const walk = (el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none') return;
        const r = el.getBoundingClientRect();
        const kids = [...el.children];
        const inlineOnly = kids.length === 0 || kids.every(isInlineChild);
        // flex/grid dat con theo bo cuc rieng -> KHONG gom thanh mot khoi chu
        const isLayout = /^(flex|grid|inline-flex|inline-grid)$/.test(cs.display);
        const isTextBlock = inlineOnly && !isLayout &&
                            (hasText(el) || (kids.length && el.textContent.trim()));

        els.push({
          i: i++, tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className : ''),
          rect: [+(r.x - base.x).toFixed(2), +(r.y - base.y).toFixed(2), +r.width.toFixed(2), +r.height.toFixed(2)],
          box: boxStyle(cs),
          para: isTextBlock ? {
            align: cs.textAlign, lh: cs.lineHeight === 'normal' ? null : px(cs.lineHeight),
            ws: cs.whiteSpace, lines: textBlock(el),
          } : null,
          before: pseudo(el, '::before'),
          after: pseudo(el, '::after'),
        });
        if (!isTextBlock) {
          // text node nam TRUC TIEP trong flex/grid -> tu no la mot khoi chu
          const rng2 = document.createRange();
          for (const nd of el.childNodes) {
            if (nd.nodeType !== 3 || !nd.textContent.trim()) continue;
            rng2.selectNodeContents(nd);
            const rr = rng2.getBoundingClientRect();
            if (rr.width <= 0) continue;
            const cs2 = getComputedStyle(el);
            els.push({
              i: i++, tag: 'textnode', cls: (typeof el.className === 'string' ? el.className : ''),
              rect: [+(rr.x - base.x).toFixed(2), +(rr.y - base.y).toFixed(2),
                     +rr.width.toFixed(2), +rr.height.toFixed(2)],
              box: { bg: 'rgba(0,0,0,0)', bgi: 'none', radius: '0px', bw: [0,0,0,0],
                     bc: ['','','',''], bs: 'none', shadow: 'none', transform: 'none',
                     op: 1, pad: [0,0,0,0] },
              para: { align: 'left', lh: cs2.lineHeight === 'normal' ? null : px(cs2.lineHeight),
                      ws: cs2.whiteSpace, lines: loneText(el, nd) },
              before: null, after: null,
            });
          }
          kids.forEach(walk);
        }
      };
      [...sl.children].forEach(walk);

      out.push({ slide: si + 1, id: sl.id,
                 kind: sl.classList.contains('hero') ? 'hero' : 'pg',
                 box: boxStyle(getComputedStyle(sl)), els });
    });
    return out;
  });

  fs.writeFileSync('geometry.json', JSON.stringify(data, null, 1), 'utf8');
  const tot = data.reduce((a, s) => a + s.els.length, 0);
  const tb  = data.reduce((a, s) => a + s.els.filter(e => e.para).length, 0);
  const ln  = data.reduce((a, s) => a + s.els.reduce((x, e) => x + (e.para ? e.para.lines.length : 0), 0), 0);
  console.log(`  ${data.length} slide · ${tot} element · ${tb} khoi chu · ${ln} dong (da do ngat dong that)`);
  console.log(`  -> geometry.json (${(fs.statSync('geometry.json').size / 1024).toFixed(0)} KB)`);
  await b.close();
})().catch(e => { console.error('LOI:', e.message); process.exit(1); });
