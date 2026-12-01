// the app: EIP-6963 wallets, the Elysium network, pay links (make and pay), payroll checks, receipts
import { $, $$, RM, PHONE, CHAIN, VAULT, TOKENS, api, boot, waterline, markS, fmt, fmtInt, short, esc, isAddr, toUnits, fromUnits, payLink, readPayLink, copy, txUrl, addrUrl } from './core.js?v=1';
import { river } from './scene.js?v=1';

boot();
const say = m => { $('#say').textContent = m; };

// ---------- the header river ----------
river($('#app-c'), (W, H) => ({
  WL: Math.round(H * 0.8), s: 0.8,
  ridges: W > 700 ? [{ peaks: [[0.78, 0.36, 0.05], [0.9, 0.5, 0.045], [1.0, 0.4, 0.05]], angle: 72, gap: 4, ha: 0.32, oa: 0.85, ow: 1.3, depth: 0.5, rough: 5 }] : [],
  moon: W > 700 ? { x: W * 0.68, y: H * 0.3, r: 18 } : null,
  stars: W > 700 ? 26 : 10, starMaxY: H * 0.7, starOk: (x, y) => y > 70 && !(x < W * 0.55 && y > H * 0.3),
  mist: [[W * 0.6, W, H * 0.8 - 10, 0.45, 4]],
  ferry: { x0: W * (W > 700 ? 0.6 : 0.3), x1: W * 0.86, y: H * 0.8 + 26, s: W > 700 ? 0.42 : 0.3, T: 30 },
  clear: [], density: (x, y) => 0.45, notes: true,
}), { seed: 11 });

// ---------- tabs ----------
const tabs = $$('.tabs button'), ink = $('.tab-ink');
function tab(name) {
  tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab-body').forEach(b => b.classList.toggle('on', b.dataset.body === name));
  const b = tabs.find(x => x.dataset.tab === name); if (b) { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = `translateX(${b.offsetLeft - 4}px)`; }
}
tabs.forEach(b => b.addEventListener('click', () => { tab(b.dataset.tab); if (b.dataset.tab === 'payroll') history.replaceState(null, '', '#payroll'); else if (location.hash === '#payroll') history.replaceState(null, '', location.pathname); }));
addEventListener('resize', () => tab(($('.tabs button.on') || tabs[0]).dataset.tab));

// =====================================================================================  wallets
const providers = new Map();   // rdns -> {info, provider}
addEventListener('eip6963:announceProvider', e => { const d = e.detail; if (d && d.info && d.provider) providers.set(d.info.rdns || d.info.uuid, d); });
dispatchEvent(new Event('eip6963:requestProvider'));
const W = { p: null, info: null, addr: null, chain: null, bal: {} };
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

