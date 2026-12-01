// shared by the API: env, Elysium JSON-RPC with a timeout, small ABI helpers, responses
const env = k => (process.env[k] || '').trim();
const RPC = () => env('RPC_URL') || 'https://rpc.elysium.kinetiq.xyz';
const VAULT = '0x89d3042390204f57b8b4F8949D3c2203E4002164';
const USDC = '0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65';
const WHYPE = '0x6521f9729d6c65e5e743de144f5546f334ea7d15';
// the vault's deployed events differ from older SDK ABIs, so the feed reads every log the vault emits and groups them by transaction
const SEL = { nextIndex: '0xfc7e9c6f', balanceOf: '0x70a08231' };

let nid = 1;
async function rpc(calls, ms = 9000) {           // calls: [[method, params], ...] sent as one JSON-RPC batch
  const one = !Array.isArray(calls[0]); if (one) calls = [calls];
  const body = calls.map(([method, params]) => ({ jsonrpc: '2.0', id: nid++, method, params: params || [] }));
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(RPC(), { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('rpc ' + r.status);
    let j = await r.json(); if (!Array.isArray(j)) j = [j];
    const by = new Map(j.map(x => [x.id, x]));
    const out = body.map(b => { const x = by.get(b.id); if (!x) return { error: 'no answer' }; return x.error ? { error: x.error.message || 'rpc error' } : { result: x.result }; });
    return one ? out[0] : out;
  } finally { clearTimeout(t); }
}
const hexToNum = h => h == null ? null : Number(BigInt(h));
const big = h => (h && h !== '0x') ? BigInt(h) : 0n;
const pad32 = a => a.toLowerCase().replace(/^0x/, '').padStart(64, '0');
function units(n, dec, dp = 6) { const b = 10n ** BigInt(dec); return Number(n / b) + Number(n % b) / Number(b); }

function send(res, code, obj, cache) {
  res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', cache || 'no-store'); res.end(JSON.stringify(obj));
}
const wrap = fn => async (req, res) => { try { await fn(req, res); } catch (e) { send(res, 502, { error: String(e && e.message || e).slice(0, 200) }); } };
module.exports = { env, rpc, hexToNum, big, pad32, units, send, wrap, VAULT, USDC, WHYPE, SEL };
