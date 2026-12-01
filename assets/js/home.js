// the home page: hero river, live strip, the sinking record, the crossing stage, pay links, payroll, the river feed, the ferry dial
import { $, $$, RM, PHONE, CHAIN, VAULT, TOKENS, api, config, boot, rail, onFrame, liveStatus, refreshStatus, waterline, markS, countUp, fmt, fmtInt, smart, short, ago, esc, isAddr, toUnits, payLink, copy, txUrl, addrUrl, OUT, splitWords, lenis } from './core.js?v=2';
import { river } from './scene.js?v=2';
import { deep, scramble } from './deep.js?v=2';
import { W, onWallet, openPicker, reconnect } from './wallet.js?v=2';
import { navbar } from './navbar.js?v=2';

boot(); navbar(); rail(); deep(); reconnect();
let CWk = null, ripBoost = 0, lastStatus = null;

// =====================================================================================  the gate: Enter, or connect and enter
// The hero is the front door. Scrolling stays locked until you enter, by button or by connecting a wallet.
// Deep links (#anything), ?enter, and a visit that already entered this session go straight in.
const body = document.body;
const gateSeen = (() => { try { return sessionStorage.getItem('styx:in') === '1'; } catch (e) { return false; } })();
if (gateSeen || location.hash.length > 1 || new URLSearchParams(location.search).has('enter')) body.classList.remove('gated');
if (body.classList.contains('gated') && lenis) lenis.stop();
function enter() {
  if (!body.classList.contains('gated') || body.classList.contains('entering')) return;
  try { sessionStorage.setItem('styx:in', '1'); } catch (e) {}
  body.classList.add('entering'); ripBoost = 1;
  setTimeout(() => { body.classList.remove('gated', 'entering'); if (lenis) lenis.start(); dispatchEvent(new Event('resize')); }, RM ? 0 : 520);
}
$('#g-enter').addEventListener('click', enter);
$('#g-connect').addEventListener('click', async () => { if (W.addr) return enter(); const ok = await openPicker(); if (ok) enter(); });
addEventListener('keydown', e => { if (e.key === 'Enter' && body.classList.contains('gated') && !document.querySelector('.modal:not([hidden])')) enter(); });
// a wheel or swipe on the locked page enters too, so nobody is ever stuck
let gateWheel = 0;
addEventListener('wheel', e => { if (body.classList.contains('gated') && e.deltaY > 0 && (gateWheel += e.deltaY) > 260) enter(); }, { passive: true });
let ty = null; addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => { if (ty != null && body.classList.contains('gated') && ty - e.touches[0].clientY > 90) { ty = null; enter(); } }, { passive: true });
onWallet(w => { const b = $('#g-connect'); if (b) b.lastChild.textContent = w.addr ? short(w.addr, 6, 4) + ' · enter' : 'Connect wallet'; if (w.addr) peekMine(); });

// =====================================================================================  hero
const heroEl = $('.hero'), wordBox = $('#hero-word'), copyEl = $('#hero-copy');
const WMk = waterline(undefined, { period: 0.062, duty: 0.52, gap: 0.03 });
wordBox.appendChild(WMk.svg);

