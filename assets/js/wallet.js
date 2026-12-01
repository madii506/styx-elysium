// one wallet for every page: EIP-6963 discovery, a picker, connect, the Elysium network, balances,
// and the chip in the nav. STYX never sees a key: everything here asks the wallet.
import { $, $$, PHONE, CHAIN, TOKENS, esc, short, copy, addrUrl } from './core.js?v=3';

export const W = { p: null, info: null, addr: null, chain: null, bal: {} };
const subs = new Set();
export const onWallet = fn => { subs.add(fn); return () => subs.delete(fn); };
const emit = () => subs.forEach(f => { try { f(W); } catch (e) { console.warn(e); } });

const providers = new Map();
addEventListener('eip6963:announceProvider', e => { const d = e.detail; if (d && d.info && d.provider) providers.set(d.info.rdns || d.info.uuid, d); });
dispatchEvent(new Event('eip6963:requestProvider'));
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

export function listWallets() {
  const list = [...providers.values()];
  if (!list.length && window.ethereum) list.push({ info: { name: 'Browser wallet', rdns: 'injected', icon: '' }, provider: window.ethereum });
  return list;
}
export const onElysium = () => !!W.chain && parseInt(W.chain, 16) === CHAIN.id;
export const errMsg = e => (e && (e.code === 4001 || e.code === 'ACTION_REJECTED')) ? 'You declined in your wallet.' : String((e && (e.shortMessage || e.message)) || e).slice(0, 160);

// ---------- the picker ----------
let modal = null, pickResolve = null;
function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div'); modal.className = 'modal'; modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Choose a wallet');
  modal.innerHTML = '<div class="modal-in"><div class="card-h"><span class="out-k">Choose a wallet</span><button class="x" type="button" aria-label="Close">×</button></div><div class="pick-list"></div><p class="pick-note">STYX asks your wallet for your address and nothing else. You sign every payment yourself.</p></div>';
  document.body.appendChild(modal);
  $('.x', modal).addEventListener('click', closePicker);
  modal.addEventListener('click', e => { if (e.target === modal) closePicker(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closePicker(); });
  return modal;
}
export function closePicker() { if (modal) modal.hidden = true; if (pickResolve) { pickResolve(false); pickResolve = null; } }
export function openPicker() {
  dispatchEvent(new Event('eip6963:requestProvider'));
  const m = ensureModal(), box = $('.pick-list', m), list = listWallets();
  if (!list.length) {
    const here = encodeURIComponent(location.host + location.pathname + location.hash);
    box.innerHTML = `<p class="empty">No EVM wallet found in this browser.</p>` +
      (PHONE ? `<a class="wl-item" href="https://metamask.app.link/dapp/${here}"><span class="lt">M</span><span>Open in MetaMask<small>opens this page in the MetaMask app</small></span></a>` : '') +
      `<a class="wl-item" href="https://rabby.io" target="_blank" rel="noopener"><span class="lt">R</span><span>Get Rabby<small>rabby.io</small></span></a><a class="wl-item" href="https://metamask.io" target="_blank" rel="noopener"><span class="lt">M</span><span>Get MetaMask<small>metamask.io</small></span></a>`;
  } else {
    box.innerHTML = list.map((w, i) => `<button class="wl-item" type="button" data-i="${i}">${/^data:image\//.test(w.info.icon || '') ? `<img src="${esc(w.info.icon)}" alt="">` : `<span class="lt">${esc((w.info.name || '?')[0])}</span>`}<span>${esc(w.info.name || 'Wallet')}<small>${esc(w.info.rdns || '')}</small></span></button>`).join('');
    $$('.wl-item', box).forEach(b => b.addEventListener('click', async () => { const ok = await connect(list[+b.dataset.i]); if (ok) { modal.hidden = true; if (pickResolve) { pickResolve(true); pickResolve = null; } } }));
  }
  m.hidden = false;
  return new Promise(r => { pickResolve = r; });
}

// ---------- connect ----------
function onAccounts(a) { if (!a || !a.length) return disconnect(); W.addr = a[0]; emit(); balances(); }
function onChain(c) { W.chain = c; emit(); balances(); }
function hook() { if (W.p && W.p.on) { W.p.on('accountsChanged', onAccounts); W.p.on('chainChanged', onChain); } }
function unhook() { if (W.p && W.p.removeListener) { W.p.removeListener('accountsChanged', onAccounts); W.p.removeListener('chainChanged', onChain); } }
export async function connect(w, silent = false) {
  try {
    const accts = await w.provider.request({ method: silent ? 'eth_accounts' : 'eth_requestAccounts' });
    if (!accts || !accts.length) return false;
    if (W.p && W.p !== w.provider) unhook();
    W.p = w.provider; W.info = w.info; W.addr = accts[0];
    W.chain = await W.p.request({ method: 'eth_chainId' });
    LS.set('styx:w', w.info.rdns || 'injected');
    hook(); emit(); balances();
    return true;
  } catch (e) { if (!silent) toast(errMsg(e)); return false; }
}
export function disconnect() { unhook(); W.p = W.info = W.addr = W.chain = null; W.bal = {}; LS.set('styx:w', null); emit(); }
export function reconnect() {   // quietly, to the wallet used last time, without a prompt
  const last = LS.get('styx:w'); if (!last) return;
  const tryIt = () => { const w = listWallets().find(x => (x.info.rdns || 'injected') === last); if (w) connect(w, true); return !!w; };
  if (!tryIt()) setTimeout(tryIt, 500);
}