function listWallets() {
  const list = [...providers.values()];
  if (!list.length && window.ethereum) list.push({ info: { name: 'Browser wallet', rdns: 'injected', icon: '' }, provider: window.ethereum });
  return list;
}
function openPicker() {
  dispatchEvent(new Event('eip6963:requestProvider'));
  const list = listWallets(), box = $('#pick-list');
  if (!list.length) {
    const here = encodeURIComponent(location.host + location.pathname + location.hash);
    box.innerHTML = `<p class="empty">No EVM wallet found in this browser.</p>` +
      (PHONE ? `<a class="wl-item" href="https://metamask.app.link/dapp/${here}"><span class="lt">M</span><span>Open in MetaMask<small>opens this page in the MetaMask app</small></span></a>` : '') +
      `<a class="wl-item" href="https://rabby.io" target="_blank" rel="noopener"><span class="lt">R</span><span>Get Rabby<small>rabby.io</small></span></a><a class="wl-item" href="https://metamask.io" target="_blank" rel="noopener"><span class="lt">M</span><span>Get MetaMask<small>metamask.io</small></span></a>`;
  } else {
    box.innerHTML = list.map((w, i) => `<button class="wl-item" type="button" data-i="${i}">${/^data:image\//.test(w.info.icon || '') ? `<img src="${esc(w.info.icon)}" alt="">` : `<span class="lt">${esc((w.info.name || '?')[0])}</span>`}<span>${esc(w.info.name || 'Wallet')}<small>${esc(w.info.rdns || '')}</small></span></button>`).join('');
    $$('.wl-item', box).forEach(b => b.addEventListener('click', () => connect(list[+b.dataset.i])));
  }
  $('#pick').hidden = false;
}
const closePicker = () => { $('#pick').hidden = true; };
$('#pick-x').addEventListener('click', closePicker);
$('#pick').addEventListener('click', e => { if (e.target.id === 'pick') closePicker(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

async function connect(w, silent = false) {
  try {
    const accts = await w.provider.request({ method: silent ? 'eth_accounts' : 'eth_requestAccounts' });
    if (!accts || !accts.length) return;
    if (W.p && W.p !== w.provider) unhook();
    W.p = w.provider; W.info = w.info; W.addr = accts[0];
    W.chain = await W.p.request({ method: 'eth_chainId' });
    LS.set('styx:w', w.info.rdns || 'injected');
    hook(); closePicker(); render(); balances(); say('Wallet connected');
  } catch (e) { if (!silent) toast(errMsg(e)); }
}
function onAccounts(a) { if (!a || !a.length) return disconnect(); W.addr = a[0]; render(); balances(); }
function onChain(c) { W.chain = c; render(); balances(); }
function hook() { if (W.p && W.p.on) { W.p.on('accountsChanged', onAccounts); W.p.on('chainChanged', onChain); } }
function unhook() { if (W.p && W.p.removeListener) { W.p.removeListener('accountsChanged', onAccounts); W.p.removeListener('chainChanged', onChain); } }
function disconnect() { unhook(); W.p = W.info = W.addr = W.chain = null; W.bal = {}; LS.set('styx:w', null); render(); say('Wallet disconnected'); }
const onElysium = () => W.chain && parseInt(W.chain, 16) === CHAIN.id;
const errMsg = e => (e && (e.code === 4001 || e.code === 'ACTION_REJECTED')) ? 'You declined in your wallet.' : String((e && (e.shortMessage || e.message)) || e).slice(0, 160);

const ADD_PARAMS = { chainId: CHAIN.hex, chainName: 'Elysium', nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 }, rpcUrls: [CHAIN.rpc], blockExplorerUrls: [CHAIN.explorer] };
async function toElysium(p = W.p) {
  if (!p) return openPicker();
  try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN.hex }] }); }
  catch (e) {
    if (e && (e.code === 4902 || /unrecognized|not added|unknown chain/i.test(e.message || ''))) await p.request({ method: 'wallet_addEthereumChain', params: [ADD_PARAMS] });
    else throw e;
  }
  if (p === W.p) { W.chain = await p.request({ method: 'eth_chainId' }); render(); balances(); }
}
$('#n-add').addEventListener('click', async () => {
  const w = W.p ? null : listWallets()[0];
  if (!W.p && !w) return openPicker();
  try { const p = W.p || w.provider; await p.request({ method: 'wallet_addEthereumChain', params: [ADD_PARAMS] }); toast('Elysium is in your wallet.'); if (W.p) { W.chain = await W.p.request({ method: 'eth_chainId' }); render(); balances(); } }
  catch (e) { toast(errMsg(e)); }
});

const pad = h => h.replace(/^0x/, '').padStart(64, '0');
async function balances() {
  if (!W.p || !W.addr || !onElysium()) { W.bal = {}; renderBal(); return; }
  try {
    const [h, u] = await Promise.all([
      W.p.request({ method: 'eth_getBalance', params: [W.addr, 'latest'] }),
      W.p.request({ method: 'eth_call', params: [{ to: TOKENS.USDC.address, data: '0x70a08231' + pad(W.addr) }, 'latest'] }),
    ]);
    W.bal = { HYPE: BigInt(h || '0x0'), USDC: BigInt(u && u !== '0x' ? u : '0x0') };
  } catch (e) { W.bal = {}; }
  renderBal(); refreshPay(); refreshPayroll();
}
setInterval(() => { if (W.p && !document.hidden) balances(); }, 15000);

