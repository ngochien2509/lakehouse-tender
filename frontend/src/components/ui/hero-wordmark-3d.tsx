"use client";
import React, { useEffect, useRef } from "react";

/** HeroWordmark3D — intro chữ 3D kiểu Iron-Man suit-up cho wordmark HUB.
 *
 *  Pipeline asset (Higgsfield MCP):
 *    - `src`      : wordmark PNG chrome-blue (nền đen — canvas key đen thành trong suốt)
 *    - `introSrc` : Seedance 2.0 END-FRAME video — mảnh kim loại bay vào LẮP GHÉP
 *                   từng chữ kiểu Transformer/Iron Man, khung cuối khớp đúng `src`
 *                   (phát 1 lần qua <video mix-blend-mode:screen> — đen = vô hình;
 *                   lỗi/chặn autoplay → fallback Phase A JS)
 *    - `videoSrc` : Seedance 2.0 image-to-video loop (nền đen, <video mix-blend screen>)
 *    - `flareSrc` : sprite lens-flare GPT Image 2 (nền đen) — thiếu thì vẽ flare procedural
 *
 *  Timeline canvas:
 *    Phase A : introSrc có → phát video assembly Higgsfield 1 lần; không có →
 *              TỪNG CHỮ CÁI tách từ ảnh bay vào lần lượt như mảnh giáp Iron Man
 *              (flip 3D + roll, 4 lát trượt khớp, overshoot, flash + shockwave + spark).
 *    Phase B : lock-in flash toàn khối + scale settle.
 *    Phase C : video Seedance loop (chrome phản chiếu); định kỳ + click: tia sáng
 *              quét ngang "xuyên" lần lượt qua từng chữ (clip band + sprite additive).
 *    Tilt 3D theo chuột (perspective).
 */
interface HeroWordmark3DProps {
  src: string;
  alt: string;
  /** Video Transformer-assembly phát 1 lần trước loop (Higgsfield Seedance end-frame). */
  introSrc?: string;
  videoSrc?: string;
  flareSrc?: string;
  /** Giây chờ trước khi Phase A bắt đầu — sequencing nhiều wordmark
   *  (NEWTECONS lắp xong rồi HUB mới lắp, yêu cầu user 2026-07-24). */
  startDelay?: number;
  /** aspect-ratio CSS của container — mặc định theo wordmark HUB. */
  aspect?: string;
  className?: string;
}

interface Particle {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  sz: number;
  delay: number;
  fill: string;
}

interface Spark {
  ang: number;
  spd: number;
}

/** Một chữ cái đã tách — bbox trong toạ độ sprite + tham số bay vào riêng. */
interface LetterTile {
  x: number;
  y: number;
  w: number;
  h: number;
  delay: number; // giây — thứ tự xuất hiện (row-major, trái→phải)
  ang: number;   // hướng bay vào
  dist: number;  // quãng bay (theo bề rộng sprite)
  roll: number;  // rad — xoay roll lúc bay
  flipDir: 1 | -1;
  sparks: Spark[];
}

const LETTER_DUR = 0.62;    // giây — thời lượng lắp 1 chữ
const LETTER_STAGGER = 0.1; // giây — cách nhau giữa 2 chữ
const RAY_PERIOD = 5.2;
const RAY_DUR = 1.5;
const MAX_PARTICLES = 4500;
const WORK_WIDTH = 1024;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** ease-out-back — overshoot "clank" khi mảnh giáp khớp vào vị trí. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = t - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

/** Tách chữ cái: chia dòng theo projection hàng (merge khe < 8px cho dấu tiếng Việt),
 *  trong mỗi dòng chia chữ theo projection cột (khe ≥ 5px = ranh giới chữ). */
