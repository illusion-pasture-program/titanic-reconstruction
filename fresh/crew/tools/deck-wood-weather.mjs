// Which floors the weather reaches, asked of the drawn ship and not of the plan: air is let
// in from the planked decks at breast height over the bulwarks (UP), and walls, shut doors
// and panes stop it. Lists what covers every floor it comes to.
//
//   node fresh/crew/tools/deck-wood-weather.mjs [--only front,hull,...]
import {pathToFileURL} from 'node:url';
import {Ship, MATERIALS} from '../../ship/core.mjs';
import {assemble} from '../../ship/modules.mjs';
import {deckZ, stripsAt} from '../../ship/plan.mjs';
import {foreTop} from '../../ship/front.mjs';
import {half} from '../../ship/sheets.mjs';

export const UP = 1.55, S = .1, WIDE = 1.4;
const X0 = -12, Y0 = -16, NX = 2750, NY = 320, NAMES = Object.keys(MATERIALS);
export const WOOD = /^(deckWood\d|deckMargin|deckMarginGrey|deckSeam|deckGutter|teakDeck)$/;

// For one deck: a grid of what lies on top there, and whether air reaches it.
export function weather(s, d, up = UP) {
  const P = s.pos, wall = new Uint8Array(NX * NY), top = new Int32Array(NX * NY).fill(-1), high = new Float32Array(NX * NY).fill(-9), at = (x, y) => Math.floor((x - X0) / S) + NX * Math.floor((y - Y0) / S);
  const zAt = new Map(), z = x => { const k = Math.round(x * 20); if (!zAt.has(k)) zAt.set(k, d === 'C' && x < -7.12 ? deckZ('C', -7.12) : d === 'B' && x > 220.8 && x < 259 ? foreTop(k / 20) - .12 : [0, .05, -.05].reduce((v, o) => Number.isNaN(v) && stripsAt(d, k / 20 + o).length ? deckZ(d, k / 20 + o) : v, NaN)); /* rounded, an end of a deck may fall outside it */ return zAt.get(k); };
  for (let t = 0; t < s.idx.length; t += 3) {
    const v = [0, 1, 2].map(k => s.idx[t + k] * 3), q = v.map(i => [P[i], P[i + 1], P[i + 2] - z(P[i])]); if (q.some(p => Number.isNaN(p[2]))) continue;
    const lo = Math.min(q[0][2], q[1][2], q[2][2]), hi = Math.max(q[0][2], q[1][2], q[2][2]);
    if (lo < up && hi > up) { // where the wall cuts that height
      const c = []; for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3]; if ((a[2] > up) !== (b[2] > up)) { const f = (up - a[2]) / (b[2] - a[2]); c.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }
      if (c.length === 2) { const l = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), n = Math.ceil(l / (S / 3)); for (let i = 0; i <= n; i++) { const k = at(c[0][0] + (c[1][0] - c[0][0]) * i / Math.max(1, n), c[0][1] + (c[1][1] - c[0][1]) * i / Math.max(1, n)); if (k >= 0 && k < wall.length) wall[k] = 1; } }
    }
    if (hi < .22 && lo > -.12 && s.nrm[v[0] + 2] > .8) { // a floor
      const x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1]));
      const D = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (Math.abs(D) < 1e-9) continue;
      for (let i = Math.floor((x0 - X0) / S); i <= (x1 - X0) / S; i++) for (let j = Math.floor((y0 - Y0) / S); j <= (y1 - Y0) / S; j++) {
        const x = X0 + (i + .5) * S, y = Y0 + (j + .5) * S, a = ((x - q[0][0]) * (q[2][1] - q[0][1]) - (y - q[0][1]) * (q[2][0] - q[0][0])) / D, b = ((q[1][0] - q[0][0]) * (y - q[0][1]) - (q[1][1] - q[0][1]) * (x - q[0][0])) / D;
        if (a < -1e-6 || b < -1e-6 || a + b > 1 + 1e-6) continue; const h = q[0][2] + (q[1][2] - q[0][2]) * a + (q[2][2] - q[0][2]) * b, k = i + NX * j; if (k >= 0 && k < top.length && h > high[k]) { high[k] = h; top[k] = t; }
      }
    }
  }
  // A door may stand open and a pane be left out: air goes only where a disc of WIDE passes,
  // and from there WIDE further to the walls themselves.
  const R = Math.round(WIDE / 2 / S), near = new Uint8Array(NX * NY), disc = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R) disc.push(i + NX * j);
  for (let k = 0; k < wall.length; k++) if (wall[k]) for (const o of disc) if (k + o >= 0 && k + o < near.length) near[k + o] = 1;
  // It comes from outside the ship, and from the planks where a rail or screen shuts that way.
  const air = new Uint8Array(NX * NY), todo = [], rim = []; for (let k = 0; k < top.length; k++) if (!near[k] && (k < NX || k >= NX * (NY - 1) || top[k] >= 0 && /^deck\/.*\/planks$/.test(s.parts[s.vpart[s.idx[top[k]]]].id))) { air[k] = 1; todo.push(k); }
  while (todo.length) { const k = todo.pop(); rim.push(k); for (const n of [k - 1, k + 1, k - NX, k + NX]) if (n >= 0 && n < air.length && !air[n] && !near[n]) { air[n] = 1; todo.push(n); } }
  for (let step = 0, edge = rim; step < R; step++) { const next = []; for (const k of edge) for (const n of [k - 1, k + 1, k - NX, k + NX]) if (n >= 0 && n < air.length && !air[n] && !wall[n]) { air[n] = 1; next.push(n); } edge = next; }
  return {air, top, high, wall};
}
// What covers a floor, and not a thing that stands on one.
export const COVERING = /^(lino\w*|carpet|cement|floorTile|steelGrey|scrubbed|stairsFloor|teakDeck|deck[A-Z]\w*|\w+(Lino|Carpet|Check|Floor|Tiles?))$/;
// Patches of floor the air reaches, by part and covering, over `least` m2. Where the side
// leans in above a deck, its edge lies outside the plate at breast height: not counted.
export function covers(s, d, least = .3) {
  const {air, top} = weather(s, d), by = new Map(), lean = (x, y) => (d === 'B' || d === 'C') && x > -9 && Math.abs(y) > half(x, (stripsAt(d, x).length ? deckZ(d, x) : 24) + UP) - .25;
  // One cell wide is the foot of a wall or the crack at an edge, and no floor.
  const what = k => air[k] && top[k] >= 0 ? s.vpart[s.idx[top[k]]] * 4096 + (WOOD.test(NAMES[s.vmat[s.idx[top[k]]]]) ? 4095 : s.vmat[s.idx[top[k]]]) : -1, broad = k => { const m = what(k); return [1, -1].some(i => [NX, -NX].some(j => what(k + i) === m && what(k + j) === m && what(k + i + j) === m)); };
  for (let k = 0; k < air.length; k++) if (air[k] && top[k] >= 0 && broad(k) && !lean(X0 + (k % NX + .5) * S, Y0 + (Math.floor(k / NX) + .5) * S)) { const v = s.idx[top[k]], id = s.parts[s.vpart[v]].id, m = NAMES[s.vmat[v]] ?? '?', key = id + ' ' + m, x = X0 + (k % NX + .5) * S, y = Y0 + (Math.floor(k / NX) + .5) * S; const q = by.get(key) ?? by.set(key, {d, id, m, area: 0, lo: [99, 99, 999], x: [999, -999], y: [999, -999]}).get(key); q.area += S * S; q.x = [Math.min(q.x[0], x), Math.max(q.x[1], x)]; q.y = [Math.min(q.y[0], y), Math.max(q.y[1], y)]; }
  return [...by.values()].filter(q => q.area > least).sort((a, b) => b.area - a.area);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = new Ship(), k = process.argv.indexOf('--only'); await assemble(s, k < 0 ? {} : {only: process.argv[k + 1].split(',')});
  for (const d of ['boat', 'A', 'B', 'C']) for (const q of covers(s, d)) console.log(d, WOOD.test(q.m) ? 'wood ' : 'OTHER', q.area.toFixed(1).padStart(7), 'm2', q.m.padEnd(16), q.id, `x ${q.x.map(v => v.toFixed(1)).join(' to ')}, y ${q.y.map(v => v.toFixed(1)).join(' to ')}`);
  // Wood anywhere that is still one plain sheet.
  for (const p of s.parts) { let n = 0, z = 0; for (let t = p.from; t < p.to; t += 3) if (NAMES[s.vmat[s.idx[t]]] === 'teakDeck') { n++; z = s.pos[s.idx[t] * 3 + 2]; } if (n) console.log('plain', p.id, n, 'triangles, z', z.toFixed(2)); }
}
