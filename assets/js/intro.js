// the intro, before the site: no words. A lantern in the dark, the river engraves itself around it,
// the ferry takes the lantern, the camera sinks below the waterline, and the striped S rises out of the deep.
import { S } from './glyphs.js';

const BG = '#0d1236', NIGHT = '#222e78', DEEP = '#111742', INK = '#f2efe6', AMBER = '#ffb547';
const FL = ['#ffb547', '#ffc25f', '#ffd27e', '#ffad3a'];
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => cl((t - a) / (b - a));
const io = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const out = u => 1 - Math.pow(1 - u, 3);
function rng(s) { s >>>= 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function intro(onDone) {
  const q = new URLSearchParams(location.search);
  let seen = false; try { seen = sessionStorage.getItem('styx:intro') === '1'; } catch (e) {}
  const RMq = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ((seen && !q.has('intro')) || q.has('nointro') || RMq) { onDone && onDone(); return false; }
  try { sessionStorage.setItem('styx:intro', '1'); } catch (e) {}

  const root = document.documentElement; root.classList.add('intro-on');
  const ov = document.createElement('div'); ov.className = 'intro'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = '<canvas></canvas><i class="ibar"></i>';
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), x = cv.getContext('2d'), bar = ov.querySelector('.ibar');
  let W, H, dpr, WL, cx, rows, stars, ridges, ferryS, Sp, Ssc, Sx, Sy, Srows;
  const r = rng(7);
  function build() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; WL = H * 0.6; cx = W / 2;
    const s = Math.max(0.55, Math.min(1.1, W / 1440));
    rows = []; let y = WL + 5, k = 0;
    while (y < H + 10) {
      const segs = []; let xs = -r() * 60;
      while (xs < W + 60) { const ln = (24 + r() * 90) * (1 + k * 0.03) * Math.max(0.7, s); if (r() < 0.62) segs.push([xs, ln]); xs += ln + (10 + r() * 40) * (1 + k * 0.05); }
      rows.push({ y, segs, k, v: 4 + k * 0.6 }); y += (4 + k * 0.95) * Math.max(0.75, s); k++;
    }
    stars = Array.from({ length: Math.round(60 * Math.max(0.5, W / 1440)) }, () => ({ x: r() * W, y: r() * WL * 0.62, s: [1.6, 2.2, 2.8][(r() * 3) | 0], a: 0.35 + r() * 0.5, d: r() * 1.6, p: r() * 6 }));
    const mk = (peaks, rough, seed) => { const rr = rng(seed), pts = []; for (let i = 0; i <= 200; i++) { const xx = -20 + (W + 40) * i / 200; let yy = WL; for (const [px, ph, pw] of peaks) yy -= ph * WL * Math.exp(-(((xx - px * W) / (pw * W)) ** 2)); pts.push([xx, yy]); } for (let i = 1; i < pts.length - 1; i++) { const h = WL - pts[i][1]; pts[i][1] += (rr() * 2 - 1) * rough * Math.min(1, h / 18); } return pts; };
    ridges = [
      { pts: mk([[0.1, 0.44, 0.07], [0.24, 0.3, 0.06], [0.78, 0.34, 0.06], [0.92, 0.48, 0.07]], 6, 3), ang: 72, gap: 4.4, a: 0.32, ow: 1.3, t0: 2.4 },
      { pts: mk([[0.03, 0.26, 0.05], [0.15, 0.32, 0.045], [0.86, 0.28, 0.05], [0.98, 0.3, 0.04]], 5, 9), ang: -62, gap: 3.4, a: 0.48, ow: 1.5, t0: 2.9 },
    ];
    ferryS = 0.9 * s;
    // the S, sized to the screen, with its stripe bands
    Sp = new Path2D(S.d); Ssc = Math.min(H * 0.42, W * 0.5) / S.h; Sx = cx - (S.x + S.w / 2) * Ssc; Sy = H * 0.5 - (S.y + S.h / 2) * Ssc;
    const wl = S.wl, gap = 0.05 * S.h, per = 0.11 * S.h; Srows = []; let yy = wl + gap / 2; while (yy < S.y + S.h + 4) { Srows.push(yy); yy += per; }
  }
  build();

  function ridgeDraw(R, p, lift) {
    if (p <= 0) return;
    const n = Math.max(2, Math.floor(R.pts.length * p)), xmax = R.pts[n - 1][0];
    x.save(); x.translate(0, lift);
    x.beginPath(); x.moveTo(R.pts[0][0], WL); for (let i = 0; i < R.pts.length; i++) x.lineTo(R.pts[i][0], R.pts[i][1]); x.lineTo(R.pts[R.pts.length - 1][0], WL); x.closePath();
    x.fillStyle = NIGHT; x.save(); x.clip(); x.fillRect(-20, 0, xmax + 20, WL + 2);
    x.beginPath(); x.rect(-20, 0, xmax + 20, WL + 2); x.clip();
    const a = R.ang * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, Rr = Math.hypot(W, WL);
    x.strokeStyle = INK; x.globalAlpha = R.a; x.lineWidth = 0.9; x.beginPath();
    for (let k = -Rr; k < Rr; k += R.gap) { const ox = W / 2 + nx * k, oy = WL / 2 + ny * k; x.moveTo(ox - dx * Rr, oy - dy * Rr); x.lineTo(ox + dx * Rr, oy + dy * Rr); }
    x.stroke(); x.restore();
    x.globalAlpha = 0.92; x.strokeStyle = INK; x.lineWidth = R.ow; x.beginPath(); x.moveTo(R.pts[0][0], R.pts[0][1]); for (let i = 1; i < n; i++) x.lineTo(R.pts[i][0], R.pts[i][1]); x.stroke();
    x.restore(); x.globalAlpha = 1;
  }
  function hull(c, s) { c.beginPath(); c.moveTo(-150 * s, -22 * s); c.bezierCurveTo(-120 * s, -6 * s, 120 * s, -6 * s, 156 * s, -26 * s); c.bezierCurveTo(140 * s, 8 * s, 96 * s, 24 * s, 0, 24 * s); c.bezierCurveTo(-92 * s, 24 * s, -136 * s, 10 * s, -150 * s, -22 * s); c.closePath(); }

  let t0 = performance.now(), skipAt = null, flick = AMBER, flickT = 0, bubbles = [], done = false, released = false;
  const T_END = 9.6;
  function frame(now) {
    if (done) return;
    let t = (now - t0) / 1000;
    if (skipAt != null) t = Math.max(t, 8.55 + (now - skipAt) / 1000);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    // ---- the dive: everything above rises out of frame, the deep comes up from below
    const dive = io(seg(t, 5.7, 7.5)), lift = -dive * H * 1.05;
    x.fillStyle = BG; x.fillRect(0, 0, W, H);
    const night = out(seg(t, 0.6, 2.2));
    if (night > 0) { x.globalAlpha = night; x.fillStyle = NIGHT; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    const wlY = WL + lift;
    if (wlY < H) { x.fillStyle = DEEP; x.globalAlpha = Math.min(1, 0.35 + dive); x.fillRect(0, Math.max(0, wlY), W, H - Math.max(0, wlY)); x.globalAlpha = 1; }
    // ---- stars and the moon
    x.strokeStyle = INK; x.lineWidth = 0.9;
    for (const s of stars) {
      const u = out(seg(t, 1.8 + s.d * 0.9, 2.3 + s.d * 0.9)); if (u <= 0) continue;
      x.globalAlpha = s.a * u * (0.6 + 0.4 * Math.sin(t * 2 + s.p)); const z = s.s * (0.4 + 0.6 * u), yy = s.y + lift * 0.8;
      x.beginPath(); x.moveTo(s.x - z, yy); x.lineTo(s.x + z, yy); x.moveTo(s.x, yy - z); x.lineTo(s.x, yy + z); x.stroke();
    }
    const mu = io(seg(t, 2.0, 3.4));
    if (mu > 0) {
      const R = Math.max(18, H * 0.036), mx = W * 0.72, my = H * 0.16 + lift * 0.8;
      x.globalAlpha = 1; x.lineWidth = 1.5; x.beginPath(); x.arc(mx, my, R, Math.PI * 0.35, Math.PI * 0.35 + Math.PI * 1.5 * mu); x.stroke();
      if (mu > 0.6) { x.globalAlpha = (mu - 0.6) / 0.4; x.beginPath(); x.arc(mx + R * 0.43, my - R * 0.27, R * 0.9, Math.PI * 0.62, Math.PI * 1.32, false); x.stroke(); }
    }
    x.globalAlpha = 1;
    // ---- cliffs engrave themselves from the outside in
    for (const R of ridges) ridgeDraw(R, io(seg(t, R.t0, R.t0 + 1.9)), lift);
    // ---- the waterline grows out of the lantern, the water lines follow it
    const wg = io(seg(t, 0.9, 2.2));
    if (wg > 0 && wlY > -4) { x.strokeStyle = INK; x.globalAlpha = 0.95; x.lineWidth = 1.3; x.beginPath(); x.moveTo(cx - wg * cx, wlY); x.lineTo(cx + wg * cx, wlY); x.stroke(); }
    x.lineCap = 'round';
    for (const row of rows) {
      const yy = row.y + lift; if (yy < -4 || yy > H + 4) continue;
      x.globalAlpha = Math.max(0.22, 0.8 - row.k * 0.025); x.lineWidth = 0.85 + row.k * 0.03; x.beginPath();
      for (const [x0, ln] of row.segs) {
        const xx = ((x0 + t * row.v) % (W + 120)) - 60, d = Math.abs(xx + ln / 2 - cx) / (W / 2);
        const u = seg(t, 1.2 + d * 1.1 + row.k * 0.012, 1.6 + d * 1.1 + row.k * 0.012); if (u <= 0) continue;
        x.moveTo(xx + ln / 2 - ln / 2 * u, yy); x.lineTo(xx + ln / 2 + ln / 2 * u, yy);
      }
      x.stroke();
    }
    x.lineCap = 'butt';
    // ---- the lantern: alone in the dark first, then it settles onto the ferry's pole
    const fs = ferryS, fx = cx + (seg(t, 5.0, 9) * 60) * fs, fy = WL + (H - WL) * 0.34 + lift + Math.sin(t * 1.2) * 1.5;
    const poleTopX = fx + 70 * fs, poleTopY = fy - 190 * fs;
    const settle = io(seg(t, 3.8, 5.0));
    const lx = cx + (poleTopX - 2 * fs - cx) * settle, ly = (H * 0.46) + (poleTopY + 14 * fs - H * 0.46) * settle;
    const hd = io(seg(t, 4.0, 5.2));
    if (hd > 0) {
      // the hull draws itself, then the pole rises to meet the lantern
      x.save(); x.translate(fx, fy);
      hull(x, fs); x.fillStyle = NIGHT; x.globalAlpha = Math.min(1, hd * 1.4); x.fill(); x.globalAlpha = 1;
      x.save(); hull(x, fs); x.clip(); x.strokeStyle = INK; x.lineWidth = 1.1; x.globalAlpha = 0.8 * hd; x.beginPath();
      for (let i = 0; i < 14; i++) { const yy = (-16 + i * 3) * fs; x.moveTo(-160 * fs, yy); x.bezierCurveTo(-90 * fs, yy + 8 * fs, 90 * fs, yy + 8 * fs, (-160 + 330 * hd) * fs, yy - 2 * fs); }
      x.stroke(); x.restore();
      x.setLineDash([900 * fs, 900 * fs]); x.lineDashOffset = 900 * fs * (1 - hd); x.strokeStyle = INK; x.lineWidth = 1.8; x.globalAlpha = 1; hull(x, fs); x.stroke(); x.setLineDash([]);
      const pu = io(seg(t, 4.4, 5.1));
      x.lineCap = 'round'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(110 * fs, -14 * fs); x.lineTo((110 - 40 * pu) * fs, (-14 - 176 * pu) * fs); x.stroke(); x.lineCap = 'butt';
      x.restore();
      // light on the water
      const lu = seg(t, 5.0, 5.8);
      if (lu > 0) { x.strokeStyle = AMBER; x.lineCap = 'round'; [30, 38, 47, 58, 72, 88].forEach((dy, i) => { const w = [18, 26, 30, 38, 44, 52][i] * fs * (Math.sin(t * 9 + i * 1.7) > 0.2 ? 1 : 0.78); x.globalAlpha = (0.85 - i * 0.11) * lu; x.lineWidth = 1.4 + i * 0.25; x.beginPath(); x.moveTo(lx - w / 2, fy + dy * fs); x.lineTo(lx + w / 2, fy + dy * fs); x.stroke(); }); x.lineCap = 'butt'; }
    }
    // the lantern itself, flickering in steps; a single ring goes out from it at the start
    const la = out(seg(t, 0.15, 0.7));
    if (la > 0 && ly > -60) {
      if (t > flickT) { flick = FL[(Math.random() * FL.length) | 0]; flickT = t + 0.08 + Math.random() * 0.2; }
      const ring = seg(t, 0.4, 1.6); if (ring > 0 && ring < 1) { x.globalAlpha = (1 - ring) * 0.6; x.strokeStyle = AMBER; x.lineWidth = 1.2; x.beginPath(); x.arc(lx, ly + 23 * fs, 20 + ring * Math.max(W, H) * 0.5, 0, 6.283); x.stroke(); }
      x.globalAlpha = la; const s2 = fs; x.strokeStyle = INK; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(lx - 11 * s2, ly); x.lineTo(lx + 11 * s2, ly); x.lineTo(lx + 15 * s2, ly + 8 * s2); x.lineTo(lx - 15 * s2, ly + 8 * s2); x.closePath(); x.stroke();
      x.fillStyle = flick; x.fillRect(lx - 12 * s2, ly + 8 * s2, 24 * s2, 30 * s2); x.strokeRect(lx - 12 * s2, ly + 8 * s2, 24 * s2, 30 * s2);
      x.beginPath(); x.moveTo(lx - 15 * s2, ly + 38 * s2); x.lineTo(lx + 15 * s2, ly + 38 * s2); x.lineTo(lx + 11 * s2, ly + 44 * s2); x.lineTo(lx - 11 * s2, ly + 44 * s2); x.closePath(); x.stroke();
      x.globalAlpha = 1;
    }
    // ---- below: bubbles rise and sealed notes drift past
    if (dive > 0.05) {
      if (Math.random() < 0.5) bubbles.push({ x: Math.random() * W, y: H + 10, r: 1.5 + Math.random() * 4, v: 90 + Math.random() * 160, sq: Math.random() < 0.2 });
      x.strokeStyle = INK; x.lineWidth = 1;
      bubbles = bubbles.filter(b => b.y > Math.max(-20, wlY));
      for (const b of bubbles) { b.y -= b.v / 60; x.globalAlpha = 0.45; if (b.sq) { x.strokeRect(b.x - 6, b.y - 4, 12, 8); } else { x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.283); x.stroke(); } }
      x.globalAlpha = 1;
    }
    // ---- the S rises out of the deep: stripes slide in from alternating sides, the solid top drops into place
    const sa = seg(t, 6.9, 8.5);
    if (sa > 0) {
      const ss = Ssc, rise = io(seg(t, 8.3, T_END)) * H * 0.12;
      x.save(); x.setTransform(dpr * ss, 0, 0, dpr * ss, dpr * Sx, dpr * (Sy - rise));
      x.fillStyle = INK;
      const top = out(seg(t, 7.5, 8.4));
      if (top > 0) { x.save(); x.beginPath(); x.rect(S.x - 400, S.y - 400 - (1 - top) * S.h * 0.6, S.w + 800, S.wl - 0.025 * S.h - S.y + 400); x.clip(); x.translate(0, -(1 - top) * S.h * 0.25); x.globalAlpha = top; x.fill(Sp); x.restore(); }
      Srows.forEach((ry, i) => {
        const u = out(seg(t, 6.9 + i * 0.09, 7.6 + i * 0.09)); if (u <= 0) return;
        const dir = i % 2 ? 1 : -1, off = (1 - u) * dir * (W / ss) * 0.9;
        x.save(); x.beginPath(); x.rect(S.x - 400, ry, S.w + 800, 0.11 * S.h * 0.56); x.clip(); x.translate(off, 0); x.globalAlpha = 1; x.fill(Sp); x.restore();
      });
      x.restore();
    }
    // ---- out: the deep drains away from the bottom up and the night river is underneath
    const drain = io(seg(t, 8.6, T_END));
    if (drain > 0 && !released) { released = true; root.classList.remove('intro-on'); }
    ov.style.clipPath = drain > 0 ? `inset(0 0 ${(drain * 100).toFixed(2)}% 0)` : '';
    if (drain > 0 && drain < 1) { const ey = H * (1 - drain); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, ey - 1); x.lineTo(W, ey - 1); x.stroke(); x.setLineDash([1.2, 7]); x.globalAlpha = 0.6; x.beginPath(); x.moveTo(0, ey - 9); x.lineTo(W, ey - 9); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
    bar.style.transform = `scaleX(${cl(t / T_END).toFixed(4)})`;
    if (t >= T_END) return finish();
    requestAnimationFrame(frame);
  }
  function finish() {
    if (done) return; done = true;
    root.classList.remove('intro-on'); ov.remove();
    removeEventListener('resize', build); removeEventListener('keydown', skip);
    onDone && onDone();
  }
  const skip = () => { if (skipAt == null) skipAt = performance.now(); };
  ov.addEventListener('pointerdown', skip); addEventListener('keydown', skip); addEventListener('resize', build);
  setTimeout(finish, 16000);   // never trap anyone behind the intro
  requestAnimationFrame(frame);
  return true;
}
