// the scroll layer: the pinned dive, velocity marquees, the horizontal track, the shared pool,
// rising notes in the deep, a lantern cursor, magnetic buttons and hash scrambles
import { $, $$, RM, PHONE, lenis } from './core.js?v=1';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const prog = el => { const r = el.getBoundingClientRect(), span = el.offsetHeight - innerHeight; return span > 0 ? cl(-r.top / span) : 0; };

// ---------- scramble: hex churns, then settles left to right ----------
const HEX = '0123456789abcdef';
export function scramble(el, text, dur = 900) {
  text = text || el.dataset.v || el.textContent; if (RM) { el.textContent = text; return; }
  const t0 = performance.now();
  const f = now => {
    const u = cl((now - t0) / dur), n = Math.floor(u * text.length);
    let s = text.slice(0, n);
    for (let i = n; i < text.length; i++) s += /[0-9a-fx]/i.test(text[i]) ? HEX[(Math.random() * 16) | 0] : text[i];
    el.textContent = s; if (u < 1) requestAnimationFrame(f); else el.textContent = text;
  };
  requestAnimationFrame(f);
}

// ---------- the dive ----------
function dive() {
  const sec = $('#dive'); if (!sec) return;
  const pin = $('.dive-pin', sec), cv = $('#dive-c'), x = cv.getContext('2d');
  const A = $('.dt-a', sec), B = $('.dt-b', sec), box = $('#dive-text'), hash = $('#dive-hash'), cap = $('#dive-cap'), depth = $('#dive-depth');
  let W = 0, H = 0, dpr = 1, on = false, p = 0, scr = false;
  const lines = [], bubbles = [];
  const size = () => {
    const r = pin.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 2);
    cv.width = W * dpr; cv.height = H * dpr; lines.length = 0;
    for (let i = 0; i < 70; i++) lines.push({ y: Math.random(), s: [Math.random() * W * 1.4, 30 + Math.random() * 120], v: 6 + Math.random() * 22, a: 0.12 + Math.random() * 0.3 });
  };
  size(); addEventListener('resize', size);
  new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(sec);
  const frame = now => {
    requestAnimationFrame(frame); if (!on) return;
    const t = now / 1000; p = prog(sec);
    const e = sm(0, 0.72, p), wl = H * (0.9 - 1.15 * e);
    // the sentence: solid above the line, engraved below it
    const r = box.getBoundingClientRect(), pr = pin.getBoundingClientRect(), T = r.top - pr.top, h = r.height;
    const cut = cl(wl - T, 0, h);
    A.style.clipPath = `inset(0 0 ${(h - cut).toFixed(1)}px 0)`;
    B.style.clipPath = `inset(${cut.toFixed(1)}px 0 0 0)`;
    B.style.transform = RM ? '' : `translateX(${(Math.sin(t * 1.4) * 5 * e).toFixed(2)}px) skewX(${(Math.sin(t * 0.9) * 1.6 * e).toFixed(2)}deg)`;
    const fade = 1 - sm(0.64, 0.8, p) * 0.93; A.style.opacity = B.style.opacity = fade;
    box.style.transform = `translateY(calc(-50% - ${(sm(0.62, 0.84, p) * 6).toFixed(2)}vh)) scale(${(1 - sm(0.62, 0.84, p) * 0.06).toFixed(3)})`;
    const hp = sm(0.72, 0.86, p); hash.style.opacity = hp; hash.style.transform = `translate(-50%, calc(-50% + ${((1 - hp) * 40).toFixed(1)}px))`;
    if (hp > 0.2 && !scr) { scr = true; $$('.scr', hash).forEach((b, i) => setTimeout(() => scramble(b, b.dataset.v, 1100), i * 160)); }
    if (hp < 0.05) scr = false;
    const cp = sm(0.76, 0.9, p); cap.style.opacity = cp; cap.style.transform = `translateY(${((1 - cp) * 24).toFixed(1)}px)`;
    depth.textContent = (p < 0.01 ? '0' : '−' + Math.round(p * 40)) + ' m';
    // the scene: night air above, deep water below, the line between them
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = '#202b73'; x.fillRect(0, 0, W, H);
    const wy = Math.max(0, wl);
    x.fillStyle = '#161d52'; x.fillRect(0, wy, W, H - wy);
    x.strokeStyle = '#f2efe6'; x.lineCap = 'round';
    for (const l of lines) {
      const yy = wy + 6 + l.y * (H - wy + 40);
      if (yy > H) continue;
      const k = (yy - wy) / Math.max(1, H - wy);
      x.globalAlpha = l.a * (0.5 + k * 0.6); x.lineWidth = 0.8 + k * 0.8; x.beginPath();
      const xx = ((l.s[0] + t * l.v) % (W + 300)) - 150; x.moveTo(xx, yy); x.lineTo(xx + l.s[1], yy); x.stroke();
    }
    if (wl > -4 && wl < H + 4) {
      x.globalAlpha = 0.95; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, wl); x.lineTo(W, wl); x.stroke();
      x.setLineDash([1.2, 7]); x.lineDashOffset = -t * 6; x.globalAlpha = 0.5; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, wl - 10); x.lineTo(W, wl - 10); x.stroke(); x.setLineDash([]);
    }
    // bubbles rise from the deep and burst at the line
    if (!RM && Math.random() < 0.18 * (0.3 + e)) bubbles.push({ x: Math.random() * W, y: H + 10, r: 1.5 + Math.random() * 4, v: 30 + Math.random() * 60, ph: Math.random() * 6 });
    x.lineWidth = 1;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.y -= b.v / 60;
      if (b.y < wy + 4) { bubbles.splice(i, 1); continue; }
      x.globalAlpha = 0.5; x.beginPath(); x.arc(b.x + Math.sin(t * 2 + b.ph) * 3, b.y, b.r, 0, 6.283); x.stroke();
    }
    x.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
}

