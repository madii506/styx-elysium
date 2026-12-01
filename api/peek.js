// what the chain knows about one address: HYPE, USDC, how many transactions it has sent, wallet or contract.
// Read from Elysium on each call; nothing is stored or logged by this function.
const L = require('./_lib');
module.exports = L.wrap(async (req, res) => {
  const a = String(new URL(req.url, 'http://x').searchParams.get('a') || '').trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return L.send(res, 400, { error: 'not an address' });
  const [bn, bal, nonce, code, usdc] = await L.rpc([
    ['eth_blockNumber'],
    ['eth_getBalance', [a, 'latest']],
    ['eth_getTransactionCount', [a, 'latest']],
    ['eth_getCode', [a, 'latest']],
    ['eth_call', [{ to: L.USDC, data: L.SEL.balanceOf + L.pad32(a) }, 'latest']],
  ]);
  if (bn.error) throw new Error('elysium rpc: ' + bn.error);
  const ok = x => x && !x.error && x.result != null;
  L.send(res, 200, {
    address: a, block: L.hexToNum(bn.result),
    hype: ok(bal) ? L.units(L.big(bal.result), 18) : null,
    usdc: ok(usdc) && usdc.result !== '0x' ? L.units(L.big(usdc.result), 6) : (ok(usdc) ? 0 : null),
    sent: ok(nonce) ? L.hexToNum(nonce.result) : null,
    contract: ok(code) ? code.result !== '0x' && code.result !== '0x0' : null,
  }, 'public, s-maxage=8');
});
