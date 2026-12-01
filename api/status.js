// the live strip: block, gas, and the Gloam vault's notes and balances, all read from Elysium on each call (5 s edge cache)
const L = require('./_lib');
module.exports = L.wrap(async (req, res) => {
  const [bn, gas, cid, ni, hype, whype, usdc] = await L.rpc([
    ['eth_blockNumber'], ['eth_gasPrice'], ['eth_chainId'],
    ['eth_call', [{ to: L.VAULT, data: L.SEL.nextIndex }, 'latest']],
    ['eth_getBalance', [L.VAULT, 'latest']],
    ['eth_call', [{ to: L.WHYPE, data: L.SEL.balanceOf + L.pad32(L.VAULT) }, 'latest']],
    ['eth_call', [{ to: L.USDC, data: L.SEL.balanceOf + L.pad32(L.VAULT) }, 'latest']],
  ]);
  if (bn.error) throw new Error('elysium rpc: ' + bn.error);
  const ok = x => x && !x.error && x.result && x.result !== '0x';
  const hy = (ok(hype) ? L.big(hype.result) : 0n) + (ok(whype) ? L.big(whype.result) : 0n);
  L.send(res, 200, {
    chainId: L.hexToNum(cid.result), block: L.hexToNum(bn.result),
    gasGwei: ok(gas) ? L.units(L.big(gas.result), 9) : null,
    vault: {
      address: L.VAULT,
      notes: ok(ni) ? Number(L.big(ni.result)) : null,
      hype: ok(hype) || ok(whype) ? L.units(hy, 18) : null,
      usdc: ok(usdc) ? L.units(L.big(usdc.result), 6) : null,
    },
    t: Math.floor(Date.now() / 1000),
  }, 'public, s-maxage=5, stale-while-revalidate=10');
});
