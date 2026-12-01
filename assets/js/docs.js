// docs: contents that follow the reader, copy buttons, the live block in the network table
import { $, $$, boot, api, fmtInt, copy } from './core.js?v=2';
import { river } from './scene.js?v=2';
import { navbar } from './navbar.js?v=2';
import { reconnect } from './wallet.js?v=2';

boot(); navbar(); reconnect();
river($('#docs-c'), (W, H) => ({
  WL: Math.round(H * 0.84), s: 0.8, ridges: [],
  moon: W > 700 ? { x: W * 0.82, y: H * 0.36, r: 18 } : null,
  stars: W > 700 ? 30 : 12, starMaxY: H * 0.75, starOk: (x, y) => y > 70 && !(x < W * 0.5 && y > H * 0.35),
  mist: [[W * 0.5, W, H * 0.84 - 10, 0.4, 4]],
  ferry: { x0: W * (W > 700 ? 0.62 : 0.3), x1: W * 0.88, y: H * 0.84 + 22, s: W > 700 ? 0.36 : 0.28, T: 34 },
  clear: [], density: () => 0.42, notes: false,
}), { seed: 31 });

const links = $$('.toc a'), secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
secs.forEach(s => io.observe(s));
addEventListener('scroll', () => { const d = $('.doc'), r = d.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); $('#toc-p').style.transform = `scaleX(${p.toFixed(3)})`; }, { passive: true });

$$('.cp').forEach(b => b.addEventListener('click', () => copy($('code', b.parentElement).textContent, b)));
$$('code.addr').forEach(c => { c.title = 'Click to copy'; c.addEventListener('click', () => { copy(c.textContent); const o = c.textContent; c.textContent = 'copied'; setTimeout(() => { c.textContent = o; }, 900); }); });

(async function block() {
  try { const s = await api('/api/status', 9000); $('#net-block').textContent = fmtInt(s.block); setTimeout(block, 5000); }
  catch (e) { $('#net-block').textContent = 'RPC did not answer'; setTimeout(block, 30000); }
})();
