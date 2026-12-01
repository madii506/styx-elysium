// shared by every page: the chain, the marks, the frame loop, the nav, reveals, smooth scroll, the chapter rail, small helpers
import { WM, S } from './glyphs.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const PHONE = matchMedia('(max-width: 760px)').matches;

export const CHAIN = {
  id: 99901, hex: '0x1863d', name: 'Elysium',
  rpc: 'https://rpc.elysium.kinetiq.xyz',
  explorer: 'https://elysium.kinetiq.xyz',
  bridge: 'https://elysium.kinetiq.xyz/bridge',
};
export const VAULT = '0x89d3042390204f57b8b4F8949D3c2203E4002164';
export const TOKENS = {
  HYPE: { sym: 'HYPE', decimals: 18, native: true },
  USDC: { sym: 'USDC', decimals: 6, address: '0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65' },
};
export const txUrl = h => `${CHAIN.explorer}/tx/${h}`;
export const addrUrl = a => `${CHAIN.explorer}/address/${a}`;

// ---------- formatting ----------
export const short = (h, a = 6, b = 4) => h && h.length > a + b + 2 ? h.slice(0, a) + '…' + h.slice(-b) : (h || '');
export const fmt = (v, dp = 2) => v == null || !isFinite(v) ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const fmtInt = v => v == null ? '' : Math.round(v).toLocaleString('en-US');
export function smart(v) { // a figure with as many decimals as it deserves
  if (v == null || !isFinite(v)) return '';
  const a = Math.abs(v);
  return fmt(v, a >= 1000 ? 0 : a >= 1 ? 2 : a >= 0.01 ? 4 : 6);
}
export function ago(sec) {
  if (sec == null || !isFinite(sec)) return '';
  sec = Math.max(0, Math.round(sec));
  if (sec < 60) return sec + 's ago';
  if (sec < 3600) return Math.floor(sec / 60) + 'm ago';
  if (sec < 86400) return Math.floor(sec / 3600) + 'h ago';
  return Math.floor(sec / 86400) + 'd ago';
}
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const isAddr = s => /^0x[0-9a-fA-F]{40}$/.test(String(s || '').trim());

// amounts as integer strings, never floats
export function toUnits(str, dec) {
  str = String(str || '').trim().replace(/,/g, '');
  if (!/^\d*\.?\d*$/.test(str) || str === '' || str === '.') return null;
  let [i, f = ''] = str.split('.');
  if (f.length > dec) return null;
  const s = (i.replace(/^0+/, '') || '0') + f.padEnd(dec, '0');
  const n = BigInt(s); return n > 0n ? n : null;
}
export function fromUnits(n, dec, dp = 4) {
  n = BigInt(n); const neg = n < 0n; if (neg) n = -n;
  const base = 10n ** BigInt(dec), i = n / base, f = n % base;
  let fs = f.toString().padStart(dec, '0').slice(0, dp).replace(/0+$/, '');
  return (neg ? '-' : '') + i.toLocaleString('en-US') + (fs ? '.' + fs : '');
}

// ---------- api ----------
export async function api(path, ms = 12000, opts = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(path, { signal: c.signal, cache: 'no-store', ...opts });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  } finally { clearTimeout(t); }
}
let cfgP = null;
export const config = () => cfgP || (cfgP = api('/api/config', 8000).catch(() => ({})));
// one poll of /api/status for the whole page (nav block, live strip, app cards); null means Elysium did not answer
const stSubs = new Set(); let stLast, stT = 0, stBusy = false;
export function liveStatus(fn) { stSubs.add(fn); if (stLast !== undefined) fn(stLast); else if (!stBusy) pollStatus(); return () => stSubs.delete(fn); }
export function refreshStatus() { clearTimeout(stT); if (!stBusy) pollStatus(); }
async function pollStatus() {
  stBusy = true; let ok = false;
  try { const s = await api('/api/status', 10000); ok = !!(s && s.block); stLast = ok ? s : null; } catch (e) { stLast = null; }
  stBusy = false; stSubs.forEach(f => { try { f(stLast); } catch (e) { console.warn(e); } });
  clearTimeout(stT); stT = setTimeout(pollStatus, document.hidden ? 30000 : ok ? 6000 : 30000);
}

