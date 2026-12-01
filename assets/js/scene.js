// the engraved night river, drawn live: hatched cliffs, a crescent moon, stars, drifting water lines,
// and the ferry with its amber lantern shuttling between the banks. Everything is line work, no glow.
import { RM, PHONE, onFrame } from './core.js?v=3';

const BG = '#222e78', INK = '#f2efe6', AMBER = '#ffb547';
const FLICK = ['#ffb547', '#ffc25f', '#ffd27e', '#ffad3a', '#ffbe52'];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function ridge(x0, x1, base, peaks, rough, seed) {
  const r = rng(seed), n = 240, pts = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n; let y = base;
    for (const [px, ph, pw] of peaks) y -= ph * Math.exp(-(((x - px) / pw) ** 2));
    pts.push([x, y]);
  }
  for (let k = 1; k < pts.length - 1; k++) { const h = base - pts[k][1]; pts[k][1] += (r() * 2 - 1) * rough * Math.min(1, h / 18); }
  return pts;
}
function hatch(c, x0, y0, x1, y1, angle, gap, seed, jitter = 0.25) {
  const r = rng(seed), a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0);
  c.beginPath();
  for (let k = -R; k < R; k += gap * (1 + (r() * 2 - 1) * jitter)) {
    const ox = cx + nx * k, oy = cy + ny * k;
    c.moveTo(ox - dx * R, oy - dy * R); c.lineTo(ox + dx * R, oy + dy * R);
  }
  c.stroke();
}
function poly(c, pts, closeTo) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (closeTo != null) { c.lineTo(pts[pts.length - 1][0], closeTo); c.lineTo(pts[0][0], closeTo); c.closePath(); }
}