function heroLayout(W, H) {
  const wide = W >= 900;
  if (wide) {
    const s = Math.max(0.72, Math.min(1.15, W / 1440));
    const wmW = Math.min(W * 0.42, 680), wmH = wmW / WMk.aspect, cx = W * 0.715;
    const copyH = copyEl.offsetHeight || 200;
    const WL = Math.round(Math.max(H * 0.42, Math.min(H * 0.6, H - (wmH * (1 - WMk.wlFrac) + 34 + copyH + 46))));
    const top = WL - WMk.wlFrac * wmH;
    Object.assign(wordBox.style, { width: wmW + 'px', left: (cx - wmW / 2) + 'px', top: top + 'px', transform: 'none' });
    const cw = Math.min(640, W * 0.48);
    Object.assign(copyEl.style, { left: (cx - cw / 2) + 'px', right: 'auto', width: cw + 'px', top: (top + wmH + 34) + 'px', padding: '0' });
    const fy = WL + (H - WL) * 0.36, fmid = W * 0.27;
    return {
      WL, s,
      ridges: [
        { peaks: [[0.12, 0.40, 0.08], [0.29, 0.33, 0.065], [0.4, 0.17, 0.05]], angle: 90, gap: 6, ha: 0.18, oa: 0.45, ow: 1, lw: 0.7, depth: 0.2, rough: 6 },
        { peaks: [[0.06, 0.36, 0.055], [0.18, 0.5, 0.042], [0.28, 0.28, 0.045], [0.37, 0.17, 0.045], [0.44, 0.06, 0.035]], angle: 72, gap: 4.2, ha: 0.34, oa: 0.85, ow: 1.4, depth: 0.5, rough: 7 },
        { peaks: [[0.02, 0.25, 0.045], [0.13, 0.31, 0.04], [0.24, 0.14, 0.045], [0.38, 0.05, 0.04]], angle: -62, gap: 3.4, ha: 0.5, cross: 0.28, oa: 0.95, ow: 1.5, depth: 0.85, rough: 5 },
      ],
      moon: { x: W * 0.6, y: Math.max(110, H * 0.17), r: Math.max(18, Math.min(32, H * 0.034)) },
      stars: 48, starMaxY: WL * 0.66, starOk: (x, y) => !(x > cx - wmW / 2 - 30 && x < cx + wmW / 2 + 30 && y > top - 40) && y > 80,
      mist: [[W * 0.02, W * 0.34, WL - 12, 0.55, 5], [W * 0.12, W * 0.5, WL - 22, 0.4, 3], [W * 0.28, W * 0.6, WL - 8, 0.5, 6], [0, W * 0.2, WL - 30, 0.3, 4]],
      ferry: { x0: W * 0.12, x1: W * 0.42, y: fy, s: 0.82 * s, T: 40 },
      clear: [{ x0: cx - cw / 2 - 40, y0: WL + 8, x1: W + 300, y1: H + 300, f: 150, fy: 0.2 }],
      density: (x, y) => Math.min(1, 0.16 + 0.9 * Math.exp(-(((x - fmid) / (W * 0.2)) ** 2)) * Math.exp(-(((y - fy - 20) / ((H - WL) * 0.3)) ** 2)) + 0.7 * Math.exp(-(((x - W * 0.2) / (W * 0.3)) ** 2)) * Math.exp(-(((y - WL) / 26) ** 2))),
      notes: true,
    };
  }
  // phone and narrow screens: the word on the water, the copy under it, the ferry at the bottom
  const wmW = W * 0.84, wmH = wmW / WMk.aspect;
  const copyH = copyEl.offsetHeight || 260;
  const WL = Math.round(Math.max(H * 0.3, Math.min(H * 0.38, H - (wmH * (1 - WMk.wlFrac) + 28 + copyH + 150))));
  const top = WL - WMk.wlFrac * wmH;
  Object.assign(wordBox.style, { width: wmW + 'px', left: ((W - wmW) / 2) + 'px', top: top + 'px', transform: 'none' });
  const ctop = top + wmH + 26;
  Object.assign(copyEl.style, { left: '0', right: '0', width: 'auto', top: ctop + 'px', padding: '' });
  const fy = Math.min(H - 70, Math.max(ctop + copyH + 96, H - 110));
  return {
    WL, s: 0.75,
    ridges: [
      { peaks: [[-0.02, 0.62, 0.06], [1.02, 0.7, 0.06]], angle: 90, gap: 5, ha: 0.2, oa: 0.45, ow: 1, lw: 0.7, depth: 0.2, rough: 4 },
      { peaks: [[-0.04, 0.5, 0.05], [0.04, 0.3, 0.03], [0.97, 0.36, 0.03], [1.04, 0.56, 0.05]], angle: 72, gap: 3.6, ha: 0.34, oa: 0.85, ow: 1.2, depth: 0.5, rough: 4 },
    ],
    moon: { x: W * 0.76, y: Math.max(96, WL * 0.36), r: 16 },
    stars: 22, starMaxY: WL * 0.6, starOk: (x, y) => y > 76,
    mist: [[W * 0.02, W * 0.4, WL - 10, 0.5, 4], [W * 0.6, W, WL - 14, 0.45, 3]],
    ferry: { x0: W * 0.2, x1: W * 0.8, y: fy, s: 0.42, T: 30 },
    clear: [{ x0: 10, y0: ctop - 14, x1: W - 10, y1: ctop + copyH + 14, f: 46, fy: 0.6 }],
    density: (x, y) => Math.min(1, 0.22 + 0.7 * Math.exp(-(((y - fy) / 60) ** 2)) + 0.5 * Math.exp(-(((y - WL) / 24) ** 2))),
    notes: true,
  };
}
const hero = river($('#hero-c'), heroLayout, { seed: 5 });
document.fonts && document.fonts.ready.then(() => dispatchEvent(new Event('resize')));

// the wordmark's lower half ripples like a reflection; entering sends one big ripple through it
if (!RM) onFrame(now => { ripBoost *= 0.965; WMk.tick(now / 1000, 1 + ripBoost * 5); }, heroEl, 40);
// scroll: the cliffs and stars lag behind, the word and the copy drift and fade
addEventListener('scroll', () => {
  const y = scrollY; if (y > innerHeight * 1.2) return;
  hero.setScroll(y);
  const k = Math.min(1, y / (innerHeight * 0.75));
  wordBox.style.translate = `0 ${(y * 0.22).toFixed(1)}px`; copyEl.style.translate = `0 ${(y * 0.12).toFixed(1)}px`;
  copyEl.style.opacity = String(1 - k * 0.9);
}, { passive: true });

// =====================================================================================  live strip
const liveIn = $('#live-in');
let liveBuilt = false;
liveStatus(s => {
  if (s && s.block) {
    lastStatus = s; crowd();
    if (!liveBuilt) {
      liveIn.innerHTML = `<div class="lbl"><span class="dot blink"></span>Live · Elysium</div>
        <div class="cell"><small>Block</small><b id="lv-block"></b></div>
        <div class="cell"><small>Gas</small><b><span id="lv-gas"></span><em>gwei</em></b></div>
        <div class="cell"><small>Notes in the vault</small><b id="lv-notes"></b></div>
        <div class="cell"><small>HYPE in the vault</small><b id="lv-hype"></b></div>
        <div class="cell"><small>USDC in the vault</small><b id="lv-usdc"></b></div>`;
      liveBuilt = true;
    }
    countUp($('#lv-block'), s.block, fmtInt, 900);
    $('#lv-gas').textContent = s.gasGwei == null ? '—' : smart(s.gasGwei);
    const v = s.vault || {};
    v.notes == null ? ($('#lv-notes').textContent = '—') : countUp($('#lv-notes'), v.notes, fmtInt);
    v.hype == null ? ($('#lv-hype').textContent = '—') : countUp($('#lv-hype'), v.hype, x => fmt(x, 2));
    v.usdc == null ? ($('#lv-usdc').textContent = '—') : countUp($('#lv-usdc'), v.usdc, x => fmt(x, 2));
  } else {
    liveBuilt = false;
    liveIn.innerHTML = `<div class="quiet"><span class="chip"><span class="dot off"></span>River offline</span><span style="flex:1;color:var(--ink3);font-size:14px">Elysium's RPC didn't answer this time.</span><button class="btn btn-sm btn-ghost" id="live-retry" type="button">Retry ↻</button></div>`;
    $('#live-retry').onclick = () => { liveIn.innerHTML = `<div class="quiet"><span class="chip"><span class="dot blink"></span>Reading Elysium</span></div>`; refreshStatus(); };
  }
});

