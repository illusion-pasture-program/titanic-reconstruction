// Slots in the plate floors and galleries of the machinery spaces (owner's note 125: a seam through
// which one sees the light or the dark of the space below).
//
//   node fresh/crew/tools/floor-slots.mjs [x0 x1]
//
// Lines are drawn over all plates, .13 m apart along and across the ship, and followed at steps of 1 mm
// where the plate ends. Where it goes on within MOST at nearly the same height there is a slot; it is closed
// if something lies under it within DEEP. What is left is listed, one line for each joint.
import {pathToFileURL} from 'node:url';
export const MOST = .045, DEEP = .13, LEVEL = .03;
const FLOOR = /^(machCheck|machCheckDark|machGrating)/;
// `ship`: drawn parts. Returns [{at: [x, y, z], along: 'x' | 'y', wide, part}].
export function slots(ship, names, {x0 = 44, x1 = 102.5, by = .13} = {}) {
  const V = i => [0, 1, 2].map(k => ship.pos[ship.idx[i] * 3 + k]), C = .25, cells = new Map(), key = (i, j) => i * 4096 + j + 2048, floors = [];
  for (const p of ship.parts) if (/^(machinery|hull\/(bulkheads|tank|decks?)|openings)/.test(p.id)) for (let t = p.from; t < p.to; t += 3) {
    const [a, b, c] = [V(t), V(t + 1), V(t + 2)], lo = [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])), hi = [0, 1, 2].map(k => Math.max(a[k], b[k], c[k])); if (hi[0] < x0 || lo[0] > x1 || lo[2] > 12) continue;
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(nz) < 1e-9) continue;
    const T = {a, b, c, nz, lo, hi, part: p.id, floor: FLOOR.test(names[ship.vmat[ship.idx[t]]] ?? '') && nz > 0 && hi[2] - lo[2] < .02};
    if (T.floor) floors.push(T);
    for (let i = Math.floor(lo[0] / C); i <= Math.floor(hi[0] / C); i++) for (let j = Math.floor(lo[1] / C); j <= Math.floor(hi[1] / C); j++) { const k = key(i, j); (cells.get(k) ?? cells.set(k, []).get(k)).push(T); }
  }
  // Surfaces under or over a point between two heights, the highest first.
  const at = (x, y, z0, z1, floor = false) => { let best = null; for (const t of cells.get(key(Math.floor(x / C), Math.floor(y / C))) ?? []) { if (floor && !t.floor || t.hi[2] < z0 || t.lo[2] > z1 || x < t.lo[0] || x > t.hi[0] || y < t.lo[1] || y > t.hi[1]) continue; const {a, b, c, nz} = t, u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / nz, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / nz; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (z >= z0 && z <= z1 && (best === null || z > best)) best = z; } return best; };
  const out = new Map();
  for (const t of floors) for (const [k, m] of [[0, 1], [1, 0]]) for (let w = Math.ceil(t.lo[m] / by) * by + .0007; w < t.hi[m]; w += by) {
    // The two ends of this triangle on the line.
    const cut = []; for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) if ((p[m] > w) !== (q[m] > w)) { const s = (w - p[m]) / (q[m] - p[m]); cut.push([p[k] + s * (q[k] - p[k]), p[2] + s * (q[2] - p[2])]); }
    if (cut.length < 2) continue; cut.sort((p, q) => p[0] - q[0]); const [e, z] = cut.at(-1), P = v => k === 0 ? [v, w] : [w, v]; if (P(e)[0] < x0 || P(e)[0] > x1) continue; // what lies beyond was not read in
    if (at(...P(e + .0008), z - LEVEL, z + LEVEL, true) !== null) continue; // the plate goes on
    let far = null; for (let d = .0015; d < MOST; d += .001) if (at(...P(e + d), z - LEVEL, z + LEVEL, true) !== null) { far = d; break; }
    if (far === null) continue; // its true edge
    let open = 0, n = 0; for (let d = .0008; d < far; d += .0012) { n++; if (at(...P(e + d), z - DEEP, z + LEVEL * 2) === null) open++; }
    if (!open) continue; const [x, y] = P(e + far / 2), id = `${k}/${t.part}/${(e + far / 2).toFixed(2)}/${z.toFixed(1)}`, o = out.get(id) ?? out.set(id, {at: [x, y, z], along: 'yx'[k], wide: far, part: t.part, lines: 0, from: w, to: w}).get(id); o.lines++; o.from = Math.min(o.from, w); o.to = Math.max(o.to, w); o.wide = Math.max(o.wide, far);
  }
  return [...out.values()].sort((a, b) => a.part.localeCompare(b.part) || a.at[0] - b.at[0]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {Ship} = await import('../../ship/core.mjs'), {MATERIALS} = await import('../../ship/materials.mjs'), {assemble} = await import('../../ship/modules.mjs'), [x0, x1] = process.argv.slice(2).map(Number);
  const s = new Ship(); s.kinds = new Ship(); await assemble(s, {only: ['machinery', 'hull', 'openings']}); const L = slots(s, Object.keys(MATERIALS), {...x0 && {x0, x1}}), by = Map.groupBy(L, q => q.part);
  for (const [part, l] of by) console.log(`${String(l.length).padStart(4)} ${part}: ${l.slice(0, 6).map(q => `${q.at.map(v => v.toFixed(2)).join(' ')} (${(q.wide * 1000).toFixed(0)} mm, ${q.lines} lines, ${q.from.toFixed(2)} to ${q.to.toFixed(2)})`).join('; ')}`); console.log(L.length, 'slots');
}
