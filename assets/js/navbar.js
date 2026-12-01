// the navigation bar for every page: the brand, four menus with engraved icons, quick links, a command palette
// (Ctrl K or /), the bridge, X, the wallet chip and the app. Built from one list so every page matches.
import { $, $$, RM, VAULT, CHAIN, esc, copy, lenis, onFrame, markS, config } from './core.js?v=2';
import { W, openPicker, mountChip, toElysium, errMsg, toast, ADD_PARAMS, listWallets } from './wallet.js?v=2';

const HOME = location.pathname === '/' || location.pathname === '/index.html';
const h = id => (HOME ? '' : '/') + '#' + id;

// ---------- icons: 24px line drawings in the house style ----------
const I = {
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h8"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.4"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6" class="am"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" class="am"/>',
  river: '<path d="M3 9c3-2 6-2 9 0s6 2 9 0M3 14c3-2 6-2 9 0s6 2 9 0M3 19c3-2 6-2 9 0s6 2 9 0"/>',
  lantern: '<path d="M9 4h6l1 3H8z"/><rect x="8.5" y="7" width="7" height="10" rx="1" class="am"/><path d="M9 17h6l-1 3h-4z"/>',
  steps: '<path d="M4 20h4v-4h4v-4h4V8h4"/><path d="M20 4v4" class="am"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/><path d="M12 14h6M12 17h4" class="am"/>',
  trail: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3" class="am"/><circle cx="12" cy="12" r="1.5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7" class="am"/>',
  ask: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7" class="am"/><path d="M12 17h.01" stroke-width="2.4"/>',
  ferry: '<path d="M3 15c3 3 15 3 18 0l-2 4H5z"/><path d="M15 15 12 5"/><rect x="10" y="5" width="4" height="5" class="am"/>',
  layers: '<path d="M12 3 2 8l10 5 10-5z"/><path d="M2 13l10 5 10-5" class="am"/>',
  pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" class="am"/>',
  page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4" class="am"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/><path d="M13 5l-2 14" class="am"/>',
  seal: '<rect x="4" y="3" width="13" height="16" rx="1"/><circle cx="17" cy="17" r="3.5" class="am"/><path d="M7 7h7M7 11h5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4" class="am"/>',
  net: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M8 6h8M7 8l4 8M17 8l-4 8" class="am"/>',
  app: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M7 14h4" class="am"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.5" class="am"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  out: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  bridge: '<path d="M3 17c3-6 15-6 18 0"/><path d="M3 17h18M8 13v4M12 12v5M16 13v4" class="am"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
};
const ico = k => `<svg class="ni" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;

// ---------- the menus ----------
const MENUS = [
  { k: 'Product', items: [
    { i: 'link', t: 'Pay links', d: 'Ask to be paid with a link and a QR code', u: h('links') },
    { i: 'list', t: 'Payroll', d: 'Check a list, pay it line by line', u: h('payroll') },
    { i: 'receipt', t: 'Receipts', d: 'A card for every payment that lands', u: h('uses') },
    { i: 'river', t: 'The river', d: 'The vault, read live from Elysium', u: h('river') },
    { i: 'app', t: 'Open the app', d: 'Request, pay and payroll in one place', u: '/app' },
    { i: 'bridge', t: 'Bridge to Elysium', d: 'Move HYPE and USDC onto the chain', u: CHAIN.bridge, ext: true },
  ] },
  { k: 'Learn', items: [
    { i: 'lantern', t: 'The idea', d: 'Why a payment should not be a postcard', u: h('idea') },
    { i: 'steps', t: 'How a payment crosses', d: 'Board, cross, arrive, ashore', u: h('how') },
    { i: 'table', t: 'Above and below', d: 'Exactly what stays public, and what does not', u: h('waterline') },
    { i: 'trail', t: 'Why not just…', d: 'Fresh wallets, exchanges and bridges', u: h('whynot') },
    { i: 'book', t: 'Words', d: 'The small dictionary', u: h('words') },
    { i: 'ask', t: 'Questions', d: 'Straight answers', u: h('faq') },
  ] },
  { k: 'Coin', items: [
    { i: 'ferry', t: 'The ferry', d: 'Hourly private payouts to holders', u: h('ferry') },
    { i: 'layers', t: 'Built on', d: 'Elysium, Gloam and Montra', u: h('built') },
    { i: 'pulse', t: 'Status', d: 'What runs today and what does not', u: h('status') },
    { i: 'coin', t: 'Token address', d: 'Where it appears, and when', u: h('ferry') },
  ] },
  { k: 'Docs', items: [
    { i: 'page', t: 'Overview', d: 'Start here', u: '/docs#overview' },
    { i: 'link', t: 'Pay link format', d: 'The fragment, field by field', u: '/docs#links' },
    { i: 'code', t: 'The STYX API', d: 'Three read-only endpoints', u: '/docs#api' },
    { i: 'seal', t: 'Contracts', d: 'Every address we read', u: '/docs#contracts' },
    { i: 'net', t: 'Network', d: 'Chain 99901, RPC, explorer', u: '/docs#network' },
    { i: 'shield', t: 'Risks', d: 'Read this before you move money', u: '/docs#risks' },
  ] },
];

export function navbar() {
  const nav = $('.nav'); if (!nav) return;
  nav.innerHTML = `
  <div class="nv-l"><a class="nav-mark" href="/" aria-label="STYX home"><span class="nv-s"></span><span class="nv-word">STYX</span></a></div>
  <nav class="nv-c" aria-label="Main">
    <i class="nv-ink" aria-hidden="true"></i>
    ${MENUS.map((m, i) => `<div class="nv-dd" data-i="${i}"><button class="nv-b" type="button" aria-expanded="false">${m.k}<i class="car"></i></button>
      <div class="nv-panel" role="menu"><div class="nv-grid">${m.items.map(it => `<a class="nv-it" role="menuitem" href="${it.u}"${it.ext ? ' target="_blank" rel="noopener"' : ''}>${ico(it.i)}<span><b>${esc(it.t)}${it.ext ? ' ↗' : ''}</b><small>${esc(it.d)}</small></span></a>`).join('')}</div></div></div>`).join('')}
    <a class="nv-b nv-a" href="${h('river')}">River</a>
    <a class="nv-b nv-q" href="${h('links')}">Pay links</a>
    <a class="nv-b nv-q" href="${h('status')}">Status</a>
    <a class="nv-b nv-q" href="${h('faq')}">FAQ</a>
  </nav>
  <div class="nav-end">
    <button class="nv-k" type="button" aria-label="Search and commands (Ctrl K)">${ico('search')}<span>Search</span><kbd>Ctrl K</kbd></button>
    <a class="nv-k nv-br" href="${CHAIN.bridge}" target="_blank" rel="noopener" title="Bridge to Elysium">${ico('bridge')}<span>Bridge</span></a>
    <a class="nv-k nv-ex" href="${CHAIN.explorer}" target="_blank" rel="noopener" title="Elysium explorer">${ico('out')}<span>Explorer</span></a>
    <a class="nv-x" target="_blank" rel="noopener" aria-label="STYX on X" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20" /></svg></a>
    <a class="btn btn-sm nv-app" href="/app">Open app</a>
    <button class="nav-menu" aria-label="Menu" aria-expanded="false"><i></i></button>
  </div>
  <i class="nv-prog" aria-hidden="true"></i>`;
  const s = markS({ fill: '#f2efe6' }); $('.nv-s', nav).appendChild(s.svg);
  if (navigator.platform && /Mac|iPhone|iPad/.test(navigator.platform)) $('.nv-k kbd', nav).textContent = '⌘K';
  mountChip();

  // the hover ink: one soft pill that slides to whichever item the pointer is on
  const c = $('.nv-c', nav), ink = $('.nv-ink', nav);
  const moveInk = el => { if (!el) { ink.style.opacity = '0'; return; } const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect(); ink.style.opacity = '1'; ink.style.width = r.width + 'px'; ink.style.transform = `translateX(${(r.left - cr.left).toFixed(1)}px)`; };
  $$('.nv-b', c).forEach(b => b.addEventListener('pointerenter', () => moveInk(b)));
  c.addEventListener('pointerleave', () => { moveInk(null); });

  // menus open on hover (with a grace period) and on click/keyboard
  let openDd = null, closeT = 0;
  const open = dd => { clearTimeout(closeT); if (openDd && openDd !== dd) shut(openDd); openDd = dd; dd.classList.add('open'); $('.nv-b', dd).setAttribute('aria-expanded', 'true'); };
  const shut = dd => { dd.classList.remove('open'); $('.nv-b', dd).setAttribute('aria-expanded', 'false'); if (openDd === dd) openDd = null; };
  $$('.nv-dd', c).forEach(dd => {
    const b = $('.nv-b', dd);
    dd.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(dd); });
    dd.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') closeT = setTimeout(() => shut(dd), 160); });
    b.addEventListener('click', () => dd.classList.contains('open') ? shut(dd) : open(dd));
    dd.addEventListener('keydown', e => {
      const its = $$('.nv-it', dd), i = its.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); open(dd); (its[i + 1] || its[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (its[i - 1] || its[its.length - 1]).focus(); }
      if (e.key === 'Escape') { shut(dd); b.focus(); }
    });
  });
  document.addEventListener('click', e => { if (openDd && !openDd.contains(e.target)) shut(openDd); });
  $$('.nv-it', nav).forEach(a => a.addEventListener('click', () => { if (openDd) shut(openDd); }));

  // scrolled state, tuck on the way down, a progress hairline
  const prog = $('.nv-prog', nav); let last = 0;
  onFrame(() => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('solid', y > 24);
    if (y > 500 && y > last + 6 && !openDd && !document.body.classList.contains('menu')) nav.classList.add('tuck');
    else if (y < last - 6 || y < 500) nav.classList.remove('tuck');
    last = y; prog.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
  }, null, 30);

  config().then(cf => { if (cf && cf.x) { const x = $('.nv-x', nav); x.href = cf.x; x.hidden = false; } });

  // the phone menu: the same groups, then the wallet and the app
  const sheet = $('.sheet');
  if (sheet) {
    sheet.innerHTML = MENUS.map(m => `<div class="sh-g"><span class="out-k">${m.k}</span>${m.items.map(it => `<a href="${it.u}">${ico(it.i)}${esc(it.t)}</a>`).join('')}</div>`).join('') +
      `<div class="sh-b"><button class="btn btn-ghost" type="button" id="sh-k">Search</button><button class="btn btn-ghost" type="button" id="sh-w">Connect wallet</button><a class="btn" href="/app">Open app</a></div>`;
    const closeSheet = () => { document.body.classList.remove('menu'); $('.nav-menu').setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); };
    $$('a', sheet).forEach(a => a.addEventListener('click', closeSheet));
    $('#sh-k', sheet).addEventListener('click', () => { closeSheet(); palette(); });
    $('#sh-w', sheet).addEventListener('click', () => { closeSheet(); openPicker(); });
  }
  const mb = $('.nav-menu', nav);
  mb.addEventListener('click', () => { const o = document.body.classList.toggle('menu'); mb.setAttribute('aria-expanded', String(o)); if (lenis) o ? lenis.stop() : lenis.start(); });

  // the palette
  $('.nv-k', nav).addEventListener('click', () => palette());
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || (document.activeElement && document.activeElement.isContentEditable);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); palette(); }
    else if (e.key === '/' && !typing && !document.body.classList.contains('gated')) { e.preventDefault(); palette(); }
  });
}

// ---------- the command palette ----------
let pal = null;
function commands() {
  const go = u => () => { location.href = u; };
  const list = [];
  MENUS.forEach(m => m.items.forEach(it => list.push({ g: m.k, i: it.i, t: it.t, d: it.d, run: go(it.u) })));
  list.push(
    { g: 'Actions', i: 'wallet', t: W.addr ? 'Wallet connected' : 'Connect a wallet', d: W.addr ? W.addr : 'Any EVM wallet in this browser', run: () => openPicker() },
    { g: 'Actions', i: 'net', t: 'Add Elysium to my wallet', d: 'Chain 99901, HYPE for gas', run: async () => { try { const p = W.p || (listWallets()[0] || {}).provider; if (!p) return openPicker(); await p.request({ method: 'wallet_addEthereumChain', params: [ADD_PARAMS] }); toast('Elysium is in your wallet.'); } catch (e) { toast(errMsg(e)); } } },
    { g: 'Actions', i: 'link', t: 'Make a pay link', d: 'In the app', run: go('/app') },
    { g: 'Actions', i: 'receipt', t: 'Pay a link', d: 'Paste a STYX pay link', run: go('/app#pay') },
    { g: 'Actions', i: 'list', t: 'Check a payroll list', d: 'In the app', run: go('/app#payroll') },
    { g: 'Actions', i: 'copy', t: 'Copy the vault address', d: VAULT, run: () => { copy(VAULT); toast('Vault address copied.'); } },
    { g: 'Elysium', i: 'out', t: 'Open the explorer', d: 'elysium.kinetiq.xyz', run: () => window.open(CHAIN.explorer, '_blank', 'noopener') },
    { g: 'Elysium', i: 'bridge', t: 'Bridge to Elysium', d: 'elysium.kinetiq.xyz/bridge', run: () => window.open(CHAIN.bridge, '_blank', 'noopener') },
  );
  return list;
}
export function palette() {
  if (!pal) {
    pal = document.createElement('div'); pal.className = 'pal'; pal.hidden = true; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', 'Search and commands');
    pal.innerHTML = `<div class="pal-in"><div class="pal-q">${ico('search')}<input type="text" placeholder="Search STYX or run a command" aria-label="Search" spellcheck="false" autocomplete="off"><kbd>Esc</kbd></div><div class="pal-l" role="listbox"></div></div>`;
    document.body.appendChild(pal);
    const inp = $('input', pal), lst = $('.pal-l', pal);
    let sel = 0, shown = [];
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      shown = commands().filter(c => !q || (c.t + ' ' + c.d + ' ' + c.g).toLowerCase().includes(q));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      let g = '';
      lst.innerHTML = shown.length ? shown.map((c, i) => { const head = c.g !== g ? `<div class="pal-g">${esc(g = c.g)}</div>` : ''; return head + `<button type="button" class="pal-it${i === sel ? ' on' : ''}" data-i="${i}" role="option">${ico(c.i)}<span><b>${esc(c.t)}</b><small>${esc(c.d)}</small></span><i>↵</i></button>`; }).join('') : `<p class="pal-0">Nothing matches. Try “pay”, “vault” or “docs”.</p>`;
    };
    const run = i => { const c = shown[i]; if (!c) return; close(); c.run(); };
    const close = () => { pal.hidden = true; if (lenis) lenis.start(); };
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); draw(); $('.pal-it.on', lst)?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); $('.pal-it.on', lst)?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter') { e.preventDefault(); run(sel); }
      if (e.key === 'Escape') close();
    });
    lst.addEventListener('click', e => { const b = e.target.closest('.pal-it'); if (b) run(+b.dataset.i); });
    lst.addEventListener('pointermove', e => { const b = e.target.closest('.pal-it'); if (b && +b.dataset.i !== sel) { sel = +b.dataset.i; $$('.pal-it', lst).forEach(x => x.classList.toggle('on', x === b)); } });
    pal.addEventListener('click', e => { if (e.target === pal) close(); });
    pal._draw = draw; pal._inp = inp;
  }
  pal.hidden = false; if (lenis) lenis.stop();
  pal._inp.value = ''; pal._draw(); setTimeout(() => pal._inp.focus(), 20);
}