export function river(canvas, layoutFn, opt = {}) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, L = null, layers = [], moonC = null, ferryC = null, maskC = null, rows = [], stars = [], notes = [];
  let t0 = performance.now(), mx = 0.5, my = 0.5, smx = 0.5, scrollOff = 0;
  let flick = AMBER, flickT = 0, lightW = [], shoot = null, nextShoot = 6, clouds = [], flock = null, nextFlock = 3.5, glint = null, nextGlint = 2.5, fleet = [], nextBoat = 0, rings = [], nextRing = 1;
  const seed = opt.seed || 5;

  function off(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; }

  function build() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(devicePixelRatio || 1, opt.dpr || 1.5);   // full-screen line work stays crisp at 1.5 and costs half of 2
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    L = layoutFn(W, H);
    const WL = L.WL, s = L.s || 1;
    // ---- cliffs: each ridge on its own layer, filled with the night so nearer ridges cover farther ones
    layers = (L.ridges || []).map((rd, i) => {
      const pad = 40, [c, x] = off(W + pad * 2, WL + 4);
      x.translate(pad, 0);
      const pk = rd.peaks.map(([px, ph, pw]) => [px * W, ph * WL, pw * W]);
      const pts = ridge(-pad, W + pad, WL, pk, rd.rough || 6, seed + i * 7);
      x.save(); poly(x, pts, WL + 2); x.fillStyle = BG; x.fill(); x.clip();
      x.strokeStyle = INK; x.lineWidth = rd.lw || 0.9; x.globalAlpha = rd.ha || 0.34;
      hatch(x, -pad, WL * 0.2, W + pad, WL + 2, rd.angle || 72, (rd.gap || 4.2) * Math.max(0.8, s), seed + i * 13);
      if (rd.cross) { x.globalAlpha = rd.cross; hatch(x, -pad, WL * 0.2, W + pad, WL + 2, rd.angle2 || 28, (rd.gap2 || 6.5) * Math.max(0.8, s), seed + i * 17); }
      x.restore();
      x.strokeStyle = INK; x.globalAlpha = rd.oa || 0.9; x.lineWidth = rd.ow || 1.4; poly(x, pts.filter(p => p[1] < WL - 0.5 || true)); x.stroke();
      return { c, pad, depth: rd.depth || 0.5 };
    });
    // ---- the moon: a hatched crescent
    moonC = null;
    if (L.moon) {
      const R = L.moon.r, [c, x] = off(R * 3, R * 3), cx = R * 1.5, cy = R * 1.5, BR = R * 0.9, bx = cx + R * 0.43, by = cy - R * 0.27;
      const dx = bx - cx, dy = by - cy, dd = Math.hypot(dx, dy), a = (R * R - BR * BR + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, R * R - a * a));
      const px = cx + a * dx / dd, py = cy + a * dy / dd, P1 = [px + h * dy / dd, py - h * dx / dd], P2 = [px - h * dy / dd, py + h * dx / dd];
      const a1 = Math.atan2(P1[1] - cy, P1[0] - cx), a2 = Math.atan2(P2[1] - cy, P2[0] - cx), b1 = Math.atan2(P2[1] - by, P2[0] - bx), b2 = Math.atan2(P1[1] - by, P1[0] - bx);
      const path = () => { x.beginPath(); x.arc(cx, cy, R, a1, a2, true); x.arc(bx, by, BR, b1, b2, false); x.closePath(); };
      x.save(); path(); x.clip(); x.strokeStyle = INK; x.lineWidth = 1; x.globalAlpha = 0.62; hatch(x, cx - R, cy - R, cx + R, cy + R, 0, Math.max(2.2, R / 11), 41, 0); x.restore();
      path(); x.strokeStyle = INK; x.lineWidth = 1.5; x.globalAlpha = 1; x.stroke();
      moonC = c;
    }
    // ---- the clear zones where type sits: a soft mask in the night's colour, computed once
    maskC = null;
    if (L.clear && L.clear.length) {
      const q = 4, mw = Math.ceil(W / q), mh = Math.ceil(H / q), c = document.createElement('canvas'); c.width = mw; c.height = mh;
      const x = c.getContext('2d'), img = x.createImageData(mw, mh), d = img.data;
      const br = parseInt(BG.slice(1, 3), 16), bgc = parseInt(BG.slice(3, 5), 16), bb = parseInt(BG.slice(5, 7), 16);
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
        const X = i * q, Y = j * q; let m = 0;
        for (const z of L.clear) { const f = z.f || 80; const v = sm(z.x0 - f, z.x0, X) * (1 - sm(z.x1, z.x1 + f, X)) * sm(z.y0 - f * (z.fy || 0.5), z.y0, Y) * (1 - sm(z.y1, z.y1 + f, Y)); m = Math.max(m, v * (z.a || 1)); }
        const k = (j * mw + i) * 4; d[k] = br; d[k + 1] = bgc; d[k + 2] = bb; d[k + 3] = Math.round(m * 255);
      }
      x.putImageData(img, 0, 0); maskC = c;
    }
    // ---- water: engraved lines, longer and wider apart toward us
    const rr = rng(seed + 99); rows = [];
    let y = WL + 4, k = 0;
    const dens = L.density || (() => 0.5);
    while (y < H + 6) {
      const gap = (4 + k * 0.9) * Math.max(0.75, Math.min(1.15, s)), segs = [];
      let xs = -rr() * 60; const span = W + 240;
      while (xs < span) {
        const ln = (26 + rr() * 94) * (1 + k * 0.025) * Math.max(0.7, s);
        if (rr() < dens(xs + ln / 2, y)) segs.push([xs, ln]);
        xs += ln + (8 + rr() * 38) * (1 + k * 0.05);
      }
      rows.push({ y, segs, w: 0.85 + k * 0.03, a: Math.max(0.25, 0.8 - k * 0.025), v: (3 + k * 0.55) * (opt.flow || 1), ph: rr() * 6.28, span });
      y += gap; k++;
    }
    // ---- clouds: small banks of engraved strokes that drift across the sky
    const cr = rng(seed + 77); clouds = [];
    for (let i = 0; i < (L.clouds || 0); i++) {
      const w = (110 + cr() * 170) * Math.max(0.7, L.s || 1), rows = [];
      const n = 3 + Math.floor(cr() * 3);
      for (let k = 0; k < n; k++) { const lw = w * (0.45 + 0.55 * Math.sin(Math.PI * (k + 0.5) / n)) * (0.8 + cr() * 0.3); rows.push([(w - lw) / 2 + (cr() - 0.5) * 18, k * 5.5, lw]); }
      clouds.push({ x: cr() * (W + 400), y: WL * (L.cloudMin || 0.1) + cr() * WL * ((L.cloudMax || 0.42) - (L.cloudMin || 0.1)), rows, v: 5 + cr() * 9, a: 0.2 + cr() * 0.18, w });
    }
    // ---- stars as engraved crosses
    const sr = rng(seed + 5); stars = [];
    const n = L.stars || 0;
    for (let i = 0; i < n * 3 && stars.length < n; i++) {
      const sx = sr() * W, sy = sr() * (L.starMaxY || WL * 0.55);
      if (L.starOk && !L.starOk(sx, sy)) continue;
      stars.push({ x: sx, y: sy, s: [1.6, 2.2, 2.8][Math.floor(sr() * 3)], a: 0.35 + sr() * 0.45, p: sr() * 6.28, sp: 0.6 + sr() * 1.6, step: sr() < 0.18 });
    }
    // ---- the ferry
    ferryC = null;
    if (L.ferry) {
      const fs = L.ferry.s, w = 360 * fs, h = 260 * fs, [c, x] = off(w, h), BX = 175 * fs, BY = 214 * fs;
      x.save(); x.translate(BX, BY); x.scale(fs, fs);
      const hull = () => { x.beginPath(); x.moveTo(-150, -22); x.bezierCurveTo(-120, -6, 120, -6, 156, -26); x.bezierCurveTo(140, 8, 96, 24, 0, 24); x.bezierCurveTo(-92, 24, -136, 10, -150, -22); x.closePath(); };
      hull(); x.fillStyle = BG; x.fill();
      x.save(); hull(); x.clip(); x.strokeStyle = INK; x.lineWidth = 1.1; x.globalAlpha = 0.85; x.beginPath();
      for (let i = 0; i < 14; i++) { const yy = -16 + i * 3; x.moveTo(-160, yy); x.bezierCurveTo(-90, yy + 8, 90, yy + 8, 170, yy - 2); }
      x.stroke(); x.restore();
      hull(); x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke();
      x.beginPath(); x.moveTo(-150, -22); x.bezierCurveTo(-120, -6, 120, -6, 156, -26); x.lineWidth = 2.4; x.stroke();
      // pole leaning back from the stern, the lantern frame hanging from its top
      x.beginPath(); x.moveTo(110, -14); x.lineTo(70, -190); x.lineWidth = 2.6; x.lineCap = 'round'; x.stroke();
      x.beginPath(); x.moveTo(68, -188); x.lineTo(68, -176); x.lineWidth = 1.4; x.stroke();
      x.translate(68, -176); x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(-11, 0); x.lineTo(11, 0); x.lineTo(15, 8); x.lineTo(-15, 8); x.closePath(); x.stroke();
      x.beginPath(); x.moveTo(-15, 38); x.lineTo(15, 38); x.lineTo(11, 44); x.lineTo(-11, 44); x.closePath(); x.stroke();
      x.restore();
      ferryC = { c, w, h, BX, BY, fs, lx: 68 * fs, ly: -176 * fs };
      lightW = [18, 26, 30, 38, 44, 52].map(v => v * fs);
    }
  }

  function draw(now) {
    const t = (now - t0) / 1000, WL = L.WL;
    smx += (mx - smx) * 0.05;
    const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = BG; c.fillRect(0, 0, W, H);
    const so = scrollOff;
    // stars
    c.strokeStyle = INK; c.lineWidth = 0.9;
    for (const st of stars) {
      let a = st.a * (0.55 + 0.45 * Math.sin(t * st.sp + st.p));
      if (st.step) a = Math.sin(t * st.sp * 1.7 + st.p) > 0.6 ? st.a : st.a * 0.25;
      c.globalAlpha = a; const x = st.x + (smx - 0.5) * 4, y = st.y + so * 0.5;
      c.beginPath(); c.moveTo(x - st.s, y); c.lineTo(x + st.s, y); c.moveTo(x, y - st.s); c.lineTo(x, y + st.s); c.stroke();
    }
    // a shooting star, engraved as a short dashed stroke
    if (!RM && L.stars && t > nextShoot && !shoot) { const r = Math.random; shoot = { x: W * (0.25 + r() * 0.6), y: WL * (0.06 + r() * 0.25), t: t, a: -0.35 - r() * 0.3 }; }
    if (shoot) {
      const u = (t - shoot.t) / 0.9;
      if (u > 1) { shoot = null; nextShoot = t + 7 + Math.random() * 9; }
      else {
        const len = 90 * (L.s || 1), dx = Math.cos(shoot.a) * len, dy = -Math.sin(shoot.a) * len, hx = shoot.x + dx * u * 1.6, hy = shoot.y + dy * u * 1.6 + so * 0.5;
        c.globalAlpha = Math.sin(u * Math.PI) * 0.8; c.setLineDash([5, 4]); c.lineWidth = 1;
        c.beginPath(); c.moveTo(hx - dx * 0.5, hy - dy * 0.5); c.lineTo(hx, hy); c.stroke(); c.setLineDash([]);
      }
    }
    // moon
    if (moonC) { c.globalAlpha = 1; const R = L.moon.r; c.drawImage(moonC, L.moon.x - R * 1.5 + (smx - 0.5) * 6, L.moon.y - R * 1.5 + so * 0.45, R * 3, R * 3); }
    // clouds drift right to left in front of the moon
    if (clouds.length) {
      c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 1;
      for (const cl of clouds) {
        const x = ((cl.x - t * cl.v) % (W + 400) + W + 400) % (W + 400) - 200 + (smx - 0.5) * 8, y = cl.y + so * 0.4;
        c.globalAlpha = cl.a; c.beginPath();
        for (const [dx, dy, lw] of cl.rows) { c.moveTo(x + dx, y + dy); c.lineTo(x + dx + lw, y + dy); }
        c.stroke();
      }
      c.lineCap = 'butt';
    }
    // cliffs, back to front, each with its own parallax
    c.globalAlpha = 1;
    for (const ly of layers) c.drawImage(ly.c, -ly.pad + (smx - 0.5) * ly.depth * 26, so * (0.32 - ly.depth * 0.18), (W + ly.pad * 2), (WL + 4));
    // mist lying on the water at the foot of the cliffs
    if (L.mist) {
      c.lineWidth = 1.6; c.lineCap = 'round'; c.setLineDash([1.2, 7]);
      for (const [x0, x1, yy, a, sp] of L.mist) { c.globalAlpha = a; c.lineDashOffset = -t * (sp || 5); c.beginPath(); c.moveTo(x0, yy + so * 0.1); c.lineTo(x1, yy + so * 0.1); c.stroke(); }
      c.setLineDash([]); c.lineCap = 'butt';
    }
    // now and then a small flock crosses the sky, wings beating
    if (L.birds && !RM) {
      if (!flock && t > nextFlock) { const r = Math.random, dir = r() < 0.5 ? 1 : -1, n = 3 + Math.floor(r() * 4); flock = { t0: t, dir, y: WL * (0.16 + r() * 0.3), v: 38 + r() * 30, b: Array.from({ length: n }, (_, i) => ({ dx: -i * (16 + r() * 14), dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (7 + r() * 4), ph: r() * 6, s: 0.8 + r() * 0.5 })) }; }
      if (flock) {
        const head = flock.dir > 0 ? -60 + (t - flock.t0) * flock.v : W + 60 - (t - flock.t0) * flock.v;
        if ((flock.dir > 0 && head > W + 260) || (flock.dir < 0 && head < -260)) { flock = null; nextFlock = t + 14 + Math.random() * 12; }
        else {
          c.strokeStyle = INK; c.lineWidth = 1.2; c.globalAlpha = 0.75; c.beginPath();
          for (const b of flock.b) {
            const x = head + b.dx * flock.dir, y = flock.y + b.dy + Math.sin(t * 1.3 + b.ph) * 2 + so * 0.45, w = 7 * b.s * Math.max(0.8, L.s || 1), f = Math.sin(t * 8 + b.ph);
            c.moveTo(x - w, y - 2.2 * b.s * f); c.quadraticCurveTo(x - w * 0.4, y - 3 * b.s, x, y + b.s); c.quadraticCurveTo(x + w * 0.4, y - 3 * b.s, x + w, y - 2.2 * b.s * f);
          }
          c.stroke();
        }
      }
    }
    // the waterline
    c.globalAlpha = 0.85; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, WL); c.lineTo(W, WL); c.stroke();
    // a glint runs along the waterline every few seconds
    if (L.glint && !RM) {
      if (!glint && t > nextGlint) glint = { t0: t, dir: Math.random() < 0.5 ? 1 : -1 };
      if (glint) {
        const u = (t - glint.t0) / 2.6;
        if (u > 1) { glint = null; nextGlint = t + 6 + Math.random() * 6; }
        else {
          const gx = glint.dir > 0 ? -120 + u * (W + 240) : W + 120 - u * (W + 240), len = 90 * Math.max(0.7, L.s || 1);
          c.globalAlpha = Math.sin(u * Math.PI); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(gx - len / 2, WL); c.lineTo(gx + len / 2, WL); c.stroke();
          c.lineWidth = 1.2; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(gx - len * 1.6 * glint.dir, WL); c.lineTo(gx - len / 2 * glint.dir, WL); c.stroke(); c.setLineDash([]);
        }
      }
    }
    // water lines drift with the current and bob a little
    c.lineCap = 'round';
    for (const r of rows) {
      c.globalAlpha = r.a; c.lineWidth = r.w; c.beginPath();
      const shift = t * r.v, bob = Math.sin(t * 0.9 + r.ph) * 0.6;
      for (const [x0, ln] of r.segs) {
        let x = ((x0 + shift) % r.span + r.span) % r.span - 120;
        c.moveTo(x, r.y + bob); c.lineTo(x + ln, r.y + bob);
      }
      c.stroke();
    }
    c.lineCap = 'butt';
    if (maskC) { c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.drawImage(maskC, 0, 0, W, H); }
    // rings where something breaks the surface
    if (L.rings && !RM) {
      if (t > nextRing) { const r = Math.random, d = 0.15 + r() * 0.85; rings.push({ x: r() * W, y: WL + 8 + d * (H - WL - 20), t0: t, k: 0.4 + d * 0.9 }); nextRing = t + 0.9 + r() * 1.8; }
      c.strokeStyle = INK; c.lineWidth = 1;
      rings = rings.filter(r => t - r.t0 < 2.4);
      for (const r of rings) {
        const u = (t - r.t0) / 2.4;
        for (let j = 0; j < 2; j++) { const v = u - j * 0.22; if (v <= 0) continue; c.globalAlpha = (1 - v) * 0.55; c.beginPath(); c.ellipse(r.x, r.y, 4 + v * 26 * r.k, (4 + v * 26 * r.k) * 0.22, 0, 0, 6.283); c.stroke(); }
      }
    }
    // small boats going by: far ones on the horizon, nearer ones lower and quicker
    if (L.fleet && !RM) drawFleet(c, t);
    // the ferry
    if (ferryC) drawFerry(c, t);
    c.globalAlpha = 1;
  }

  function boat(c, b, x, y, t) {
    const k = b.k, d = b.dir;
    c.save(); c.translate(x, y + Math.sin(t * 1.4 + b.ph) * 1.2 * k * 4); c.rotate(Math.sin(t * 1.1 + b.ph) * 0.02); c.scale(d, 1);
    // clear the water behind the hull and its reflection
    c.fillStyle = BG; c.globalAlpha = 1;
    c.beginPath(); c.moveTo(-34 * k, -3 * k); c.lineTo(36 * k, -5 * k); c.quadraticCurveTo(28 * k, 8 * k, 0, 8 * k); c.quadraticCurveTo(-26 * k, 8 * k, -34 * k, -3 * k); c.fill();
    c.fillRect(-30 * k, 8 * k, 60 * k, 10 * k);
    c.strokeStyle = INK; c.lineWidth = Math.max(0.8, 1.3 * k * 2.2); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-34 * k, -3 * k); c.lineTo(36 * k, -5 * k); c.quadraticCurveTo(28 * k, 8 * k, 0, 8 * k); c.quadraticCurveTo(-26 * k, 8 * k, -34 * k, -3 * k); c.stroke();
    c.lineWidth = Math.max(0.6, k * 1.6); c.globalAlpha = 0.7; c.beginPath(); c.moveTo(-26 * k, 1 * k); c.quadraticCurveTo(0, 5 * k, 28 * k, 0); c.stroke(); c.globalAlpha = 1;
    if (b.kind === 'sail') {
      c.lineWidth = Math.max(0.8, k * 2.2); c.beginPath(); c.moveTo(2 * k, -4 * k); c.lineTo(2 * k, -62 * k); c.stroke();
      const sail = () => { c.beginPath(); c.moveTo(5 * k, -60 * k); c.lineTo(5 * k, -9 * k); c.lineTo(34 * k, -11 * k); c.closePath(); };
      sail(); c.fillStyle = BG; c.fill(); c.lineWidth = Math.max(0.8, k * 1.8); c.stroke();
      c.save(); sail(); c.clip(); c.globalAlpha = 0.55; c.lineWidth = Math.max(0.5, k * 1.2); c.beginPath(); for (let i = -60; i < 0; i += 7) { c.moveTo(0, i * k); c.lineTo(40 * k, (i + 14) * k); } c.stroke(); c.restore();
      c.globalAlpha = 1; c.beginPath(); c.moveTo(2 * k, -62 * k); c.lineTo(-10 * k, -58 * k + Math.sin(t * 6 + b.ph) * 2 * k); c.lineTo(2 * k, -55 * k); c.stroke();
    } else {
      // a punt: a standing figure and a pole
      c.lineWidth = Math.max(0.8, k * 2); c.beginPath(); c.moveTo(14 * k, -4 * k); c.lineTo(14 * k, -26 * k); c.moveTo(14 * k, -20 * k); c.lineTo(6 * k, -12 * k); c.moveTo(-6 * k, 10 * k); c.lineTo(22 * k, -40 * k); c.stroke();
      c.beginPath(); c.arc(14 * k, -30 * k, 4 * k, 0, 6.283); c.stroke();
    }
    // reflection and wake
    c.globalAlpha = 0.45; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 3; i++) { const yy = (12 + i * 4) * k, w = (26 - i * 6) * k; c.moveTo(-w + Math.sin(t * 2 + i) * 2 * k, yy); c.lineTo(w + Math.sin(t * 2 + i) * 2 * k, yy); }
    c.moveTo(-36 * k, 2 * k); c.lineTo(-60 * k, 0); c.moveTo(-34 * k, 6 * k); c.lineTo(-54 * k, 9 * k);
    c.stroke(); c.restore(); c.globalAlpha = 1;
  }
  function drawFleet(c, t) {
    const F = L.fleet, WL = L.WL;
    if (!fleet.length && !drawFleet.filled) {   // the river is already busy when you arrive
      drawFleet.filled = true;
      for (let i = 0; i < (F.start || 3); i++) { const r = Math.random, far = i % 2 === 0, dir = r() < 0.5 ? 1 : -1, depth = far ? r() * 0.22 : 0.3 + r() * 0.45, k = (far ? 0.24 + depth * 0.5 : 0.38 + depth * 0.36) * (L.s || 1), v = (far ? 7 + r() * 6 : 14 + r() * 12) * (L.s || 1), x = W * (0.12 + 0.76 * ((i + r() * 0.6) / (F.start || 3))); fleet.push({ kind: r() < 0.62 ? 'sail' : 'punt', dir, k, y: WL + 6 + depth * (H - WL) * 0.78, v, x0: x - dir * v * t, t0: t, ph: r() * 6 }); }
      fleet.sort((a, b) => a.y - b.y); nextBoat = t + 4;
    }
    if (t > nextBoat && fleet.length < (F.max || 4)) {
      const r = Math.random, far = r() < 0.55, dir = r() < 0.5 ? 1 : -1, depth = far ? r() * 0.22 : 0.3 + r() * 0.45;
      const k = far ? 0.24 + depth * 0.5 : 0.38 + depth * 0.36, y = WL + 6 + depth * (H - WL) * 0.78;
      fleet.push({ kind: r() < 0.62 ? 'sail' : 'punt', dir, k: k * (L.s || 1), y, v: (far ? 7 + r() * 6 : 14 + r() * 12) * (L.s || 1), x0: dir > 0 ? -90 : W + 90, t0: t, ph: r() * 6 });
      fleet.sort((a, b) => a.y - b.y);
      nextBoat = t + (F.every || 5) * (0.6 + Math.random() * 0.8);
    }
    fleet = fleet.filter(b => { const x = b.x0 + b.dir * b.v * (t - b.t0); return x > -120 && x < W + 120; });
    for (const b of fleet) boat(c, b, b.x0 + b.dir * b.v * (t - b.t0), b.y, t);
  }
  function drawFerry(c, t) {
    const F = L.ferry, f = ferryC, T = F.T || 36;
    // shuttle between the banks: slow at each end, a turn in the middle of the pause
    const ph = (t / T) % 2, u = ph < 1 ? ph : 2 - ph, e = u * u * (3 - 2 * u), dir = ph < 1 ? 1 : -1;
    const vel = 6 * u * (1 - u);       // 0 at the banks
    const turn = Math.min(1, Math.min(ph % 1, 1 - (ph % 1)) / 0.035);      // squash through zero at the turn
    const sx = dir * Math.max(0.04, turn);
    const x = F.x0 + (F.x1 - F.x0) * e, bob = Math.sin(t * 1.1) * 1.6 * f.fs, rot = Math.sin(t * 1.3) * 0.012;
    const y = F.y + bob;
    // reflection: clear the water under the hull, then broken lines that shimmer
    c.save(); c.translate(x, y); c.scale(sx, 1);
    c.fillStyle = BG; c.globalAlpha = 1;
    c.beginPath(); const s = f.fs;
    c.moveTo(-150 * s, 52 * s); c.bezierCurveTo(-120 * s, 40 * s, 120 * s, 40 * s, 156 * s, 56 * s); c.bezierCurveTo(140 * s, 30 * s, 96 * s, 22 * s, 0, 22 * s); c.bezierCurveTo(-92 * s, 22 * s, -136 * s, 30 * s, -150 * s, 52 * s); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const yy = (30 + i * 5) * s, x0 = (-130 + i * 14) * s, x1 = (136 - i * 16) * s;
      c.globalAlpha = 0.5 - i * 0.07; c.beginPath();
      let xx = x0 + Math.sin(t * 1.6 + i) * 3 * s, k = 0;
      while (xx < x1) { const ln = (14 + ((k * 37 + i * 11) % 26)) * s; c.moveTo(xx, yy); c.lineTo(Math.min(x1, xx + ln), yy); xx += ln + (5 + ((k * 13 + i * 7) % 8)) * s; k++; }
      c.stroke();
    }
    // the wake: two thin lines opening behind the stern, longer when she moves
    if (vel > 0.05) {
      c.globalAlpha = Math.min(0.7, vel * 0.5); c.lineWidth = 1; c.beginPath();
      const wl = (40 + vel * 50) * s;
      c.moveTo(-150 * s, 6 * s); c.lineTo(-150 * s - wl, 2 * s); c.moveTo(-148 * s, 14 * s); c.lineTo(-150 * s - wl * 0.8, 20 * s); c.moveTo(-156 * s - wl * 0.3, 11 * s); c.lineTo(-150 * s - wl * 0.9, 11 * s); c.stroke();
    }
    c.rotate(rot);
    c.globalAlpha = 1; c.drawImage(f.c, -f.BX, -f.BY, f.w, f.h);
    // the lantern glass flickers in steps
    if (t > flickT) { flick = FLICK[Math.floor(Math.random() * FLICK.length)]; flickT = t + 0.08 + Math.random() * 0.22; }
    c.fillStyle = flick; c.strokeStyle = INK; c.lineWidth = 1.6 * s;
    c.beginPath(); c.rect(f.lx - 12 * s, f.ly + 8 * s, 24 * s, 30 * s); c.fill(); c.stroke();
    c.lineWidth = 1 * s; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(f.lx - 4 * s, f.ly + 8 * s); c.lineTo(f.lx - 4 * s, f.ly + 38 * s); c.moveTo(f.lx + 4 * s, f.ly + 8 * s); c.lineTo(f.lx + 4 * s, f.ly + 38 * s); c.stroke();
    c.restore();
    // the lantern's light on the water: amber broken lines straight below it, re-cut every few frames
    const lxw = x + f.lx * sx;
    c.strokeStyle = AMBER; c.lineCap = 'round';
    const ys = [30, 38, 47, 58, 72, 88];
    for (let i = 0; i < ys.length; i++) {
      const jit = Math.sin(t * 9 + i * 1.7) > 0.2 ? 1 : 0.78, w = lightW[i] * jit, xo = lxw + Math.sin(t * 2.4 + i * 1.3) * 3 * s;
      c.globalAlpha = 0.85 - i * 0.11; c.lineWidth = (1.4 + i * 0.25) * Math.max(0.7, s); c.beginPath(); c.moveTo(xo - w / 2, y + ys[i] * s); c.lineTo(xo + w / 2, y + ys[i] * s); c.stroke();
    }
    c.lineCap = 'butt';
    // notes slip over the side and sink below the waterline
    if (!RM && L.notes && vel > 0.6 && Math.random() < 0.012) notes.push({ x: x + (Math.random() * 120 - 60) * s, y: y + 18 * s, t, dx: (Math.random() - 0.5) * 6 });
    c.strokeStyle = INK; c.lineWidth = 1;
    notes = notes.filter(n => t - n.t < 4.2);
    for (const n of notes) {
      const u2 = (t - n.t) / 4.2, nx = n.x + Math.sin(u2 * 9 + n.dx) * 4 + n.dx * u2 * 6, ny = n.y + u2 * 70 * s + 10 * s;
      c.globalAlpha = (1 - u2) * 0.8; const nw = 9 * Math.max(0.8, s), nh = 7 * Math.max(0.8, s);
      c.strokeRect(nx - nw / 2, ny - nh / 2, nw, nh); c.beginPath(); c.moveTo(nx - nw / 2 + 2, ny); c.lineTo(nx + nw / 2 - 2, ny); c.stroke();
    }
  }

  build();
  let rt = 0, lastW = 0;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(() => { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1 && !opt.always) return; build(); draw(performance.now()); if (opt.onLayout) opt.onLayout(L, W, H); }, 140); };
  addEventListener('resize', rebuild);
  if (opt.mouse !== false && matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
  if (opt.onLayout) opt.onLayout(L, W, H);
  draw(performance.now() + (RM ? 9000 : 0));
  if (!RM) onFrame(draw, canvas, opt.fps || 48);   // a calm 48 fps is plenty for drifting lines
  return { setScroll(v) { scrollOff = v; }, layout: () => L, redraw: () => draw(performance.now()), rebuild: () => { build(); draw(performance.now()); if (opt.onLayout) opt.onLayout(L, W, H); } };
}