export const ADD_PARAMS = { chainId: CHAIN.hex, chainName: 'Elysium', nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 }, rpcUrls: [CHAIN.rpc], blockExplorerUrls: [CHAIN.explorer] };
export async function toElysium(p = W.p) {
  if (!p) return openPicker();
  try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN.hex }] }); }
  catch (e) {
    if (e && (e.code === 4902 || /unrecognized|not added|unknown chain/i.test(e.message || ''))) await p.request({ method: 'wallet_addEthereumChain', params: [ADD_PARAMS] });
    else throw e;
  }
  if (p === W.p) { W.chain = await p.request({ method: 'eth_chainId' }); emit(); balances(); }
}
const pad = h => h.replace(/^0x/, '').padStart(64, '0');
export async function balances() {
  if (!W.p || !W.addr || !onElysium()) { W.bal = {}; emit(); return; }
  try {
    const [h, u] = await Promise.all([
      W.p.request({ method: 'eth_getBalance', params: [W.addr, 'latest'] }),
      W.p.request({ method: 'eth_call', params: [{ to: TOKENS.USDC.address, data: '0x70a08231' + pad(W.addr) }, 'latest'] }),
    ]);
    W.bal = { HYPE: BigInt(h || '0x0'), USDC: BigInt(u && u !== '0x' ? u : '0x0') };
  } catch (e) { W.bal = {}; }
  emit();
}
setInterval(() => { if (W.p && !document.hidden) balances(); }, 20000);

export async function sendToken(tok, to, units) {
  if (!onElysium()) await toElysium();
  const tx = tok === 'HYPE'
    ? { from: W.addr, to, value: '0x' + units.toString(16) }
    : { from: W.addr, to: TOKENS.USDC.address, data: '0xa9059cbb' + pad(to) + units.toString(16).padStart(64, '0'), value: '0x0' };
  return await W.p.request({ method: 'eth_sendTransaction', params: [tx] });
}
export async function waitTx(hash, ms = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await W.p.request({ method: 'eth_getTransactionReceipt', params: [hash] }); if (r && r.blockNumber) return r; } catch (e) {}
    await new Promise(r => setTimeout(r, 1200));
  }
  return null;
}

export function toast(m) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3600);
}

// ---------- the chip in the nav ----------
export function mountChip() {
  const end = $('.nav-end'); if (!end || $('.wchip', end)) return;
  const box = document.createElement('div'); box.className = 'wbox';
  box.innerHTML = `<button class="wchip" type="button" aria-haspopup="true" aria-expanded="false"><span class="dot off"></span><span class="wl-t">Connect</span></button>
    <div class="wmenu" hidden><div class="wm-a mono"></div><button type="button" data-a="copy">Copy address</button><button type="button" data-a="switch">Switch to Elysium</button><a href="/app">Open the app</a><a data-a="explorer" target="_blank" rel="noopener" href="#">See it on the explorer</a><button type="button" data-a="off">Disconnect</button></div>`;
  const app = $('.nv-app', end); app ? end.insertBefore(box, app) : end.prepend(box);
  const chip = $('.wchip', box), menu = $('.wmenu', box), lab = $('.wl-t', chip), dot = $('.dot', chip);
  const close = () => { menu.hidden = true; chip.setAttribute('aria-expanded', 'false'); };
  chip.addEventListener('click', e => { e.stopPropagation(); if (!W.addr) { openPicker(); return; } menu.hidden = !menu.hidden; chip.setAttribute('aria-expanded', String(!menu.hidden)); });
  document.addEventListener('click', e => { if (!box.contains(e.target)) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  menu.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'copy') copy(W.addr, a);
    if (a.dataset.a === 'switch') toElysium().catch(er => toast(errMsg(er)));
    if (a.dataset.a === 'off') { disconnect(); close(); }
  });
  const render = () => {
    box.classList.toggle('on', !!W.addr);
    lab.textContent = W.addr ? short(W.addr, 6, 4) : 'Connect';
    dot.className = 'dot' + (W.addr ? (onElysium() ? ' blink' : ' warn') : ' off');
    $('.wm-a', menu).textContent = W.addr || '';
    $('[data-a="switch"]', menu).hidden = !W.addr || onElysium();
    $('[data-a="explorer"]', menu).href = W.addr ? addrUrl(W.addr) : '#';
    if (!W.addr) close();
  };
  onWallet(render); render();
}