function render() {
  const btn = $('#w-btn'), chip = $('#w-chip'), body = $('#w-body');
  $('#rq-mine').disabled = !W.addr;
  if (!W.addr) {
    btn.textContent = 'Connect wallet'; chip.innerHTML = '<span class="dot off"></span>Not connected';
    body.innerHTML = `<p class="empty">Connect any EVM wallet. STYX adds the Elysium network for you and reads your HYPE and USDC through your wallet.</p><button class="btn wide" id="w-connect" type="button">Connect wallet</button>`;
    $('#w-connect').onclick = openPicker;
  } else {
    btn.textContent = short(W.addr, 6, 4);
    chip.innerHTML = onElysium() ? '<span class="dot blink"></span>Elysium' : '<span class="dot off"></span>Other network';
    const icon = /^data:image\//.test(W.info && W.info.icon || '') ? `<img src="${esc(W.info.icon)}" alt="">` : `<span class="lt">${esc(((W.info && W.info.name) || 'W')[0])}</span>`;
    body.innerHTML = `<div class="w-id">${icon}<div><b>${esc(short(W.addr, 8, 6))}</b><small>${esc((W.info && W.info.name) || 'Wallet')}</small></div></div>
      ${onElysium() ? `<div class="bal" id="w-bal"><div><small>HYPE</small><b id="b-h">…</b></div><div><small>USDC</small><b id="b-u">…</b></div></div>` : `<button class="btn wide" id="w-switch" type="button">Switch to Elysium</button>`}
      <div class="row-btns"><button class="btn btn-sm btn-ghost" id="w-copy" type="button">Copy address</button>${onElysium() ? '<button class="btn btn-sm btn-ghost" id="w-usdc" type="button">Add USDC</button>' : ''}<a class="btn btn-sm btn-ghost" href="${esc(addrUrl(W.addr))}" target="_blank" rel="noopener">Explorer</a><button class="btn btn-sm btn-ghost" id="w-off" type="button">Disconnect</button></div>`;
    $('#w-copy').onclick = e => copy(W.addr, e.currentTarget);
    $('#w-off').onclick = disconnect;
    if ($('#w-switch')) $('#w-switch').onclick = () => toElysium().catch(e => toast(errMsg(e)));
    if ($('#w-usdc')) $('#w-usdc').onclick = () => W.p.request({ method: 'wallet_watchAsset', params: { type: 'ERC20', options: { address: TOKENS.USDC.address, symbol: 'USDC', decimals: 6 } } }).catch(e => toast(errMsg(e)));
    renderBal();
  }
  refreshPay(); refreshPayroll();
}
function renderBal() {
  if (!$('#b-h')) return;
  $('#b-h').textContent = W.bal.HYPE != null ? fromUnits(W.bal.HYPE, 18, 4) : '—';
  $('#b-u').textContent = W.bal.USDC != null ? fromUnits(W.bal.USDC, 6, 2) : '—';
}
$('#w-btn').addEventListener('click', () => W.addr ? document.getElementById('w-card').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }) : openPicker());
$('#w-connect').addEventListener('click', openPicker);
// quiet reconnect to the wallet used last time, without a prompt
setTimeout(() => { const last = LS.get('styx:w'); if (!last) return; const w = listWallets().find(x => (x.info.rdns || 'injected') === last); if (w) connect(w, true); }, 400);

function toast(m) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:90;max-width:min(520px,92vw);padding:14px 18px;border-radius:14px;background:#f2efe6;color:#1b2466;font-weight:700;font-size:14px;box-shadow:0 0 0 1px rgba(27,36,102,.2);transition:opacity .3s'; document.body.appendChild(t); }
  t.textContent = m; t.style.opacity = '1'; clearTimeout(t._t); t._t = setTimeout(() => { t.style.opacity = '0'; }, 3600); say(m);
}