function segmentLetters(px: Uint8ClampedArray, w: number, h: number): LetterTile[] {
  const rowSum = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = 0; x < w; x += 2) s += px[(y * w + x) * 4 + 3];
    rowSum[y] = s;
  }
  const rowMax = Math.max(...rowSum);
  if (rowMax <= 0) return [];
  const rowOn = (y: number) => rowSum[y] > rowMax * 0.03;

  // Band dòng — gộp khe nhỏ (khoảng cách dấu ↔ thân chữ)
  const bands: Array<{ y0: number; y1: number }> = [];
  let y = 0;
  while (y < h) {
    if (!rowOn(y)) { y++; continue; }
    let y1 = y;
    let gap = 0;
    for (let yy = y + 1; yy < h; yy++) {
      if (rowOn(yy)) { y1 = yy; gap = 0; }
      else if (++gap > 8) break;
    }
    bands.push({ y0: y, y1 });
    y = y1 + gap + 1;
  }
  bands.sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0));
  const rows = bands.slice(0, 2).sort((a, b) => a.y0 - b.y0);

  const letters: LetterTile[] = [];
  for (const band of rows) {
    const colSum = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let yy = band.y0; yy <= band.y1; yy++) s += px[(yy * w + x) * 4 + 3];
      colSum[x] = s;
    }
    const colMax = Math.max(...colSum);
    const colOn = (x: number) => colSum[x] > colMax * 0.025;

    let x = 0;
    while (x < w) {
      if (!colOn(x)) { x++; continue; }
      let x1 = x;
      let gap = 0;
      for (let xx = x + 1; xx < w; xx++) {
        if (colOn(xx)) { x1 = xx; gap = 0; }
        else if (++gap > 5) break; // khe ≥5px = hết một chữ
      }
      if (x1 - x >= 8) {
        // Bó sát y thực của chữ (kèm dấu) trong span
        let ly0 = band.y1, ly1 = band.y0;
        for (let yy = band.y0; yy <= band.y1; yy++) {
          for (let xx = x; xx <= x1; xx += 2) {
            if (px[(yy * w + xx) * 4 + 3] > 50) { if (yy < ly0) ly0 = yy; if (yy > ly1) ly1 = yy; break; }
          }
        }
        letters.push({
          x, y: ly0, w: x1 - x, h: Math.max(1, ly1 - ly0),
          delay: 0, ang: 0, dist: 0, roll: 0, flipDir: 1, sparks: [],
        });
      }
      x = x1 + gap + 1;
    }
  }

  // Thứ tự row-major trái→phải + tham số bay ngẫu nhiên định trước (seed theo index)
  letters.forEach((L, i) => {
    L.delay = 0.15 + i * LETTER_STAGGER;
    L.ang = (i * 2.399963) % (Math.PI * 2); // golden angle — hướng phân tán đều
    L.dist = (0.35 + ((i * 7919) % 100) / 250) * w;
    L.roll = (((i * 104729) % 100) / 100 - 0.5) * 0.9;
    L.flipDir = i % 2 === 0 ? 1 : -1;
    L.sparks = Array.from({ length: 9 }, (_, j) => ({
      ang: (j / 9) * Math.PI * 2 + i,
      spd: 0.6 + ((i * 31 + j * 17) % 10) / 12,
    }));
  });
  return letters;
}

/** Key nền đen của ảnh rời (flare) → alpha theo độ sáng — vẽ được lên canvas
 *  trong suốt mà không lộ hộp đen (ảnh gốc opaque). */
function keyBlackToAlpha(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const cctx = c.getContext("2d");
  if (!cctx) return c;
  cctx.drawImage(img, 0, 0);
  const d = cctx.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = Math.max(px[i], px[i + 1], px[i + 2]);
    px[i + 3] = Math.min(px[i + 3], lum);
  }
  cctx.putImageData(d, 0, 0);
  return c;
}

