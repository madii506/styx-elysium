// what the site shows about the coin: set these in Vercel's environment, never in the code
const L = require('./_lib');
module.exports = L.wrap(async (req, res) => {
  const ca = L.env('STYX_CA'), x = L.env('STYX_X'), trade = L.env('STYX_TRADE');
  L.send(res, 200, {
    ca: /^0x[0-9a-fA-F]{40}$/.test(ca) ? ca : null,
    x: /^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}$/.test(x) ? x : null,
    trade: /^https:\/\//.test(trade) ? trade : null,
    ferry: L.env('STYX_FERRY') === '1',
    engine: L.env('STYX_ENGINE') === '1',
  }, 'public, s-maxage=60');
});