// ---------- velocity marquees ----------
function marquees() {
  const rows = $$('.mq-row'); if (!rows.length) return;
  rows.forEach(r => { const kids = [...r.children]; let w = r.scrollWidth, n = 0; while (w < innerWidth * 2.2 && n < 8) { kids.forEach(k => r.appendChild(k.cloneNode(true))); w = r.scrollWidth; n++; } r.dataset.unit = (r.scrollWidth / (n + 1)).toFixed(1); });
  const st = rows.map(() => ({ x: 0 }));
  let lastY = scrollY, vel = 0, lastT = performance.now();
  const f = now => {
    requestAnimationFrame(f);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const dy = scrollY - lastY; lastY = scrollY; vel += (dy / Math.max(dt, 0.001) - vel) * 0.12;
    if (RM) return;
    rows.forEach((r, i) => {
      const box = r.getBoundingClientRect(); if (box.bottom < -50 || box.top > innerHeight + 50) return;
      const dir = +r.dataset.dir || 1, unit = +r.dataset.unit || 1000;
      st[i].x -= dir * (38 + Math.min(900, Math.abs(vel)) * 0.35) * dt * (vel < -5 ? -1 : 1);
      if (st[i].x < -unit) st[i].x += unit; if (st[i].x > 0) st[i].x -= unit;
      r.style.transform = `translate3d(${st[i].x.toFixed(1)}px,0,0) skewX(${cl(-vel * 0.004, -7, 7).toFixed(2)}deg)`;
    });
  };
  requestAnimationFrame(f);
}

// ---------- the horizontal track ----------
function track() {
  const sec = $('#uses'), rail = $('#ht-rail'), bar = $('#ht-prog'); if (!sec || !rail) return;
  const f = () => {
    requestAnimationFrame(f);
    if (innerWidth <= 860) { rail.style.transform = ''; return; }
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = prog(sec), max = rail.scrollWidth - innerWidth;
    rail.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  };
  requestAnimationFrame(f);
}

