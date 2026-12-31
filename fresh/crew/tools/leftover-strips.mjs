// Floor that a disc of .75 m cannot reach, deck by deck: strips left over between walls, in plan only.
//   node fresh/crew/tools/leftover-strips.mjs [deck]
// tests/fresh-leftover.test.js asks for a source for every one.
import {pathToFileURL} from 'node:url';
import {deckHalf, inside, plan} from '../../ship/plan.mjs';

export const DISC = .75;
const S = 25, X0 = -10, Y0 = -16, W = 272 * S, H = 32 * S, FAR = 1e9;

// Squared distance to the nearest cell that is 0 (Felzenszwalb and Huttenlocher 2004), rows then columns.
function squares(on) {
  const f = new Float64Array(W * H), n = Math.max(W, H), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n); for (let i = 0; i < f.length; i++) f[i] = on[i] ? FAR : 0;
  const line = (at, step, len) => {
    for (let q = 0; q < len; q++) g[q] = f[at + q * step]; let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) { let s; do { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); v[++k] = q; z[k] = s; z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[at + q * step] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let y = 0; y < H; y++) line(y * W, 1, W); for (let x = 0; x < W; x++) line(x, W, H); return f;
}
export function strips(d) {
  const free = new Uint8Array(W * H), h = plan.houses[d], out = [];
  for (let i = 0; i < W; i++) { const x = (i + .5) / S + X0; let half = 0; try { half = deckHalf(d, x) || 0; } catch {} if (half > .2) for (let j = 0; j < H; j++) if (Math.abs((j + .5) / S + Y0) < half) free[j * W + i] = 1; }
  const wall = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * S * 2) || 1; for (let k = 0; k <= n; k++) { const i = Math.floor((p[0] + (q[0] - p[0]) * k / n - X0) * S), j = Math.floor((p[1] + (q[1] - p[1]) * k / n - Y0) * S); for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (i + a >= 0 && i + a < W && j + b >= 0 && j + b < H) free[(j + b) * W + i + a] = 0; } };
  for (const w of h.walls) wall(w.p, w.q); for (const b of plan.bulkheads) if ((b.deck ?? b.d) === d) wall(b.a, b.b);
  const from = squares(free), r = DISC / 2 * S, away = new Uint8Array(W * H); for (let i = 0; i < away.length; i++) away[i] = Math.sqrt(from[i]) < r - .6 ? 1 : 0;
  const to = squares(away), left = new Uint8Array(W * H); for (let i = 0; i < left.length; i++) left[i] = free[i] && Math.sqrt(to[i]) > r + 1.2 ? 1 : 0;
  for (let i = 0; i < left.length; i++) if (left[i]) {
    const heap = [i]; left[i] = 0; let n = 0, deep = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (heap.length) { const c = heap.pop(), x = c % W, y = (c - x) / W; n++; deep = Math.max(deep, from[c]); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); for (const [q, ok] of [[c - 1, x > 0], [c + 1, x < W - 1], [c - W, y > 0], [c + W, y < H - 1]]) if (ok && left[q]) { left[q] = 0; heap.push(q); } }
    const area = n / S / S, wide = 2 * Math.sqrt(deep) / S, long = area / Math.max(wide, .05); if (area < .35 || wide < .12 || long < .9) continue;
    const box = [x0 / S + X0, x1 / S + X0, y0 / S + Y0, y1 / S + Y0].map(v => +v.toFixed(2)), x = (box[0] + box[1]) / 2, y = (box[2] + box[3]) / 2; out.push({d, x: box.slice(0, 2), y: box.slice(2), wide: +wide.toFixed(2), long: +long.toFixed(1), room: h.rooms.find(q => inside(q.ring, x, y))?.id ?? null});
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const d of process.argv[2] ? [process.argv[2]] : Object.keys(plan.houses)) for (const q of strips(d)) console.log(`${d.padEnd(6)} x ${q.x.join(' to ')}  y ${q.y.join(' to ')}  wide ${q.wide} long ${q.long}  ${q.room ?? '-'}`);