// ---------- sending ----------
async function sendToken(tok, to, units) {
  if (!onElysium()) await toElysium();
  const tx = tok === 'HYPE'
    ? { from: W.addr, to, value: '0x' + units.toString(16) }
    : { from: W.addr, to: TOKENS.USDC.address, data: '0xa9059cbb' + pad(to) + units.toString(16).padStart(64, '0'), value: '0x0' };
  return await W.p.request({ method: 'eth_sendTransaction', params: [tx] });
}
async function waitTx(hash, ms = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await W.p.request({ method: 'eth_getTransactionReceipt', params: [hash] }); if (r && r.blockNumber) return r; } catch (e) {}
    await new Promise(r => setTimeout(r, 1200));
  }
  return null;
}

// =====================================================================================  request
let rqTok = 'USDC', rqLast = '';
const rqAmt = $('#rq-amt'), rqTo = $('#rq-to'), rqMemo = $('#rq-memo');
function drawQR(cv, text) {
  const x = cv.getContext('2d'); if (!window.qrcode || !text) return;
  const q = window.qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); cv.width = n; cv.height = n;
  x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = '#1b2466';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(c, r, 1, 1);
}
function rqUpdate() {
  const a = rqAmt.value.trim().replace(/,/g, ''), to = rqTo.value.trim(), memo = rqMemo.value.trim();
  const u = toUnits(a, TOKENS[rqTok].decimals);
  rqAmt.classList.toggle('bad', !!a && u == null); rqTo.classList.toggle('bad', !!to && !isAddr(to));
  const ok = u != null && isAddr(to), link = ok ? payLink({ to, tok: rqTok, amt: a, memo }) : '';
  $('#rq-out').classList.toggle('hide', !ok);
  if (ok && link !== rqLast) { rqLast = link; $('#rq-link').textContent = link; $('#rq-test').href = link; drawQR($('#rq-qr'), link); }
}
[rqAmt, rqTo, rqMemo].forEach(i => i.addEventListener('input', rqUpdate));
$$('.tok button', $('#rq-form')).forEach(b => b.addEventListener('click', () => { rqTok = b.dataset.t; $$('.tok button', $('#rq-form')).forEach(x => x.classList.toggle('on', x === b)); rqUpdate(); }));
$('#rq-mine').addEventListener('click', () => { if (W.addr) { rqTo.value = W.addr; rqUpdate(); } });
$('#rq-copy').addEventListener('click', e => copy(rqLast, e.currentTarget));
$('#rq-test').addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', rqLast.slice(rqLast.indexOf('#'))); fromHash(); });
$('#rq-form').addEventListener('submit', e => e.preventDefault());