/** Key nền đen → alpha theo độ sáng; sample hạt bụi + tách chữ cái. */
function buildSprite(img: HTMLImageElement): {
  sprite: HTMLCanvasElement;
  particles: Particle[];
  letters: LetterTile[];
} {
  const w = Math.min(WORK_WIDTH, img.naturalWidth);
  const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
  const sprite = document.createElement("canvas");
  sprite.width = w;
  sprite.height = h;
  const sctx = sprite.getContext("2d", { willReadFrequently: true });
  if (!sctx) return { sprite, particles: [], letters: [] };
  sctx.drawImage(img, 0, 0, w, h);
  const data = sctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = Math.max(px[i], px[i + 1], px[i + 2]);
    px[i + 3] = Math.min(px[i + 3], lum < 16 ? 0 : Math.min(255, lum * 2.2));
  }
  sctx.putImageData(data, 0, 0);

  const particles: Particle[] = [];
  let step = 4;
  for (; step < 14; step++) {
    let count = 0;
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step)
        if (px[(y * w + x) * 4 + 3] > 60) count++;
    if (count <= MAX_PARTICLES) break;
  }
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      if (px[i + 3] <= 60) continue;
      const ang = Math.random() * Math.PI * 2;
      const dist = (0.25 + Math.random() * 0.55) * w;
      particles.push({
        tx: x, ty: y,
        sx: x + Math.cos(ang) * dist,
        sy: y + Math.sin(ang) * dist * 0.7,
        sz: Math.random() * 2 - 1,
        delay: (x / w) * 0.85 + Math.random() * 0.4,
        fill: `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`,
      });
    }
  }
  return { sprite, particles, letters: segmentLetters(px, w, h) };
}