// =====================================================================================  01: the record sinks
const sees = $('#sees-card');
const segB = $$('.seg button', sees);
const setSunk = on => { sees.classList.toggle('sunk', on); segB.forEach(b => b.classList.toggle('on', (+b.dataset.s === 1) === on)); if (on) $$('.remains span:last-child', sees).forEach((e, i) => setTimeout(() => scramble(e, e.dataset.v || (e.dataset.v = e.textContent), 900), 300 + i * 150)); };
segB.forEach(b => b.addEventListener('click', () => { autoSink = false; setSunk(b.dataset.s === '1'); }));
let autoSink = true;
sees.addEventListener('vis', () => setTimeout(() => { if (autoSink) setSunk(true); }, 1300));

// =====================================================================================  02: the crossing stage
const stage = $('#stage');
stage.innerHTML = `<svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">
<defs>
  <pattern id="dg" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(62)"><rect width="1" height="5" fill="#f2efe6" opacity=".55"/></pattern>
  <pattern id="dg2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-58)"><rect width="1" height="7" fill="#f2efe6" opacity=".38"/></pattern>
  <pattern id="hz" width="8" height="4" patternUnits="userSpaceOnUse"><rect width="8" height="2" fill="#f2efe6"/></pattern>
  <pattern id="hza" width="8" height="4" patternUnits="userSpaceOnUse"><rect width="8" height="2" fill="#ffb547"/></pattern>
</defs>
<g class="sky" stroke="#f2efe6" stroke-width=".9">${[[90, 70], [180, 40], [260, 96], [340, 52], [420, 84], [470, 34], [540, 66], [130, 110], [380, 120]].map(([x, y], i) => `<path opacity="${0.35 + (i % 3) * 0.2}" d="M${x - 2.4} ${y}h4.8M${x} ${y - 2.4}v4.8"/>`).join('')}</g>
<path d="M0 250V168l26-12 30 14 26 22 34 58z" fill="#1b2565"/><path d="M0 250V168l26-12 30 14 26 22 34 58z" fill="url(#dg)"/><path d="M0 168l26-12 30 14 26 22 34 58" fill="none" stroke="#f2efe6" stroke-width="1.5"/>
<path d="M600 250V158l-30-10-28 22-30 26-28 54z" fill="#1b2565"/><path d="M600 250V158l-30-10-28 22-30 26-28 54z" fill="url(#dg2)"/><path d="M600 158l-30-10-28 22-30 26-28 54" fill="none" stroke="#f2efe6" stroke-width="1.5"/>
<g class="wv" stroke="#f2efe6" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => { const y = 262 + i * (10 + i * 1.5); let s = ''; for (let x = -40 + ((i * 37) % 50); x < 640; x += 60 + ((i * 13 + x) % 40)) s += `M${x} ${y}h${18 + ((x + i * 7) % 30)}`; return `<path d="${s}" stroke-width="${0.8 + i * 0.05}" opacity="${0.5 - i * 0.03}"/>`; }).join('')}</g>
<line x1="0" y1="250" x2="600" y2="250" stroke="#f2efe6" stroke-width="1.4"/>
<text x="300" y="306" text-anchor="middle" class="lab">THE VAULT</text>
<g class="tree" fill="none" stroke="#f2efe6" stroke-width="1.2" opacity=".75">
  <path d="M300 318v22M300 340H200v40M300 340h100v40M200 380h-50v40M200 380h50v40M400 380h-50v40M400 380h50v40M150 420h-25v40M150 420h25v40M250 420h-25v40M250 420h25v40M350 420h-25v40M350 420h25v40M450 420h-25v40M450 420h25v40"/>
  <circle cx="300" cy="318" r="5" fill="#1b2565"/>
</g>
${[125, 175, 225, 275, 325, 375, 425, 475].map((x, i) => `<g class="leaf" id="lf${i}" transform="translate(${x} 472)"><rect x="-16" y="-11" width="32" height="22" rx="3" fill="#1b2565" stroke="#f2efe6" stroke-width="1.3"/><rect class="fillr" x="-12" y="-7" width="24" height="14" fill="url(#hza)" opacity="0"/><path class="xx" d="M-10 -8 10 8M10 -8 -10 8" stroke="#ffb547" stroke-width="2" stroke-dasharray="30" stroke-dashoffset="30"/></g>`).join('')}
<text x="300" y="526" text-anchor="middle" class="lab">sealed notes</text>
<g id="relay" transform="translate(300 250)"><path d="M0 0v-30" stroke="#f2efe6" stroke-width="1.6"/><path d="M0 -30l16 6-16 6z" fill="#f2efe6"/><circle class="ping" r="10" fill="none" stroke="#ffb547" stroke-width="1.4" opacity="0"/><text y="-40" text-anchor="middle" class="lab">relay</text></g>
<g id="coinA" transform="translate(64 136)"><circle r="12" fill="#1b2565" stroke="#f2efe6" stroke-width="1.6"/><circle r="6" fill="none" stroke="#ffb547" stroke-width="1.4"/></g>
<g id="coinB" transform="translate(540 136)" opacity="0"><circle r="12" fill="#1b2565" stroke="#f2efe6" stroke-width="1.6"/><circle r="6" fill="none" stroke="#ffb547" stroke-width="1.4"/></g>
<g id="noteA" transform="translate(64 96)" opacity="0"><rect x="-26" y="-15" width="52" height="30" rx="4" fill="#1b2565" stroke="#f2efe6" stroke-width="1.4"/><rect x="-19" y="-8" width="38" height="16" fill="url(#hz)"/><text y="-24" text-anchor="middle" class="lab">your note</text></g>
<g id="noteB" transform="translate(540 96)" opacity="0"><rect x="-26" y="-15" width="52" height="30" rx="4" fill="#1b2565" stroke="#f2efe6" stroke-width="1.4"/><rect x="-19" y="-8" width="38" height="16" fill="url(#hza)"/><text y="-24" text-anchor="middle" class="lab">their note</text></g>
<g id="addrB" transform="translate(540 186)" opacity="0"><text text-anchor="middle" class="lab" style="fill:#f2efe6">0x… any address</text></g>
<g id="toll" opacity="0"><text x="470" y="236" text-anchor="middle" class="lab" style="fill:#ffb547">0.5% toll</text></g>
<g id="boat" transform="translate(150 244)">
  <path d="M-60 -9C-48 -2 48 -2 62 -10 56 3 38 10 0 10-37 10-54 4-60 -9z" fill="#1b2565" stroke="#f2efe6" stroke-width="1.6"/>
  <path d="M-56 -5C-40 0 40 0 58 -6M-50 0C-30 4 30 4 52 0M-40 5C-20 8 20 8 40 5" stroke="#f2efe6" stroke-width=".9" opacity=".7" fill="none"/>
  <path d="M44 -6 28 -78" stroke="#f2efe6" stroke-width="2" stroke-linecap="round"/>
  <g transform="translate(27 -74)"><path d="M-5 0h10l2 4h-14z" fill="none" stroke="#f2efe6" stroke-width="1.2"/><rect class="lamp" x="-5.5" y="4" width="11" height="13" fill="#ffb547" stroke="#f2efe6" stroke-width="1.2"/><path d="M-7 17h14l-2 3h-10z" fill="none" stroke="#f2efe6" stroke-width="1.2"/></g>
  <g id="cargo" opacity="0" transform="translate(-14 -16)"><rect x="-14" y="-9" width="28" height="18" rx="2" fill="#1b2565" stroke="#f2efe6" stroke-width="1.3"/><rect x="-10" y="-5" width="20" height="10" fill="url(#hz)"/></g>
  <g id="seal" opacity="0" transform="translate(-14 -52)"><circle r="13" fill="#1b2565" stroke="#ffb547" stroke-width="1.6"/><path d="M-6 0l4 4 8-8" fill="none" stroke="#ffb547" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><text y="-20" text-anchor="middle" class="lab" style="fill:#ffb547">proof</text></g>
  <g stroke="#ffb547" stroke-linecap="round"><path d="M21 16h12" stroke-width="1.6" opacity=".8"/><path d="M19 22h16" stroke-width="1.8" opacity=".55"/><path d="M17 29h20" stroke-width="2" opacity=".35"/></g>
</g>
</svg><span class="stage-cap">the river, from the side</span><div class="stage-dots"><i class="on"></i><i></i><i></i><i></i></div>`;
const st = id => stage.querySelector('#' + id);
const css = document.createElement('style');
css.textContent = `#stage .lab{font:500 10px var(--mono);letter-spacing:.14em;fill:rgba(242,239,230,.55);text-transform:uppercase}
#stage .wv{animation:wv 9s linear infinite}@keyframes wv{to{transform:translateX(-60px)}}
#stage .lamp{animation:lamp 1.1s steps(3) infinite}@keyframes lamp{33%{fill:#ffd27e}66%{fill:#ffc25f}}
#stage .leaf .fillr,#stage .leaf .xx{transition:opacity .6s,stroke-dashoffset .8s}
#stage .leaf.full .fillr{opacity:1}#stage .leaf.spent .xx{stroke-dashoffset:0}#stage .leaf.spent .fillr{opacity:.35}`;
document.head.appendChild(css);