// =====================================================================================  pay
let req = null, paying = false;
function showReq(r) {
  req = r; $('#py-empty').classList.toggle('hide', !!r); $('#py-req').classList.toggle('hide', !r);
  if (!r) return;
  $('#py-amt').innerHTML = `${esc(Number(r.amt).toLocaleString('en-US', { maximumFractionDigits: 6 }))}<small>${esc(r.tok)}</small>`;
  $('#py-memo').textContent = r.memo || '';
  $('#py-to').textContent = r.to; $('#py-to').title = r.to;
  $('#py-state').classList.add('hide'); $('#py-ack').checked = false;
  refreshPay();
}
function refreshPay() {
  if (!req) return;
  const net = $('#py-net'); net.innerHTML = onElysium() ? '<span class="dot blink"></span>Elysium' : '<span class="dot off"></span>Elysium';
  const go = $('#py-go'), u = toUnits(req.amt, TOKENS[req.tok].decimals);
  if (paying) return;
  if (!W.addr) { go.textContent = 'Connect a wallet to pay'; go.disabled = false; go.onclick = openPicker; return; }
  if (!onElysium()) { go.textContent = 'Switch to Elysium'; go.disabled = false; go.onclick = () => toElysium().catch(e => toast(errMsg(e))); return; }
  if (W.addr.toLowerCase() === req.to.toLowerCase()) { go.textContent = 'This request is to your own address'; go.disabled = true; return; }
  const have = W.bal[req.tok];
  if (have != null && u != null && have < u) { go.textContent = `Not enough ${req.tok} (you have ${fromUnits(have, TOKENS[req.tok].decimals, 4)})`; go.disabled = true; return; }
  go.textContent = `Pay ${Number(req.amt).toLocaleString('en-US', { maximumFractionDigits: 6 })} ${req.tok}`;
  go.disabled = !$('#py-ack').checked; go.onclick = pay;
}
$('#py-ack').addEventListener('change', refreshPay);
async function pay() {
  if (!req || paying) return;
  const u = toUnits(req.amt, TOKENS[req.tok].decimals); if (u == null) return;
  paying = true; const go = $('#py-go'), stt = $('#py-state'); go.disabled = true; go.textContent = 'Confirm in your wallet…';
  stt.classList.remove('hide'); stt.innerHTML = '<span>Waiting for your wallet.</span>';
  try {
    const hash = await sendToken(req.tok, req.to, u);
    stt.innerHTML = `<span>Sent. Waiting for a block…</span><a class="link mono small" href="${esc(txUrl(hash))}" target="_blank" rel="noopener">${esc(short(hash, 10, 8))}</a>`;
    go.textContent = 'Settling…';
    const r = await waitTx(hash);
    const okTx = r && (r.status === '0x1' || r.status === 1);
    stt.innerHTML = okTx
      ? `<b>Paid. Block ${fmtInt(parseInt(r.blockNumber, 16))}.</b><a class="link mono small" href="${esc(txUrl(hash))}" target="_blank" rel="noopener">${esc(short(hash, 10, 8))}</a><button class="btn btn-sm btn-ghost" id="py-rc" type="button">Download receipt</button>`
      : r ? `<span class="bad">The transfer reverted on chain.</span><a class="link mono small" href="${esc(txUrl(hash))}" target="_blank" rel="noopener">${esc(short(hash, 10, 8))}</a>` : `<span>No block yet. It may still land; check the explorer.</span><a class="link mono small" href="${esc(txUrl(hash))}" target="_blank" rel="noopener">${esc(short(hash, 10, 8))}</a>`;
    if (okTx) $('#py-rc').onclick = () => receipt({ ...req, from: W.addr, hash, block: parseInt(r.blockNumber, 16) });
    go.textContent = okTx ? 'Paid' : 'Try again'; paying = false; go.disabled = okTx; if (!okTx) refreshPay();
    balances();
  } catch (e) { paying = false; stt.innerHTML = `<span class="bad">${esc(errMsg(e))}</span>`; refreshPay(); }
}
$('#py-open').addEventListener('click', () => { const r = readPayLink($('#py-in').value.trim()); if (!r) { $('#py-in').classList.add('bad'); toast('That is not a STYX pay link.'); return; } $('#py-in').classList.remove('bad'); showReq(r); });
$('#py-in').addEventListener('keydown', e => { if (e.key === 'Enter') $('#py-open').click(); });