export default function HeroWordmark3D({
  src,
  alt,
  introSrc,
  videoSrc,
  flareSrc,
  startDelay = 0,
  aspect = "2688 / 1520",
  className = "",
}: HeroWordmark3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const introRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const maybeCtx = canvas.getContext("2d");
    if (!maybeCtx) return;
    const ctx = maybeCtx; // alias non-null — narrowing không lan vào function hoisted

    // LUÔN animate — quyết định user 2026-07-23 (Windows bật Reduced Motion làm
    // hero rơi về ảnh tĩnh; đồng bộ EChart ANIMATE + MotionConfig "never").
    const reduced = false;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);

    let sprite: HTMLCanvasElement | null = null;
    let particles: Particle[] = [];
    let letters: LetterTile[] = [];
    // Intro Higgsfield: 'video' phát assembly 1 lần → 'done'; lỗi/chặn → 'js' (Phase A cũ)
    let introMode: "video" | "js" | "done" = introSrc ? "video" : "js";
    let jsAssembleEnd = 2.6; // cập nhật lại sau khi tách chữ
    let assembleEnd = introSrc ? Number.POSITIVE_INFINITY : 2.6;
    let flare: HTMLCanvasElement | null = null; // đã key đen→alpha
    let videoReady = false;
    let raf = 0;
    let start = 0;
    let disposed = false;
    let cssW = 0;
    let cssH = 0;
    let tiltX = 0, tiltY = 0, targetTiltX = 0, targetTiltY = 0;
    let nextRayAt = Number.POSITIVE_INFINITY;
    let rayStart = -1;

    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      const built = buildSprite(img);
      sprite = built.sprite;
      particles = built.particles;
      letters = built.letters;
      if (letters.length >= 5) {
        const last = letters[letters.length - 1];
        jsAssembleEnd = last.delay + LETTER_DUR + 0.3;
      }
      if (introMode !== "video") {
        assembleEnd = jsAssembleEnd;
        nextRayAt = assembleEnd + 0.6; // tia sáng đầu tiên ngay sau lock-in
      }
      if (reduced) renderStatic();
    };
    img.src = src;

    // ── Intro video Transformer-assembly (Higgsfield) — phát 1 lần rồi vào loop ──
    const intro = introRef.current;
    const introFallback = () => {
      if (introMode !== "video") return;
      introMode = "js";
      if (intro) intro.style.opacity = "0"; // ẩn hộp video lỗi/bị chặn
      start = 0; // reset đồng hồ — Phase A JS chạy lại từ giây 0
      assembleEnd = jsAssembleEnd;
      nextRayAt = jsAssembleEnd + 0.6;
    };
    const onIntroEnded = () => {
      if (introMode !== "video") return;
      introMode = "done";
      if (intro) intro.style.opacity = "0"; // nhường chỗ cho video loop
      const t = start ? (performance.now() - start) / 1000 : 0;
      assembleEnd = t; // Phase B lock-in flash nổ ngay khung cuối video
      nextRayAt = t + 0.6;
    };
    if (intro && introSrc && !reduced) {
      intro.addEventListener("ended", onIntroEnded);
      intro.addEventListener("error", introFallback);
      intro.play().catch(introFallback);
    } else if (introSrc) {
      introMode = "js";
      assembleEnd = jsAssembleEnd;
    }

    if (flareSrc) {
      const f = new Image();
      f.onload = () => { flare = keyBlackToAlpha(f); };
      f.src = flareSrc;
    }

    const video = videoRef.current;
    const onCanPlay = () => { videoReady = true; };
    if (video && videoSrc && !reduced) {
      video.addEventListener("canplaythrough", onCanPlay);
      video.play().catch(() => { /* autoplay bị chặn — canvas dùng sprite tĩnh */ });
    }

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cssW = rect.width;
      cssH = rect.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) renderStatic();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    const fitRect = () => {
      if (!sprite) return { x: 0, y: 0, w: cssW, h: cssH };
      const pad = 0.05;
      const availW = cssW * (1 - pad * 2);
      const availH = cssH * (1 - pad * 2);
      const s = Math.min(availW / sprite.width, availH / sprite.height);
      const w = sprite.width * s;
      const h = sprite.height * s;
      return { x: (cssW - w) / 2, y: (cssH - h) / 2, w, h };
    };

    function renderStatic() {
      if (!sprite) return;
      ctx.clearRect(0, 0, cssW, cssH);
      const f = fitRect();
      ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
    }

    /** Vẽ 1 chữ đang bay vào tại tiến độ e (đã ease) — flip 3D + 4 lát trượt khớp. */
    const drawLetterPiece = (
      L: LetterTile, e: number, lp: number,
      f: { x: number; y: number; w: number; h: number }, scale: number,
    ) => {
      if (!sprite) return;
      const pad = 4; // chừa viền glow quanh bbox
      const sx0 = Math.max(0, L.x - pad);
      const sy0 = Math.max(0, L.y - pad);
      const sw = Math.min(sprite.width - sx0, L.w + pad * 2);
      const sh = Math.min(sprite.height - sy0, L.h + pad * 2);
      const cx = f.x + (sx0 + sw / 2) * scale; // tâm đích trên canvas
      const cy = f.y + (sy0 + sh / 2) * scale;
      const dw = sw * scale;
      const dh = sh * scale;

      // Quỹ đạo bay: từ offset (ang, dist) + depth to→nhỏ, flip quanh trục Y (scaleX=cos)
      const off = (1 - e) * L.dist * scale;
      const ox = Math.cos(L.ang) * off;
      const oy = Math.sin(L.ang) * off * 0.6;
      const depth = 1 + (1 - e) * 1.8;
      const flip = Math.cos((1 - e) * Math.PI * L.flipDir); // 1 nửa vòng flip → về 1
      const alpha = clamp01(0.15 + 0.85 * lp);

      const drawAt = (gx: number, gy: number, ga: number, gd: number, gf: number) => {
        ctx.save();
        ctx.translate(cx + gx, cy + gy);
        ctx.rotate(L.roll * (1 - e));
        ctx.scale(gd * Math.max(0.08, Math.abs(gf)), gd);
        ctx.globalAlpha = ga;
        // 4 lát ngang trượt vào từ 2 phía so le — cảm giác mảnh giáp ghép
        const slices = 4;
        for (let j = 0; j < slices; j++) {
          const se = easeOutBack(clamp01((lp - j * 0.06) / 0.8));
          const sOff = (1 - se) * dw * 0.9 * (j % 2 === 0 ? 1 : -1);
          const sliceH = sh / slices;
          ctx.drawImage(
            sprite!, sx0, sy0 + j * sliceH, sw, sliceH,
            -dw / 2 + sOff, -dh / 2 + j * (dh / slices), dw, dh / slices,
          );
        }
        ctx.restore();
      };

      // Vệt motion streak mờ phía sau (additive) + thân chính
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const eGhost1 = clamp01(e - 0.12);
      const eGhost2 = clamp01(e - 0.24);
      if (e < 1 && eGhost1 > 0)
        drawAt(Math.cos(L.ang) * (1 - eGhost1) * L.dist * scale,
               Math.sin(L.ang) * (1 - eGhost1) * L.dist * scale * 0.6,
               alpha * 0.14, 1 + (1 - eGhost1) * 1.8, 1);
      if (e < 1 && eGhost2 > 0)
        drawAt(Math.cos(L.ang) * (1 - eGhost2) * L.dist * scale,
               Math.sin(L.ang) * (1 - eGhost2) * L.dist * scale * 0.6,
               alpha * 0.08, 1 + (1 - eGhost2) * 1.8, 1);
      ctx.restore();

      drawAt(ox, oy, alpha, depth, flip);
    };

    /** Hiệu ứng chạm đích: flash chữ + vòng shockwave + tia spark. */
    const drawLetterImpact = (
      L: LetterTile, dt: number,
      f: { x: number; y: number; w: number; h: number }, scale: number,
    ) => {
      if (!sprite || dt > 0.45) return;
      const cx = f.x + (L.x + L.w / 2) * scale;
      const cy = f.y + (L.y + L.h / 2) * scale;
      const k = Math.exp(-dt * 8);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // Chữ loé sáng
      ctx.globalAlpha = k * 0.9;
      ctx.drawImage(sprite, L.x, L.y, L.w, L.h,
        f.x + L.x * scale, f.y + L.y * scale, L.w * scale, L.h * scale);
      // Vòng shockwave nở ra
      const r = (dt / 0.45) * L.h * scale * 1.6 + 4;
      ctx.globalAlpha = k * 0.5;
      ctx.strokeStyle = "rgba(180,220,255,1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Spark bắn toé
      for (const s of L.sparks) {
        const d = dt * s.spd * L.h * scale * 3;
        const sxp = cx + Math.cos(s.ang) * d;
        const syp = cy + Math.sin(s.ang) * d * 0.7;
        ctx.globalAlpha = k * 0.85;
        ctx.fillStyle = "rgba(255,240,190,1)";
        ctx.fillRect(sxp - 1.2, syp - 1.2, 2.4, 2.4);
      }
      ctx.restore();
    };

    const drawRay = (p: number, f: { x: number; y: number; w: number; h: number }) => {
      if (!sprite) return;
      const env = Math.sin(Math.PI * clamp01(p));
      const beamX = f.x + (-0.1 + p * 1.2) * f.w;
      const cy = f.y + f.h / 2;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const bw = f.w * 0.055;
      const grad = ctx.createLinearGradient(beamX - bw, 0, beamX + bw, 0);
      grad.addColorStop(0, "rgba(120,190,255,0)");
      grad.addColorStop(0.5, `rgba(220,240,255,${0.5 * env})`);
      grad.addColorStop(1, "rgba(120,190,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(beamX - bw, f.y - f.h * 0.15, bw * 2, f.h * 1.3);

      if (flare) {
        const fw = f.w * 0.62;
        const fh = fw * (flare.height / flare.width);
        ctx.globalAlpha = 0.9 * env;
        ctx.drawImage(flare, beamX - fw / 2, cy - fh / 2, fw, fh);
        ctx.globalAlpha = 1;
      } else {
        const r = f.w * 0.09;
        const g = ctx.createRadialGradient(beamX, cy, 0, beamX, cy, r);
        g.addColorStop(0, `rgba(255,255,255,${0.85 * env})`);
        g.addColorStop(0.35, `rgba(150,205,255,${0.4 * env})`);
        g.addColorStop(1, "rgba(150,205,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(beamX - r, cy - r, r * 2, r * 2);
      }

      const band = f.w * 0.075;
      ctx.beginPath();
      ctx.rect(beamX - band, f.y, band * 2, f.h);
      ctx.clip();
      ctx.globalAlpha = 0.95 * env;
      ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
      ctx.globalAlpha = 0.55 * env;
      ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
      ctx.globalAlpha = 1;
      ctx.restore();

      if (particles.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const scale = f.w / sprite.width;
        let drawn = 0;
        for (let i = 0; i < particles.length && drawn < 26; i += 7) {
          const pt = particles[i];
          const x = f.x + pt.tx * scale;
          if (Math.abs(x - beamX) > band * 0.8) continue;
          const y = f.y + pt.ty * scale;
          const s = 1 + Math.random() * 2;
          ctx.fillStyle = `rgba(255,244,200,${0.7 * env})`;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
          drawn++;
        }
        ctx.restore();
      }
    };

    const render = (now: number) => {
      if (disposed) return;
      if (!start) start = now;
      const t = (now - start) / 1000 - startDelay;
      raf = requestAnimationFrame(render);
      if (!sprite) return;
      if (t < 0) {
        // Chưa tới lượt (đang chờ wordmark trước lắp xong) — canvas trống
        ctx.clearRect(0, 0, cssW, cssH);
        return;
      }

      tiltX += (targetTiltX - tiltX) * 0.06;
      tiltY += (targetTiltY - tiltY) * 0.06;
      const bob = Math.sin(t * 0.9) * 6;
      let settle = 1; // scale lock-in Phase B — áp vào wrapper (video + canvas cùng nhún)

      ctx.clearRect(0, 0, cssW, cssH);
      const f = fitRect();
      const scale = f.w / sprite.width;

      if (t < assembleEnd) {
        if (introMode === "video") {
          // ── Phase A (Higgsfield): video assembly Transformer hiển thị qua
          //    <video mix-blend-mode:screen> — nền đen tự vô hình, canvas không vẽ ──
        } else if (letters.length >= 5) {
          // ── Phase A: từng chữ cái bay vào lắp ráp kiểu Iron Man ──
          // Bụi năng lượng nền (nhẹ, additive)
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < particles.length; i += 3) {
            const p = particles[i];
            const pr = clamp01((t - p.delay) / 1.1);
            if (pr <= 0) continue;
            const e = 1 - (1 - pr) * (1 - pr);
            const x = f.x + (p.sx + (p.tx - p.sx) * e) * scale;
            const y = f.y + (p.sy + (p.ty - p.sy) * e) * scale;
            ctx.globalAlpha = 0.3 * (0.3 + 0.7 * e);
            ctx.fillStyle = p.fill;
            ctx.fillRect(x, y, 1.6, 1.6);
          }
          ctx.restore();
          ctx.globalAlpha = 1;

          for (const L of letters) {
            const lp = clamp01((t - L.delay) / LETTER_DUR);
            if (lp <= 0) continue;
            if (lp >= 1) {
              // Đã khớp — vẽ tĩnh + hiệu ứng impact ngay sau khi chạm
              ctx.drawImage(sprite, L.x, L.y, L.w, L.h,
                f.x + L.x * scale, f.y + L.y * scale, L.w * scale, L.h * scale);
              drawLetterImpact(L, t - (L.delay + LETTER_DUR), f, scale);
            } else {
              drawLetterPiece(L, easeOutBack(lp), lp, f, scale);
            }
          }
        } else {
          // ── Fallback (tách chữ thất bại): particle assemble như cũ ──
          const ghost = clamp01(t / assembleEnd);
          ctx.globalAlpha = ghost * ghost * 0.3;
          ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
          ctx.globalAlpha = 1;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (const p of particles) {
            const pr = clamp01((t - p.delay) / 0.9);
            if (pr <= 0) continue;
            const e = 1 - (1 - pr) * (1 - pr) * (1 - pr);
            const x = f.x + (p.sx + (p.tx - p.sx) * e) * scale;
            const y = f.y + (p.sy + (p.ty - p.sy) * e) * scale;
            const depth = 1 + p.sz * (1 - e) * 1.6;
            const s = Math.max(1, 2.2 * depth * scale * 2);
            ctx.globalAlpha = (0.25 + 0.75 * e) * (depth > 1 ? 1 / depth : 1);
            ctx.fillStyle = p.fill;
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          }
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      } else {
        // ── Phase B/C: lock-in flash → video loop (element mix-blend screen) / sprite ──
        const dt = t - assembleEnd;
        const flash = Math.exp(-dt * 5);
        settle = 1 + 0.045 * Math.exp(-dt * 4) * Math.cos(dt * 16);

        const vid = videoRef.current;
        const showLoop = Boolean(
          videoReady && vid && vid.readyState >= 2 && !vid.paused,
        );
        if (vid) vid.style.opacity = showLoop ? "1" : "0";
        if (!showLoop) {
          ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.07 + 0.05 * Math.sin(t * 1.6);
          ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
          ctx.restore();
        }

        if (flash > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = flash * 0.9;
          ctx.drawImage(sprite, f.x, f.y, f.w, f.h);
          const g = ctx.createRadialGradient(
            cssW / 2, cssH / 2, 0, cssW / 2, cssH / 2, f.w * 0.55);
          g.addColorStop(0, `rgba(255,255,255,${flash * 0.35})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.restore();
        }

        if (rayStart < 0 && t >= nextRayAt) rayStart = t;
        if (rayStart >= 0) {
          const p = (t - rayStart) / RAY_DUR;
          if (p >= 1) {
            rayStart = -1;
            nextRayAt = t + RAY_PERIOD - RAY_DUR;
          } else {
            drawRay(p, f);
          }
        }
      }

      const tiltEl = tiltRef.current;
      if (tiltEl) {
        tiltEl.style.transform =
          `rotateX(${(tiltY + Math.sin(t * 0.5) * 1.5).toFixed(2)}deg) ` +
          `rotateY(${tiltX.toFixed(2)}deg) translateY(${bob.toFixed(1)}px) ` +
          `scale(${settle.toFixed(4)})`;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
      targetTiltY = -((e.clientY - rect.top) / rect.height - 0.5) * 10;
    };
    const onMouseLeave = () => { targetTiltX = 0; targetTiltY = 0; };
    const onClick = () => { nextRayAt = 0; }; // click → tia sáng quét ngay lượt kế tiếp

    if (!reduced) {
      container.addEventListener("mousemove", onMouseMove);
      container.addEventListener("mouseleave", onMouseLeave);
      container.addEventListener("click", onClick);
      raf = requestAnimationFrame(render);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("mouseleave", onMouseLeave);
      container.removeEventListener("click", onClick);
      if (video) video.removeEventListener("canplaythrough", onCanPlay);
      if (intro) {
        intro.removeEventListener("ended", onIntroEnded);
        intro.removeEventListener("error", introFallback);
      }
    };
  }, [src, introSrc, videoSrc, flareSrc, startDelay]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none ${className}`}
      style={{ aspectRatio: aspect, perspective: "1000px" }}
    >
      {/* Wrapper tilt 3D chung — video + canvas nghiêng/nhún cùng nhau.
          Video hiển thị TRỰC TIẾP với mix-blend-mode:screen: đen = vô hình trên
          mọi nền (vẽ vào canvas 'lighter' KHÔNG key được đen — alpha vẫn đặc). */}
      <div
        ref={tiltRef}
        className="absolute inset-0 will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {introSrc && (
          <video
            ref={introRef}
            src={introSrc}
            muted
            playsInline
            preload="auto"
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-200"
            style={{ mixBlendMode: "screen" }}
          />
        )}
        {videoSrc && (
          <video
            ref={videoRef}
            src={videoSrc}
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-300"
            style={{ mixBlendMode: "screen" }}
          />
        )}
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={alt}
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