// ---------- the shared pool in "why not just" ----------
function pool() {
  const g = $('.wn-s .pool'); if (!g) return;
  const NS = 'http://www.w3.org/2000/svg', slots = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) slots.push([86 + c * 19, 98 + r * 16]);
  const notes = slots.map((s, i) => { const e = document.createElementNS(NS, 'rect'); e.setAttribute('width', 14); e.setAttribute('height', 10); e.setAttribute('rx', 2); if (i === 4) e.classList.add('am'); g.appendChild(e); return e; });
  let order = slots.map((_, i) => i);
  const place = () => notes.forEach((n, i) => { const [x, y] = slots[order[i]]; n.setAttribute('x', x); n.setAttribute('y', y); });
  place();
  notes.forEach(n => { n.style.transition = 'x .9s cubic-bezier(.2,.7,.1,1), y .9s cubic-bezier(.2,.7,.1,1)'; });
  if (!RM) setInterval(() => { for (let k = 0; k < 4; k++) { const a = (Math.random() * order.length) | 0, b = (Math.random() * order.length) | 0; [order[a], order[b]] = [order[b], order[a]]; } place(); }, 1400);
}

// ---------- rising notes: the deeper you go, the more of them ----------
function deepNotes() {
  if (RM) return;
  const cv = document.createElement('canvas'); cv.className = 'deep'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const x = cv.getContext('2d'); let W = 0, H = 0, dpr = 1; const ps = [];
  const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', size);
  let lastY = scrollY;
  const f = now => {
    requestAnimationFrame(f); if (document.hidden) return;
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0;
    const k = sm(0.16, 0.32, p) * (1 - sm(0.9, 0.97, p));
    const dy = scrollY - lastY; lastY = scrollY;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    if (k > 0.01 && Math.random() < 0.16 * k) ps.push({ x: Math.random() * W, y: H + 12, r: 1.2 + Math.random() * 3.2, v: 18 + Math.random() * 40, ph: Math.random() * 6, sq: Math.random() < 0.16 });
    const t = now / 1000;
    x.strokeStyle = '#f2efe6'; x.lineWidth = 1;
    for (let i = ps.length - 1; i >= 0; i--) {
      const b = ps[i]; b.y -= b.v / 60 + dy * 0.12;
      if (b.y < -20 || b.y > H + 40) { ps.splice(i, 1); continue; }
      x.globalAlpha = 0.22 * Math.max(k, 0.2);
      const bx = b.x + Math.sin(t * 1.6 + b.ph) * 4;
      if (b.sq) { x.strokeRect(bx - 5, b.y - 3.5, 10, 7); x.beginPath(); x.moveTo(bx - 3, b.y); x.lineTo(bx + 3, b.y); x.stroke(); }
      else { x.beginPath(); x.arc(bx, b.y, b.r, 0, 6.283); x.stroke(); }
    }
  };
  requestAnimationFrame(f);
}

// ---------- the lantern cursor and magnetic buttons (mouse only) ----------
function lantern() {
  if (RM || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const st = document.createElement('style');
  st.textContent = `.lt-dot,.lt-ring{position:fixed;left:0;top:0;pointer-events:none;z-index:95;border-radius:50%;translate:-50% -50%}
  .lt-dot{width:6px;height:6px;background:var(--amber)}
  .lt-ring{width:34px;height:34px;box-shadow:inset 0 0 0 1px rgba(242,239,230,.45);transition:width .3s,height .3s,box-shadow .3s}
  .lt-ring.big{width:58px;height:58px;box-shadow:inset 0 0 0 1px var(--amber)}`;
  document.head.appendChild(st);
  const d = document.createElement('div'), r = document.createElement('div'); d.className = 'lt-dot'; r.className = 'lt-ring'; document.body.append(d, r);
  let mx = -100, my = -100, rx = -100, ry = -100;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; d.style.transform = `translate(${mx}px,${my}px)`; r.classList.toggle('big', !!e.target.closest('a,button,input,textarea,.qa')); }, { passive: true });
  const f = () => { rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16; r.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px)`; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const q = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - q.left - q.width / 2) * 0.16).toFixed(1)}px ${((e.clientY - q.top - q.height / 2) * 0.28).toFixed(1)}px`; });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

export function deep() { dive(); marquees(); track(); pool(); deepNotes(); lantern(); }