// a receipt card, drawn in the browser and saved as a PNG
async function receipt(r) {
  await document.fonts.load('800 40px Manrope'); await document.fonts.load('500 16px JBM');
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 680; const x = cv.getContext('2d');
  x.fillStyle = '#222e78'; x.fillRect(0, 0, 1200, 680);
  x.strokeStyle = 'rgba(242,239,230,.5)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.globalAlpha = 0.5 - i * 0.05; x.beginPath(); for (let s = 0; s < 1200; s += 90 + (i * 23) % 50) { x.moveTo(s + (i * 37) % 40, 560 + i * 12); x.lineTo(s + 40 + (i * 11) % 30, 560 + i * 12); } x.stroke(); }
  x.globalAlpha = 1; x.strokeStyle = '#f2efe6'; x.beginPath(); x.moveTo(0, 548); x.lineTo(1200, 548); x.stroke();
  x.fillStyle = '#f2efe6'; x.font = '800 30px Manrope'; x.fillText('STYX', 70, 96);
  x.font = '500 16px JBM'; x.fillStyle = 'rgba(242,239,230,.6)'; x.fillText('RECEIPT · ELYSIUM · CHAIN 99901', 70, 132);
  x.fillStyle = '#f2efe6'; x.font = '800 96px Manrope'; x.fillText(`${Number(r.amt).toLocaleString('en-US', { maximumFractionDigits: 6 })} ${r.tok}`, 66, 262);
  x.font = '500 22px Manrope'; x.fillStyle = 'rgba(242,239,230,.75)'; if (r.memo) x.fillText(r.memo.slice(0, 70), 70, 306);
  const rows = [['FROM', r.from], ['TO', r.to], ['TX', r.hash], ['BLOCK', String(r.block)], ['SETTLED AS', 'a normal Elysium transfer (public)']];
  x.font = '500 17px JBM'; rows.forEach(([k, v], i) => { x.fillStyle = 'rgba(242,239,230,.5)'; x.fillText(k, 70, 372 + i * 34); x.fillStyle = '#f2efe6'; x.fillText(v, 220, 372 + i * 34); });
  x.fillStyle = '#ffb547'; x.fillRect(1090, 70, 40, 52); x.strokeStyle = '#f2efe6'; x.lineWidth = 3; x.strokeRect(1090, 70, 40, 52);
  const a = document.createElement('a'); a.download = `styx-receipt-${r.hash.slice(2, 10)}.png`; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
}

