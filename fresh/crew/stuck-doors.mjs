// Doors that let nobody through, and what the walker stands against there. The walk
// is that of tests/fresh-walk.test.js, "the doors let one through", and where straight on does
// not go he bears a little to one side, as anybody does round a motor behind a door.
//
//   node fresh/crew/stuck-doors.mjs <pack> [--box x0,y0,z0,x1,y1,z1]
//
// Doors that are no way for a person are named apart: to the shaft of a goods lift
// (ship/ways-plan.mjs), and to a cupboard, less than CUPBOARD deep behind its leaf.
import {Walker} from '../app/walker.ts';
import {LIFTS} from '../ship/ways-plan.mjs';
import {openPack, machines} from './door-swing.mjs';
import {WAYS, go as walked} from './places.mjs';

const args = process.argv.slice(2), at = args.indexOf('--box'), box = at < 0 ? null : args.splice(at, 2)[1].split(',').map(Number), name = args[0] ?? 'fresh', DT = 1 / 60, CUPBOARD = .45;
const {pack, solid, doors, spots} = openPack(name), f = v => v.map(x => x.toFixed(2)).join(', '), none = [];
let bad = 0, tried = 0;
const shaft = (x, y) => LIFTS.find(L => x > L.box[0] && x < L.box[2] && y > L.box[1] && y < L.box[3]);
// From both sides: an armchair behind a door shows only to whoever comes in.
for (const d of [...doors.list, ...machines(pack, spots)]) for (const way of [1, -1]) {
  if (d.turning || box && [0, 1, 2].some(k => [...d.mid, d.a[2]][k] < box[k] || [...d.mid, d.a[2]][k] > box[k + 3])) continue;
  const nx = -way * (d.b[1] - d.a[1]) / d.long, ny = way * (d.b[0] - d.a[0]) / d.long, start = () => { const w = new Walker(solid); return w.place([d.mid[0] + nx * .5, d.mid[1] + ny * .5, d.a[2] + 1.62], 2) && Math.hypot(w.at[0] - d.mid[0] - nx * .5, w.at[1] - d.mid[1] - ny * .5) <= .15 ? w : null; };
  let w = start(); if (!w) continue; tried++;
  const through = w => (w.at[0] - d.mid[0]) * nx + (w.at[1] - d.mid[1]) * ny < -.15, go = (w, side) => {
    const x = d.mid[0] - nx * .55 - ny * side, y = d.mid[1] - ny * .55 + nx * side;
    for (let i = 0; i < 2 / DT; i++) { const dx = x - w.at[0], dy = y - w.at[1], l = Math.hypot(dx, dy); if (l < .2) break; w.step(DT, [dx / l * 2.2, dy / l * 2.2]); } return through(w);
  };
  if (go(w, 0) || [.25, -.25].some(s => go(start(), s))) continue;
  const lift = shaft(d.mid[0] - nx * .3, d.mid[1] - ny * .3) ?? shaft(d.mid[0] + nx * .3, d.mid[1] + ny * .3); if (lift) { none.push(`${f(d.mid)} z ${d.a[2].toFixed(2)}: shaft of the ${lift.name.toLowerCase()}`); continue; }
  solid.leaves = false; const deep = solid.cast([d.mid[0] - nx * .06, d.mid[1] - ny * .06, d.a[2] + 1.1], [-nx, -ny, 0], CUPBOARD); solid.leaves = true;
  if (deep) { none.push(`${f(d.mid)} z ${d.a[2].toFixed(2)}: cupboard, ${(deep.t + .06).toFixed(2)} deep, before ${deep.kind ?? pack.parts[deep.part].id}`); continue; }
  // A door with a way of its own in places.json, round what stands behind it, is asked by that.
  const led = WAYS.find(q => q.path.some(p => Math.hypot(p[0] - d.mid[0], p[1] - d.mid[1]) < .15 && Math.abs(p[2] - d.a[2]) < .5)); if (led && [led.path, [...led.path].reverse()].every(p => !walked(new Walker(solid), p, pack))) continue;
  bad++;
  const by = new Map();
  for (const h of [.1, .3, .6, .95, 1.2, 1.44, 1.65]) for (let k = 0; k < 32; k++) {
    const t = k * Math.PI / 16, q = solid.cast([w.at[0], w.at[1], w.at[2] + h], [Math.cos(t), Math.sin(t), 0], .4);
    if (q) { const n = q.kind ?? pack.parts[q.part].id, e = by.get(n) ?? {n: 0, near: 9, h: new Set()}; e.n++; e.near = Math.min(e.near, q.t); e.h.add(h); by.set(n, e); }
  }
  console.log(`door ${f(d.mid)} z ${d.a[2].toFixed(2)}, ${d.long.toFixed(2)} wide; stopped at ${f(w.at)}\n    ${[...by].sort((a, b) => a[1].near - b[1].near).slice(0, 5).map(([n, e]) => `${n} at ${e.near.toFixed(2)} (height ${Math.min(...e.h)} to ${Math.max(...e.h)})`).join('\n    ')}`);
}
for (const t of new Set(none)) console.log('no way for a person: ' + t);
console.log(`${bad} of ${tried} ways through a door are shut`);
