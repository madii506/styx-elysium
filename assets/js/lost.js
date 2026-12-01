// the 404: the ferry adrift on an empty river
import { boot } from './core.js?v=3';
import { river } from './scene.js?v=3';
import { navbar } from './navbar.js?v=4';
import { reconnect } from './wallet.js?v=3';
boot(); navbar(); reconnect();
river(document.getElementById('c'), (W, H) => ({
  WL: Math.round(H * 0.66), s: W > 700 ? 0.9 : 0.7,
  ridges: [{ peaks: [[0.05, 0.4, 0.06], [0.16, 0.28, 0.05], [0.86, 0.3, 0.05], [0.97, 0.44, 0.06]], angle: 72, gap: 4, ha: 0.32, oa: 0.85, ow: 1.3, depth: 0.5, rough: 6 }],
  moon: { x: W * 0.78, y: H * 0.12 + 40, r: 22 }, stars: 30, starMaxY: H * 0.6, starOk: (x, y) => y > 70,
  mist: [[0, W * 0.4, H * 0.66 - 12, 0.45, 4], [W * 0.6, W, H * 0.66 - 16, 0.4, 3]],
  ferry: { x0: W * 0.2, x1: W * 0.8, y: H * 0.66 + (H * 0.34) * 0.45, s: W > 700 ? 0.6 : 0.42, T: 60 },
  clear: [], density: () => 0.4, notes: false,
}), { seed: 404 });