// =====================================================================================  payroll
let prTok = 'USDC', prRows = [], prBusy = false;
$$('#pr-tok button').forEach(b => b.addEventListener('click', () => { prTok = b.dataset.t; $$('#pr-tok button').forEach(x => x.classList.toggle('on', x === b)); if (prRows.length) check(); }));
function parse(text) {
  const out = [], seen = new Map();
  text.split(/\r?\n/).forEach((line, i) => {
    const raw = line.trim(); if (!raw || raw.startsWith('#')) return;
    const parts = raw.split(/[,;\t ]+/).filter(Boolean);
    if (i === 0 && parts[0] && /addr|wallet|to/i.test(parts[0]) && !isAddr(parts[0])) return;   // a header row
    const [a, amt] = parts; const row = { n: out.length + 1, line: i + 1, addr: a || '', amt: (amt || '').replace(/[$,]/g, ''), err: '', state: '' };
    if (!isAddr(row.addr)) row.err = 'not an address';
    else if (toUnits(row.amt, TOKENS[prTok].decimals) == null) row.err = 'bad amount';
    else { const k = row.addr.toLowerCase(); if (seen.has(k)) row.err = 'repeats line ' + seen.get(k); else seen.set(k, row.line); }
    row.units = row.err ? null : toUnits(row.amt, TOKENS[prTok].decimals);
    out.push(row);
  });
  return out;
}
function check() {
  prRows = parse($('#pr-in').value);
  $('#pr-out').classList.toggle('hide', !prRows.length);
  if (!prRows.length) { toast('Paste at least one line: address, amount.'); return; }
  const good = prRows.filter(r => !r.err), total = good.reduce((s, r) => s + r.units, 0n);
  $('#pr-sum').innerHTML = `<div><small>Lines</small><b>${prRows.length}</b></div><div><small>Ready</small><b>${good.length}</b></div><div><small>Problems</small><b>${prRows.length - good.length}</b></div><div><small>Total</small><b>${fromUnits(total, TOKENS[prTok].decimals, 4)} ${prTok}</b></div>`;
  drawRows(); refreshPayroll();
}
function drawRows() {
  $('#pr-tab').innerHTML = prRows.map(r => `<div class="pr-row"><span>${r.n}</span><span title="${esc(r.addr)}">${esc(short(r.addr, 8, 6) || '—')}</span><span>${esc(r.amt || '—')} ${prTok}</span><span class="${r.err ? 'er' : r.state === 'paid' ? 'dn' : 'ok'}">${esc(r.err || r.state || 'ready')}</span></div>`).join('');
}
function refreshPayroll() {
  const b = $('#pr-pay'); if (!b || prBusy) return;
  const good = prRows.filter(r => !r.err && r.state !== 'paid');
  if (!W.addr) { b.textContent = 'Connect a wallet to pay'; b.disabled = false; b.onclick = openPicker; return; }
  if (!onElysium()) { b.textContent = 'Switch to Elysium'; b.disabled = false; b.onclick = () => toElysium().catch(e => toast(errMsg(e))); return; }
  const total = good.reduce((s, r) => s + r.units, 0n), have = W.bal[prTok];
  if (!good.length) { b.textContent = 'Nothing left to pay'; b.disabled = true; return; }
  if (have != null && have < total) { b.textContent = `Not enough ${prTok} for the whole list`; b.disabled = true; return; }
  b.textContent = `Pay ${good.length} line${good.length > 1 ? 's' : ''}, one by one`; b.disabled = false; b.onclick = payAll;
}
async function payAll() {
  prBusy = true; const b = $('#pr-pay'); b.disabled = true;
  for (const r of prRows) {
    if (r.err || r.state === 'paid') continue;
    r.state = 'confirm in wallet'; drawRows(); b.textContent = `Line ${r.n}: confirm in your wallet`;
    try { const h = await sendToken(prTok, r.addr, r.units); r.state = 'sent'; r.hash = h; drawRows(); const rc = await waitTx(h, 90000); r.state = rc && (rc.status === '0x1' || rc.status === 1) ? 'paid' : 'check explorer'; }
    catch (e) { r.state = (e && e.code === 4001) ? 'skipped' : 'failed'; drawRows(); if (e && e.code === 4001) break; }
    drawRows();
  }
  prBusy = false; balances(); refreshPayroll();
}
$('#pr-check').addEventListener('click', check);
$('#pr-file').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 500000) { toast('That file is too big for a payroll list.'); return; } $('#pr-in').value = await f.text(); check(); });
$('#pr-dl').addEventListener('click', () => {
  const good = prRows.filter(r => !r.err); if (!good.length) return toast('No clean lines to download yet.');
  const blob = new Blob(['address,amount,token\n' + good.map(r => `${r.addr},${r.amt},${prTok}`).join('\n') + '\n'], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'styx-payroll-clean.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
});

// =====================================================================================  the vault, live
$('#v-link').href = addrUrl(VAULT);
async function vault() {
  try {
    const s = await api('/api/status', 10000);
    $('#v-chip').innerHTML = '<span class="dot blink"></span>Live';
    $('#v-block').textContent = fmtInt(s.block);
    const v = s.vault || {};
    $('#v-notes').textContent = v.notes == null ? '—' : fmtInt(v.notes);
    $('#v-hype').textContent = v.hype == null ? '—' : fmt(v.hype, 2);
    $('#v-usdc').textContent = v.usdc == null ? '—' : fmt(v.usdc, 2);
    setTimeout(vault, 6000);
  } catch (e) { $('#v-chip').innerHTML = '<span class="dot off"></span>Offline'; setTimeout(vault, 30000); }
}
vault();

// =====================================================================================  routing
function fromHash() {
  const h = location.hash;
  if (h.startsWith('#pay=')) { const r = readPayLink(h); tab('pay'); if (r) { $('#py-in').value = location.href; showReq(r); } else toast('That pay link is broken or incomplete.'); }
  else if (h === '#payroll') tab('payroll');
  else if (h === '#pay') tab('pay');
}
addEventListener('hashchange', fromHash);
tab('request'); fromHash(); render();
requestAnimationFrame(() => tab(($('.tabs button.on') || tabs[0]).dataset.tab));
