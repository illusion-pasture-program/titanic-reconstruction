// Can one get in at the door? doorways.mjs asks only about the opening itself; a duct from floor
// to ceiling half a pace behind it passed there (the four aft baths on E, x 55.78, found in
// fresh-v4). Here every door has a way in: DEEP on both sides of its wall, as wide as the
// opening, from the ankle to the head of a man. What stands in it may leave a gap of ROOM
// beside it, no less.
//
//   inTheWay(entries) -> [{run, door, left, depth}]   left: the widest gap beside it; depth: how near the wall
import {doors} from './doorways.mjs';
import {work} from '../../ship/systems.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {DOORS as PASSAGE, INNER} from '../../ship/trades/passage.mjs';

export const DEEP = .60, ROOM = .55; // .45 let a riser pass at D x 80.50 that stuck-doors.mjs could not get by
// Doors of the working passage on E that stand in no wall of plan.houses: those of the boiler
// casing. That of the after end had the shaft v-1aft .05 behind it. `shut` ones lead nowhere yet.
const CASING = PASSAGE.filter(d => d.wall === 'inner' && !d.shut).map(d => { const y = INNER.find(w => d.x >= w.a && d.x <= w.b).y, z = deckZ('E', d.x, y); return {id: 'E/passage ' + d.id, a: [d.x - d.w / 2, y], b: [d.x + d.w / 2, y], z0: z, z1: z + (d.h ?? 2), d: 'E'}; });
const LOW = .1, HIGH = 1.9;
const half = e => Array.isArray(e.size) ? e.size.map(v => v / 2) : [(e.d ?? e.size ?? .1) / 2, (e.d ?? e.size ?? .1) / 2];

export function inTheWay(entries) {
  const D = [...doors(), ...CASING], out = [];
  for (const e of entries) {
    // A leaning leg is looked at in short pieces: one box round all of it would stand where nothing is.
    const L = work(e).line, line = [L[0]], [w, h] = half(e), s = e.side ?? [0, 1, 0];
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], lean = [0, 1, 2].filter(k => Math.abs(b[k] - a[k]) > .02).length > 1, n = lean ? Math.ceil(Math.hypot(...b.map((v, k) => v - a[k])) / .1) : 1; for (let j = 1; j <= n; j++) line.push(a.map((v, k) => v + (b[k] - v) * j / n)); }
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], up = Math.abs(b[2] - a[2]) > .6 * Math.hypot(...b.map((v, k) => v - a[k]));
      // The body round this leg, as a box along the ship's axes: upright by its side, level by its width.
      const gx = up ? (Math.abs(s[0]) > .5 ? w : h) : Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0 : w, gy = up ? (Math.abs(s[0]) > .5 ? h : w) : gx ? 0 : w, gz = up ? 0 : h;
      const box = [[0, gx], [1, gy], [2, gz]].map(([k, g]) => [Math.min(a[k], b[k]) - g, Math.max(a[k], b[k]) + g]);
      for (const d of D) {
        if (box[2][0] > d.z0 + HIGH || box[2][1] < d.z0 + LOW) continue;
        const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], l = Math.hypot(dx, dy); if (l < .3) continue; const u = [dx / l, dy / l], C = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([p, q]) => [box[0][p] - d.a[0], box[1][q] - d.a[1]]);
        const along = C.map(c => c[0] * u[0] + c[1] * u[1]), off = C.map(c => c[1] * u[0] - c[0] * u[1]), A = [Math.min(...along), Math.max(...along)], O = [Math.min(...off), Math.max(...off)];
        if (A[1] < .01 || A[0] > l - .01 || O[0] > DEEP || O[1] < -DEEP) continue;
        const left = Math.max(A[0], l - A[1]); if (left >= Math.min(ROOM, l - .06)) continue; const depth = O[0] > 0 ? O[0] : O[1] < 0 ? -O[1] : 0;
        const old = out.find(o => o.run === e.id && o.door === d.id); if (old) { old.depth = Math.min(old.depth, depth); old.left = Math.min(old.left, left); } else out.push({run: e.id, door: d.id, left: Math.max(0, left), depth});
      }
    }
  }
  return out;
}
