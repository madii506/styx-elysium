// the river: the latest transactions that touched the Gloam vault, newest first, with their block times.
// One eth_getLogs over the last ~3M blocks (about 3.5 days at 100 ms); if that is quiet, back to the vault's first block.
const L = require('./_lib');
const DEPLOY = 3248495, RECENT = 3000000, WANT = 8;
module.exports = L.wrap(async (req, res) => {
  const head = L.hexToNum((await L.rpc(['eth_blockNumber'])).result);
  if (!head) throw new Error('no head');
  const logsFrom = async from => { const r = await L.rpc(['eth_getLogs', [{ address: L.VAULT, fromBlock: '0x' + from.toString(16), toBlock: '0x' + head.toString(16) }]], 12000); if (r.error) throw new Error('logs: ' + r.error); return r.result || []; };
  let from = Math.max(DEPLOY, head - RECENT), logs = await logsFrom(from);
  const group = ls => { const m = new Map(); for (const l of ls) { const k = l.transactionHash; if (!m.has(k)) m.set(k, { tx: k, block: L.hexToNum(l.blockNumber), events: 0 }); m.get(k).events++; } return [...m.values()].sort((a, b) => b.block - a.block); };
  let txs = group(logs);
  if (txs.length < WANT && from > DEPLOY) { from = DEPLOY; logs = await logsFrom(from); txs = group(logs); }
  const top = txs.slice(0, WANT), blocks = [...new Set([head, from, ...top.map(t => t.block)])];
  const times = new Map();
  if (blocks.length) {
    const bt = await L.rpc(blocks.map(b => ['eth_getBlockByNumber', ['0x' + b.toString(16), false]]), 9000).catch(() => []);
    bt.forEach((o, i) => { if (o && o.result) times.set(blocks[i], L.hexToNum(o.result.timestamp)); });
  }
  // the last 24 h: the block at the boundary is found from the real block times of the head and the window start
  const hT = times.get(head), fT = times.get(from);
  let count24h = null, since24 = null;
  if (hT && fT && hT > fT) { const perBlock = (hT - fT) / (head - from); since24 = Math.max(from, Math.round(head - 86400 / perBlock)); count24h = txs.filter(t => t.block >= since24).length; }
  L.send(res, 200, { head, from, fromTime: fT || null, headTime: hT || null, txCount: txs.length, count24h, items: top.map(t => ({ ...t, time: times.get(t.block) || null })), t: Math.floor(Date.now() / 1000) }, 'public, s-maxage=10, stale-while-revalidate=20');
});