const tween = (dur, fn, token) => new Promise(res => {
  if (RM) { fn(1); return res(); }
  const t0 = performance.now();
  const f = now => { if (token.dead) return res(); const u = Math.min(1, (now - t0) / dur); fn(u); u < 1 ? requestAnimationFrame(f) : res(); };
  requestAnimationFrame(f);
});
const io3 = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const setT = (el, x, y, s = 1) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${s !== 1 ? ` scale(${s.toFixed(3)})` : ''}`);
const op = (el, v) => el.setAttribute('opacity', String(v));
const leaf = i => st('lf' + i);
let token = { dead: false }, cur = 0;
function base(n) { // the state at the START of step n
  const A = st('coinA'), B = st('coinB'), nA = st('noteA'), nB = st('noteB'), boat = st('boat'), cargo = st('cargo'), seal = st('seal'), adr = st('addrB'), toll = st('toll');
  setT(A, 64, 136); op(A, n <= 1 ? 1 : 0);
  op(nA, n >= 2 ? 1 : 0); op(nB, n >= 4 ? 1 : 0); op(B, 0); op(adr, 0); op(toll, 0);
  setT(boat, n >= 3 ? 450 : 150, 244); op(cargo, n === 3 ? 1 : 0); op(seal, n === 3 ? 1 : 0);
  leaf(3).classList.toggle('full', n >= 2); leaf(3).classList.toggle('spent', n >= 4);
  leaf(6).classList.toggle('full', n >= 4);
  if (n >= 3) op(nA, 0);
  setT(B, 540, 136);
}
async function play(n) {
  token.dead = true; token = { dead: false }; const tk = token;
  base(n); cur = n;
  $$('.stage-dots i', stage).forEach((d, i) => d.classList.toggle('on', i < n));
  const A = st('coinA'), B = st('coinB'), nA = st('noteA'), nB = st('noteB'), boat = st('boat'), cargo = st('cargo'), seal = st('seal'), adr = st('addrB'), toll = st('toll'), ping = stage.querySelector('.ping');
  if (n === 1) { // the coin drops into the water and becomes a sealed leaf
    await tween(500, u => op(A, 1), tk);
    await tween(1500, u => { const e = io3(u); const x = 64 + (275 - 64) * e, y = 136 + (472 - 136) * (e * e); setT(A, x, y, 1 - 0.35 * e); }, tk);
    if (tk.dead) return; op(A, 0); leaf(3).classList.add('full');
    await tween(500, u => { op(nA, u); setT(nA, 64, 104 - 8 * u); }, tk);
  } else if (n === 2) { // the proof is made, the boat crosses, the relay passes it on
    op(cargo, 1);
    await tween(600, u => { op(seal, u); }, tk);
    await tween(2300, u => {
      const e = io3(u); setT(boat, 150 + 300 * e, 244 + Math.sin(u * 12) * 1.2);
      op(nA, 1 - Math.min(1, u * 2));
      const d = Math.abs(150 + 300 * e - 300); if (d < 40) { op(ping, (1 - d / 40) * 0.9); ping.setAttribute('r', String(10 + (40 - d) * 0.6)); } else op(ping, 0);
    }, tk);
  } else if (n === 3) { // the old note is spent, a new one is sealed to the recipient
    await tween(400, u => { op(cargo, 1 - u); op(seal, 1 - u); }, tk);
    if (tk.dead) return; leaf(3).classList.add('spent');
    await tween(700, () => {}, tk); if (tk.dead) return; leaf(6).classList.add('full');
    await tween(600, u => { op(nB, u); setT(nB, 540, 104 - 8 * u); }, tk);
  } else if (n === 4) { // ashore: out of the vault to any address, minus the toll
    op(nB, 1);
    await tween(1500, u => { const e = io3(u); op(B, Math.min(1, u * 3)); setT(B, 425 + (540 - 425) * e, 472 - (472 - 136) * Math.sqrt(e), 0.65 + 0.35 * e); }, tk);
    if (tk.dead) return;
    await tween(500, u => { op(adr, u); op(toll, u); op(nB, 1 - u * 0.7); }, tk);
  }
}
const steps = $$('.cstep');
const ioS = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const n = +e.target.dataset.step; steps.forEach(s => s.classList.toggle('on', s === e.target));
  if (n !== cur) play(n);
}), { rootMargin: '-45% 0px -45% 0px' });
steps.forEach(s => ioS.observe(s));
new IntersectionObserver((es, o) => { if (es[0].isIntersecting && cur === 0) { play(1); o.disconnect(); } }, { threshold: 0.3 }).observe(stage);

// =====================================================================================  03: pay link builder
let plTok = 'USDC';
const plAmt = $('#pl-amt'), plTo = $('#pl-to'), plMemo = $('#pl-memo');
const plMarkS = markS({ fill: '#1b2466' }); plMarkS.svg.style.height = '30px'; plMarkS.svg.style.width = 'auto'; $('#pl-mark').appendChild(plMarkS.svg);
function drawQR(text) {
  const cv = $('#pl-qr'), x = cv.getContext('2d');
  if (!window.qrcode || !text) { cv.width = 29; cv.height = 29; x.fillStyle = '#fff'; x.fillRect(0, 0, 29, 29); x.fillStyle = 'rgba(27,36,102,.14)'; for (let i = 0; i < 29; i++) for (let j = 0; j < 29; j++) if ((i * 7 + j * 3) % 5 === 0) x.fillRect(i, j, 1, 1); return; }
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); cv.width = n; cv.height = n; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = '#1b2466';
  // modules arrive row by row
  let r = 0; const row = () => { for (let k = 0; k < 3 && r < n; k++, r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(c, r, 1, 1); if (r < n) requestAnimationFrame(row); };
  RM ? (() => { for (r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(c, r, 1, 1); })() : row();
}
let lastLink = '';
function plUpdate() {
  const amtS = plAmt.value.trim(), to = plTo.value.trim(), memo = plMemo.value.trim();
  const units = toUnits(amtS, TOKENS[plTok].decimals);
  plAmt.classList.toggle('bad', !!amtS && units == null);
  plTo.classList.toggle('bad', !!to && !isAddr(to));
  $('#pl-big').innerHTML = `${esc(units != null ? Number(amtS.replace(/,/g, '')).toLocaleString('en-US', { maximumFractionDigits: 6 }) : '0')}<small>${plTok}</small>`;
  $('#pl-m').textContent = memo || (isAddr(to) ? 'to ' + short(to, 6, 4) : 'Fill in the amount and an address');
  const ok = units != null && isAddr(to);
  const link = ok ? payLink({ to, tok: plTok, amt: amtS.replace(/,/g, ''), memo }) : '';
  $('#pl-link').textContent = link || 'Your link appears here.';
  $('#pl-copy').classList.toggle('off', !ok); $('#pl-open').classList.toggle('off', !ok);
  $('#pl-open').href = link || '/app';
  if (link !== lastLink) { lastLink = link; drawQR(link); }
}
[plAmt, plTo, plMemo].forEach(i => i.addEventListener('input', plUpdate));
$$('.tok button', $('#pl-form')).forEach(b => b.addEventListener('click', () => { plTok = b.dataset.t; $$('.tok button', $('#pl-form')).forEach(x => x.classList.toggle('on', x === b)); plUpdate(); }));
$('#pl-copy').addEventListener('click', e => { if (lastLink) copy(lastLink, e.currentTarget); });
$('#pl-form').addEventListener('submit', e => e.preventDefault());
addEventListener('load', () => drawQR(''));
plUpdate();

// =====================================================================================  04: the payroll sheet seals itself
const sheet = $('#sheet'); let sheetT = 0;
sheet.addEventListener('vis', () => {
  const cyc = () => { sheet.classList.toggle('sealed'); $$('.st', sheet).forEach(s => { s.textContent = sheet.classList.contains('sealed') ? 'sealed' : 'ready'; }); sheetT = setTimeout(cyc, sheet.classList.contains('sealed') ? 4200 : 2200); };
  sheetT = setTimeout(cyc, 700);
});

// =====================================================================================  05: icons draw themselves
$$('.rc svg.ic .draw').forEach(p => { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); } catch (e) {} });

// =====================================================================================  06: the river feed
const feedRows = $('#feed-rows'), feedChip = $('#feed-chip');
$('#feed-vault').href = addrUrl(VAULT); $('#vault-link').href = addrUrl(VAULT);
let feedItems = [], feedSeen = new Set(), feedTimer = 0, feedSpan = 0, feedAt = 0;
async function feed() {
  clearTimeout(feedTimer);
  try {
    const f = await api('/api/feed', 20000);
    feedItems = f.items || []; feedAt = Date.now() / 1000; crowd(f);
    const nowS = Date.now() / 1000; feedSpan = feedItems.length ? Math.max(600, nowS - (feedItems[feedItems.length - 1].time || nowS)) : 0;
    feedChip.innerHTML = `<span class="dot blink"></span>Live · ${f.txCount != null ? fmtInt(f.txCount) + ' transactions read' : 'reading'}`;
    if (!feedItems.length) {
      feedRows.innerHTML = `<div class="feed-empty"><span>Nothing touched the vault in the blocks we read. The river is quiet, which is when crossing it hides least.</span><button class="btn btn-sm btn-ghost" type="button" id="feed-re">Look again ↻</button></div>`;
      $('#feed-re').onclick = feed;
    } else {
      feedRows.innerHTML = feedItems.map((it, i) => {
        const fresh = !feedSeen.has(it.tx);
        return `<div class="frow" style="animation-delay:${fresh ? i * 70 : 0}ms${fresh ? '' : ';animation:none'}"><span class="ix">${String(i + 1).padStart(2, '0')}</span><span class="h"><i></i><span class="hx" data-v="${esc(short(it.tx, 10, 6))}">${esc(short(it.tx, 10, 6))}</span></span><span class="bk">block ${fmtInt(it.block)}</span><span class="ag" data-t="${it.time || ''}">${it.time ? ago(nowS - it.time) : ''}</span><a href="${esc(txUrl(it.tx))}" target="_blank" rel="noopener" aria-label="Open in the explorer">${OUT}</a></div>`;
      }).join('');
      $$('.frow .hx', feedRows).forEach((e, i) => { if (!feedSeen.has(feedItems[i].tx)) setTimeout(() => scramble(e, e.dataset.v, 800), i * 90); });
      feedItems.forEach(it => feedSeen.add(it.tx));
    }
    feedTimer = setTimeout(feed, document.hidden ? 60000 : 15000);
  } catch (e) {
    feedChip.innerHTML = `<span class="dot off"></span>River offline`;
    feedRows.innerHTML = `<div class="feed-empty"><span>The vault's log didn't answer this time. Nothing here is cached or made up, so this stays empty until it does.</span><button class="btn btn-sm btn-ghost" type="button" id="feed-re">Retry ↻</button></div>`;
    $('#feed-re').onclick = () => { feedChip.innerHTML = '<span class="dot blink"></span>Reading the vault'; feed(); };
    feedTimer = setTimeout(feed, 45000);
  }
}
let feedStarted = false;
new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !feedStarted) { feedStarted = true; feed(); o.disconnect(); } }, { rootMargin: '400px' }).observe($('#feed'));
setInterval(() => { const now = Date.now() / 1000; $$('.frow .ag', feedRows).forEach(a => { const t = +a.dataset.t; if (t) a.textContent = ago(now - t); }); }, 5000);
// the flow strip: each recent note is a sealed mark drifting down the river by its age
(function flowStrip() {
  const cv = $('#flow-c'), x = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, on = false;
  const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', size);
  const lines = Array.from({ length: 9 }, (_, i) => ({ y: 14 + i * 12, segs: Array.from({ length: 9 }, () => [Math.random() * 1600, 20 + Math.random() * 70]), v: 8 + i * 2, a: 0.16 + (i % 3) * 0.06 }));
  const draw = now => {
    const t = now / 1000; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    x.strokeStyle = '#f2efe6'; x.lineCap = 'round';
    for (const l of lines) { x.globalAlpha = l.a; x.lineWidth = 1; x.beginPath(); for (const [s0, ln] of l.segs) { const xx = ((s0 + t * l.v) % (W + 200)) - 100; x.moveTo(xx, l.y); x.lineTo(xx + ln, l.y); } x.stroke(); }
    const nowS = Date.now() / 1000, span = Math.max(600, feedSpan || 1800);
    feedItems.forEach((it, i) => {
      if (!it.time) return;
      const age = nowS - it.time, u = Math.min(1, age / span), xx = 30 + u * (W - 60), yy = 20 + ((i * 37) % (H - 40)) + Math.sin(t * 1.3 + i) * 3;
      x.globalAlpha = 1 - u * 0.6; x.fillStyle = '#151c50'; x.fillRect(xx - 11, yy - 7, 22, 14); x.strokeStyle = i === 0 ? '#ffb547' : '#f2efe6'; x.lineWidth = 1.2; x.strokeRect(xx - 11, yy - 7, 22, 14);
      x.beginPath(); for (let k = -3; k <= 3; k += 3) { x.moveTo(xx - 7, yy + k); x.lineTo(xx + 7, yy + k); } x.lineWidth = 1; x.stroke();
    });
    x.globalAlpha = 1;
  };
  RM ? draw(0) : onFrame(draw, cv, 40);
})();

// =====================================================================================  08: the ferry dial and the coin
const dial = $('#dial');
(function buildDial() {
  const NSs = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NSs, 'svg'); svg.setAttribute('viewBox', '0 0 500 500');
  let ticks = '';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 - Math.PI / 2, r1 = i % 5 ? 214 : 204, r2 = 224; ticks += `<path d="M${(250 + Math.cos(a) * r1).toFixed(1)} ${(250 + Math.sin(a) * r1).toFixed(1)}L${(250 + Math.cos(a) * r2).toFixed(1)} ${(250 + Math.sin(a) * r2).toFixed(1)}" opacity="${i % 5 ? 0.45 : 0.9}"/>`; }
  svg.innerHTML = `<circle cx="250" cy="250" r="236" fill="none" stroke="#f2efe6" stroke-width="1.2" opacity=".5"/><circle cx="250" cy="250" r="190" fill="none" stroke="#f2efe6" stroke-width="1" opacity=".25"/>
    <g stroke="#f2efe6" stroke-width="1.4">${ticks}</g>
    <path id="dial-arc" fill="none" stroke="#ffb547" stroke-width="6" stroke-dasharray="2 3"/>
    <g id="dial-boat"><circle r="7" fill="#ffb547" stroke="#f2efe6" stroke-width="1.6"/></g>
    <text x="250" y="30" text-anchor="middle" style="font:700 12px var(--mono);fill:#ffb547;letter-spacing:.1em">:00</text>`;
  dial.prepend(svg);
})();
let ferryLive = false;
function tickDial() {
  const d = new Date(), sec = d.getUTCMinutes() * 60 + d.getUTCSeconds(), left = 3600 - sec;
  const a0 = -Math.PI / 2, a = a0 + sec / 3600 * Math.PI * 2, R = 236;
  const p = (ang, r) => `${(250 + Math.cos(ang) * r).toFixed(2)} ${(250 + Math.sin(ang) * r).toFixed(2)}`;
  const large = (Math.PI * 2 - (a - a0)) > Math.PI ? 1 : 0;
  $('#dial-arc').setAttribute('d', `M${p(a, R)} A ${R} ${R} 0 ${large} 1 ${p(a0 + Math.PI * 2 - 0.0001, R)}`);
  $('#dial-boat').setAttribute('transform', `translate(${p(a, R)})`);
  $('#dial-t').textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
}
tickDial(); setInterval(tickDial, 1000);

config().then(c => {
  const box = $('#ca-box');
  ferryLive = !!(c && c.ferry);
  $('#dial-s').textContent = ferryLive ? 'to the next crossing' : 'to the top of the hour · the first crossing follows the launch';
  if (c && c.ca) {
    box.innerHTML = `<div class="ca"><code class="mono" title="${esc(c.ca)}">${esc(c.ca)}</code><button class="btn btn-sm btn-ghost" id="ca-copy" type="button">Copy</button>${c.trade ? `<a class="btn btn-sm" href="${esc(c.trade)}" target="_blank" rel="noopener">Trade</a>` : ''}<a class="btn btn-sm btn-ghost" href="${esc(addrUrl(c.ca))}" target="_blank" rel="noopener">Explorer</a></div>`;
    $('#ca-copy').onclick = e => copy(c.ca, e.currentTarget);
  } else {
    box.innerHTML = `<div class="warn">The token address appears here and in the pinned post at the same moment. Anyone posting one before that is not us.</div>`;
  }
  if (c && c.x) $$('a[data-x]').forEach(a => { a.href = c.x; a.classList.remove('hide'); });
});

// =====================================================================================  11: questions
$$('.qa button').forEach(b => b.addEventListener('click', () => { const q = b.parentElement, o = !q.classList.contains('open'); q.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));

// =====================================================================================  closing: the word again, on calmer water
(function closing() {
  const sec = $('#cross'), box = $('#close-word');
  CWk = waterline(undefined, { period: 0.07, duty: 0.5, gap: 0.03 }); box.appendChild(CWk.svg);
  const layout = (W, H) => {
    const r = box.getBoundingClientRect(), sr = sec.getBoundingClientRect();
    const top = r.top - sr.top, h = r.height || (box.offsetWidth / CWk.aspect);
    const WL = Math.round(top + CWk.wlFrac * h);
    const h2 = $('h2', sec).getBoundingClientRect(), cta = $('.hero-cta', sec).getBoundingClientRect();
    const y0 = h2.top - sr.top - 16, y1 = cta.bottom - sr.top + 16;
    const wide = W >= 900;
    return {
      WL, s: wide ? 0.9 : 0.7,
      ridges: [],
      moon: wide ? { x: W * 0.16, y: Math.max(90, WL * 0.3), r: 22 } : null,
      stars: wide ? 30 : 14, starMaxY: WL * 0.8, starOk: (x, y) => y > 60,
      mist: [[W * 0.02, W * 0.3, WL - 10, 0.45, 4], [W * 0.7, W * 0.98, WL - 14, 0.4, 3]],
      ferry: { x0: W * 0.14, x1: W * 0.86, y: Math.min(H - 46, y1 + 86), s: wide ? 0.5 : 0.38, T: 44 },
      clear: [{ x0: W * 0.18, y0: WL + 6, x1: W * 0.82, y1: y1, f: 90, fy: 0.3 }],
      density: (x, y) => 0.3 + 0.4 * Math.exp(-(((y - WL) / 30) ** 2)),
      notes: false,
    };
  };
  river($('#close-c'), layout, { seed: 23, flow: 0.8 });
  if (!RM) onFrame(now => CWk.tick(now / 1000, 1.2), sec, 40);
})();

// =====================================================================================  02: what the chain knows about an address
const pkIn = $('#pk-in'), pkCard = $('#pk-card');
let pkBusy = false;
async function peek(addr, mine = false) {
  addr = String(addr || '').trim();
  if (!isAddr(addr)) { pkIn.classList.add('bad'); $('#pk-note').textContent = 'That is not an Elysium address: 0x followed by 40 hex characters.'; return; }
  if (pkBusy) return; pkBusy = true; pkIn.classList.remove('bad'); pkIn.value = addr;
  pkCard.dataset.state = 'loading'; $('#pk-go').textContent = 'Reading…';
  $('#pk-addr').textContent = short(addr, 10, 8); scramble($('#pk-addr'), short(addr, 10, 8), 700);
  try {
    const r = await api('/api/peek?a=' + addr, 12000);
    pkCard.dataset.state = 'done';
    $('#pk-block').textContent = 'block ' + fmtInt(r.block);
    countUp($('#pk-hype'), r.hype || 0, v => fmt(v, 4), 900);
    countUp($('#pk-usdc'), r.usdc || 0, v => fmt(v, 2), 900);
    countUp($('#pk-nonce'), r.sent || 0, fmtInt, 900);
    $('#pk-kind').textContent = r.contract ? 'a contract' : 'a wallet';
    $('#pk-verdict').textContent = r.sent > 0
      ? `${mine ? 'This is you. ' : ''}Anyone with this address can read every one of those ${fmtInt(r.sent)} transactions, who was on the other side, and what moved.`
      : `${mine ? 'This is you. ' : ''}A clean address, for now. The first transfer that funds it becomes the line back to whoever sent it.`;
    const lk = $('#pk-link'); lk.href = addrUrl(addr); lk.hidden = false;
    $('#pk-note').textContent = mine ? 'Read from your connected wallet\'s address. Nothing is stored.' : 'Nothing is stored. The address goes to this site\'s API, which asks Elysium and answers.';
  } catch (e) {
    pkCard.dataset.state = 'empty'; $('#pk-verdict').textContent = 'Elysium did not answer this time. Try again in a moment.';
  } finally { pkBusy = false; $('#pk-go').textContent = 'Read it'; }
}
$('#pk-form').addEventListener('submit', e => { e.preventDefault(); peek(pkIn.value); });
$('#pk-me').addEventListener('click', async () => { if (W.addr) return peek(W.addr, true); const ok = await openPicker(); if (ok && W.addr) peek(W.addr, true); });
let pkAuto = false;
function peekMine() { if (W.addr && !pkAuto) { pkAuto = true; peek(W.addr, true); } }
if (W.addr) peekMine();

// =====================================================================================  09: the crowd around the river
function crowd(f) {
  const box = $('#crowd'); if (!box) return;
  if (f) crowd.f = f; f = crowd.f;
  const s = lastStatus, nowS = Date.now() / 1000;
  if (!s && !f) return;
  box.hidden = false;
  if (s && s.vault && s.vault.notes != null) countUp($('#cr-notes'), s.vault.notes, fmtInt); else $('#cr-notes').textContent = '—';
  if (f && f.count24h != null) countUp($('#cr-24'), f.count24h, fmtInt); else $('#cr-24').textContent = '—';
  const last = f && f.items && f.items[0] && f.items[0].time;
  $('#cr-last').textContent = last ? ago(nowS - last) : '—';
}
