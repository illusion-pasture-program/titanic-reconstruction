// Windows of the plan that something solid stands before: plating and lining
// each believed the other had the window.
//
//   node fresh/crew/tools/blind.mjs [module,module]     default: all that touch the weather
//
// Five rays go through every window that looks into the open, from a hand's
// breadth outside the outermost plate to .5 m inside. Glass lets them on. When
// all five stop, the window is blind, and the parts that stop them are named.
import {fileURLToPath} from 'node:url';
import {Ship, MATERIALS} from '../../ship/core.mjs';
import {plan, deckZ, deckHalf, raisedAt} from '../../ship/plan.mjs';
import {exposed} from '../../ship/air.mjs';

const CLEAR = ['glass', 'lead', 'portOutside', 'view', 'cut'];
export function blind(ship, {decks = ['B', 'A', 'boat']} = {}) {
  const names = Object.values(MATERIALS), P = ship.pos, I = ship.idx, grid = new Map(), key = (x, y) => Math.floor(x) * 1000 + Math.floor(y) + 500;
  const owner = []; for (const p of ship.parts) for (let t = p.from; t < p.to; t += 3) {
    const c = [0, 1, 2].map(k => I[t + k] * 3); if (Math.max(...c.map(v => P[v + 2])) < 20) continue;
    if (CLEAR.includes(names[ship.vmat[I[t]]].kind)) continue;
    const xs = c.map(v => P[v]), ys = c.map(v => P[v + 1]);
    for (let i = Math.floor(Math.min(...xs)); i <= Math.floor(Math.max(...xs)); i++) for (let j = Math.floor(Math.min(...ys)); j <= Math.floor(Math.max(...ys)); j++) { const k = i * 1000 + j + 500; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
  }
  for (const p of ship.parts) if (p.to > p.from) owner.push([p.from, p.to, p.id]);
  const who = t => owner.find(o => t >= o[0] && t < o[1])?.[2];
  const stop = (o, d) => {
    const cells = new Set([0, .25, .5, .75, 1].map(t => key(o[0] + d[0] * t, o[1] + d[1] * t))); let best = 1, by = null;
    for (const c of cells) for (const t of grid.get(c) ?? []) {
      const [a, b, e] = [0, 1, 2].map(k => I[t + k] * 3), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[e + k] - P[a + k]), h = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * h[0] + u[1] * h[1] + u[2] * h[2]; if (Math.abs(det) < 1e-10) continue;
      const s = [0, 1, 2].map(k => o[k] - P[a + k]), m = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (m < 0 || m > 1) continue;
      const q = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], n = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (n < 0 || m + n > 1) continue;
      const r = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; if (r >= 0 && r < best) { best = r; by = who(t); }
    }
    return by;
  };
  const out = [], seen = new Set(); let looked = 0;
  for (const d of decks) for (const w of plan.houses[d].walls) {
    if (w.opening?.type !== 'window') continue;
    const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], id = d + m.map(v => v.toFixed(1)); if (seen.has(id)) continue; seen.add(id);
    const side = [1, -1].map(k => [e[1] * k, -e[0] * k]).find(n => { const x = m[0] + n[0] * .3, y = m[1] + n[1] * .3; return Math.abs(y) > deckHalf(d, x) - .05 || Math.abs(m[1]) > 13.5 && Math.abs(y) > Math.abs(m[1]) || exposed(d, x, y); }); if (!side) continue; looked++;
    const z = deckZ(d, m[0]) + raisedAt(d, m[0] - side[0] * .3, m[1] - side[1] * .3) + (w.opening.sill ?? .98), h = w.opening.height ?? 1.19;
    const by = [[-.27, .3], [.23, .33], [-.21, .58], [.29, .62], [.07, .44]].map(([u, v]) => stop([m[0] + e[0] * u * l + side[0] * .2, m[1] + e[1] * u * l + side[1] * .2, z + v * h], [-side[0] * .7, -side[1] * .7, 0]));
    if (by.every(Boolean)) out.push({deck: d, room: w.room, at: [...m, z + h / 2].map(v => +v.toFixed(2)), by: [...new Set(by)]});
  }
  return {looked, blind: out};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {assemble} = await import('../../ship/modules.mjs'), s = new Ship();
  await assemble(s, {only: (process.argv[2] ?? 'hull,front,upper,cabins,smoking,lounge,restaurant,stairs,baths,second,first,openings').split(',')});
  const r = blind(s); console.log(`${r.looked} windows to the open, ${r.blind.length} blind`);
  for (const b of r.blind) console.log(`${b.deck} ${b.room} at ${b.at.join(', ')}: ${b.by.join(', ')}`);
}