// ---------- pay links: the request rides in the #fragment, which browsers never send to a server ----------
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
export function payLink(req) {
  const o = { v: 1, to: req.to, tok: req.tok, amt: req.amt };
  if (req.memo) o.memo = String(req.memo).slice(0, 80);
  return `${location.origin}/app#pay=${b64u(JSON.stringify(o))}`;
}
export function readPayLink(s) {
  try {
    const m = String(s || '').match(/#pay=([A-Za-z0-9_-]+)/) || String(s || '').match(/^([A-Za-z0-9_-]{20,})$/);
    if (!m) return null;
    const o = JSON.parse(unb64u(m[1]));
    if (o.v !== 1 || !isAddr(o.to) || !TOKENS[o.tok] || toUnits(o.amt, TOKENS[o.tok].decimals) == null) return null;
    return { to: o.to, tok: o.tok, amt: String(o.amt), memo: o.memo ? String(o.memo).slice(0, 80) : '' };
  } catch (e) { return null; }
}

// ---------- marks ----------
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;
// the waterline signature: solid above the line, engraved stripes below. Returns the svg and a ripple ticker.
export function waterline(g = WM, o = {}) {
  const id = 'wl' + (++uid), H = g.h, period = (o.period || 0.055) * H, duty = o.duty || 0.52, gap = (o.gap || 0.03) * H;
  const wl = g.wl, pad = o.pad || 0;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${g.x - pad} ${g.y - pad} ${g.w + pad * 2} ${g.h + pad * 2}`);
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'STYX');
  const rows = []; let y = wl + gap / 2;
  while (y < g.y + g.h + 4) { rows.push(y); y += period; }
  // the clips stay still and the letters move inside them: the top can rise out of the water,
  // and every stripe below can slide on its own, like a reflection on moving water
  svg.innerHTML = `<defs><path id="${id}p" d="${g.d}"/><clipPath id="${id}a"><rect x="${g.x - 400}" y="${g.y - 400}" width="${g.w + 800}" height="${wl - gap / 2 - g.y + 400}"/></clipPath>` +
    rows.map((r, i) => `<clipPath id="${id}r${i}"><rect x="${g.x - 400}" y="${r.toFixed(1)}" width="${g.w + 800}" height="${(period * duty).toFixed(1)}"/></clipPath>`).join('') + `</defs>` +
    `<g clip-path="url(#${id}a)"><use href="#${id}p" class="solid"/></g>` +
    rows.map((r, i) => `<g clip-path="url(#${id}r${i})"><use href="#${id}p" class="rip"/></g>`).join('');
  const solid = svg.querySelector('.solid'), rips = [...svg.querySelectorAll('.rip')];
  const fill = o.fill; if (fill) svg.querySelectorAll('use').forEach(u => u.setAttribute('fill', fill));
  let e0 = -1;                       // entrance start, -1 = already in
  const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
  return {
    svg, wlFrac: (wl - (g.y - pad)) / (g.h + pad * 2), aspect: (g.w + pad * 2) / (g.h + pad * 2),
    enter() { e0 = performance.now(); solid.setAttribute('transform', `translate(0 ${(g.h * 0.75).toFixed(1)})`); rips.forEach((u, i) => u.setAttribute('transform', `translate(${((i % 2 ? 1 : -1) * g.w * 1.3).toFixed(1)} 0)`)); },
    tick(t, amp = 1) {
      const now = performance.now(), el = e0 < 0 ? 1e9 : now - e0;
      if (e0 >= 0) { const u = ease((el - 420) / 900); solid.setAttribute('transform', `translate(0 ${((1 - u) * g.h * 0.75).toFixed(1)})`); if (el > 1500) { e0 = -1; solid.removeAttribute('transform'); } }
      for (let i = 0; i < rips.length; i++) {
        const k = (i + 1) / rips.length;
        let dx = (Math.sin(t * 1.25 + i * 0.85) * k * k * 0.03 + Math.sin(t * 0.6 + i * 2.1) * 0.006) * g.w * amp;
        if (e0 >= 0) dx += (1 - ease((el - i * 70) / 800)) * (i % 2 ? 1 : -1) * g.w * 1.3;
        rips[i].setAttribute('transform', `translate(${dx.toFixed(1)} 0)`);
      }
    },
  };
}
export const markS = (o = {}) => waterline(S, { period: 0.11, duty: 0.56, gap: 0.05, ...o });

// ---------- one frame loop for the whole page ----------
// Every animation registers here instead of running its own requestAnimationFrame. A job tied to an element only
// runs while that element is near the viewport, and nothing runs while the tab is hidden.
const jobs = new Set(); let rafId = 0;
function loop(now) {
  rafId = requestAnimationFrame(loop);
  if (lenis) lenis.raf(now);
  if (document.hidden) return;
  for (const j of jobs) if (j.on && now - j.last >= j.gap) { j.last = now; try { j.fn(now); } catch (e) { console.warn(e); jobs.delete(j); } }
}
export function onFrame(fn, el, fps = 60) {
  const j = { fn, on: !el, last: 0, gap: 1000 / fps - 2 };
  if (el) new IntersectionObserver(es => { j.on = es[es.length - 1].isIntersecting; }, { rootMargin: '120px 0px' }).observe(el);
  jobs.add(j); if (!rafId) rafId = requestAnimationFrame(loop);
  return () => jobs.delete(j);
}
// layout-dependent numbers are measured here, never inside a frame
const measures = new Set(); let mt = 0;
export function onMeasure(fn) { measures.add(fn); fn(); return () => measures.delete(fn); }
export function remeasure() { clearTimeout(mt); mt = setTimeout(() => measures.forEach(f => { try { f(); } catch (e) { console.warn(e); } }), 60); }
addEventListener('resize', remeasure);
addEventListener('load', remeasure);
if (document.fonts) document.fonts.ready.then(remeasure);
if (window.ResizeObserver) new ResizeObserver(remeasure).observe(document.documentElement);
export const docTop = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

// ---------- nav ----------
export function nav() {
  const n = $('.nav'); if (!n) return;
  const mk = $('.nav-mark', n); if (mk && !mk.querySelector('svg')) { const m = markS({ fill: '#f2efe6' }); mk.prepend(m.svg); }
  let last = 0;
  const on = () => {
    const y = scrollY; n.classList.toggle('solid', y > 30);
    n.classList.toggle('tuck', y > 400 && y > last + 4 && !document.body.classList.contains('menu'));
    if (y < last - 4) n.classList.remove('tuck');
    last = y;
  };
  addEventListener('scroll', on, { passive: true }); on();
  const b = $('.nav-menu');
  if (b) b.addEventListener('click', () => { const o = document.body.classList.toggle('menu'); b.setAttribute('aria-expanded', o); if (lenis) o ? lenis.stop() : lenis.start(); });
  $$('.sheet a').forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu'); if (lenis) lenis.start(); }));
  // mark the section we are in
  const links = $$('.nav-links a[href^="#"]');
  if (links.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }
}

// ---------- smooth scroll ----------
export let lenis = null;
export function smooth() {
  if (RM || !window.Lenis) return;
  lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
  if (!rafId) rafId = requestAnimationFrame(loop);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const h = a.getAttribute('href'); if (h.length < 2) return;
    const t = document.querySelector(h); if (!t) return;
    e.preventDefault(); lenis.scrollTo(t, { offset: -10, duration: 1.5, easing: u => 1 - Math.pow(1 - u, 4) }); history.replaceState(null, '', h);
  });
}

// ---------- reveals ----------
export function splitWords(el) {
  if (el.dataset.split) return; el.dataset.split = 1;
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const parts = c.textContent.split(/(\s+)/); const f = document.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(p)); return; }
          const w = document.createElement('span'); w.className = 'w'; const s = document.createElement('span'); s.textContent = p; s.style.setProperty('--i', i++); w.appendChild(s); f.appendChild(w);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && !c.classList.contains('w')) {
        if (c.classList.contains('wl') || c.tagName === 'BR') { if (c.tagName !== 'BR') { const w = document.createElement('span'); w.className = 'w'; const s = document.createElement('span'); s.style.setProperty('--i', i++); c.replaceWith(w); s.appendChild(c); w.appendChild(s); } }
        else walk(c);
      }
    });
  };
  walk(el);
}
export function reveal(root = document) {
  $$('.split', root).forEach(splitWords);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vis'); e.target.dispatchEvent(new CustomEvent('vis')); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.rv,.split,[data-vis]', root).forEach(el => io.observe(el));
  // backstop: never leave anything hidden if the observer is late (print, odd browsers, screenshots)
  setTimeout(() => $$('.rv,.split', root).forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('vis'); }), 2500);
}

// ---------- numbers ----------
export function countUp(el, to, fmtFn = fmtInt, dur = 1100) {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (RM || from === to) { el.textContent = fmtFn(to); return; }
  const t0 = performance.now();
  const step = now => { const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3); el.textContent = fmtFn(from + (to - from) * e); if (u < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  setTimeout(() => { el.textContent = fmtFn(to); }, dur + 400);
}

// ---------- the chapter rail: a depth gauge whose ticks are the chapters ----------
export function rail() {
  const chs = $$('[data-chapter]'); if (!chs.length) return;
  const g = document.createElement('nav'); g.className = 'rail'; g.setAttribute('aria-label', 'Chapters');
  g.innerHTML = '<i class="rail-line"></i>' + chs.map((c, i) => `<a class="rail-t" href="#${c.id}"><span>${esc(c.dataset.chapter)}</span></a>`).join('') + '<div class="mk"><b></b><span></span></div>';
  document.body.appendChild(g);
  const ticks = $$('.rail-t', g), mk = $('.mk', g), name = $('.mk span', g), depth = $('.mk b', g);
  let tops = [], max = 1;
  onMeasure(() => { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); tops = chs.map(c => docTop(c)); ticks.forEach((t, i) => { t.style.top = (Math.min(1, tops[i] / max) * 100).toFixed(2) + '%'; }); });
  let lastP = -1;
  onFrame(() => {
    const y = scrollY, p = Math.min(1, y / max); if (Math.abs(p - lastP) < 0.0004) return; lastP = p;
    mk.style.transform = `translateY(${(p * g.clientHeight).toFixed(1)}px)`;
    let cur = -1; for (let i = 0; i < tops.length; i++) if (y + innerHeight * 0.4 >= tops[i]) cur = i;
    ticks.forEach((t, i) => t.classList.toggle('on', i === cur));
    name.textContent = cur >= 0 ? chs[cur].dataset.chapter : ''; depth.textContent = (p < 0.004 ? '0' : '−' + Math.round(p * 120)) + ' m';
    g.classList.toggle('on', y > innerHeight * 0.55 && !document.body.classList.contains('gated'));
  });
}
export const gauge = rail;

// ---------- clipboard ----------
export async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); } catch (e) {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove();
  }
  if (btn) { const o = btn.dataset.label || btn.textContent; btn.dataset.label = o; btn.textContent = 'Copied'; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = o; }, 1400); }
}

export const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
export const OUT = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11 11 5M6 5h5v5"/></svg>';

export function boot() {
  smooth(); reveal();
  const gr = document.createElement('div'); gr.className = 'grain'; document.body.appendChild(gr);
}
