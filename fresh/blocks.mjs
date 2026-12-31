// What stands in the way of the doors one cannot walk through:
//   node fresh/blocks.mjs            every blocked door and what blocks it
import {readFileSync} from 'node:fs';
import {Solid} from './app/solid.ts';
import {Walker} from './app/walker.ts';
import {Doors} from './app/doors.ts';

const dir = new URL(`../public/${process.argv[2] ?? 'fresh'}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), spots = read('spots.bin'), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), spots), doors = new Doors(pack, spots), far = 1 + pack.leaves[0].length;
const deckOf = (x, y, z) => pack.rooms.filter(r => x > r.lo[0] - .8 && x < r.hi[0] + .8 && y > r.lo[1] - .8 && y < r.hi[1] + .8 && Math.abs(r.lo[2] - z) < .7).map(r => r.name).slice(0, 3).join(' / ');
let odd = 0, bad = 0;
for (const d of doors.list) {
  if (d.turning) continue;
  const nx = -(d.b[1] - d.a[1]) / d.long, ny = (d.b[0] - d.a[0]) / d.long, z = d.a[2], w = new Walker(solid), why = new Map(); let sides = 0, passed = 0;
  for (const s of [1, -1]) {
    if (!w.place([d.mid[0] + nx * .55 * s, d.mid[1] + ny * .55 * s, z + 1.62], 2) || Math.hypot(w.at[0] - d.mid[0] - nx * .55 * s, w.at[1] - d.mid[1] - ny * .55 * s) > .2) continue;
    sides++;
    for (let i = 0; i < 60; i++) { const dx = d.mid[0] - nx * .6 * s - w.at[0], dy = d.mid[1] - ny * .6 * s - w.at[1], l = Math.hypot(dx, dy) || 1; w.step(1 / 60, [dx / l * 2.2, dy / l * 2.2]); }
    if (((w.at[0] - d.mid[0]) * nx + (w.at[1] - d.mid[1]) * ny) * s < -.15) passed++;
  }
  if (passed) continue;
  if (!sides) odd++; else bad++;
  // What do rays through the doorway meet, at heights the body cannot step over?
  solid.leaves = false;
  for (const h of [.5, .9, 1.4]) for (const s of [1, -1]) for (const e of [-.15, 0, .15]) {
    const o = [d.mid[0] + nx * .5 * s + e * ny, d.mid[1] + ny * .5 * s - e * nx, z + h], hit = solid.cast(o, [-nx * s, -ny * s, 0], 1);
    if (hit) { const name = hit.kind ?? pack.parts[hit.part].id; why.set(name, (why.get(name) ?? 0) + 1); }
  }
  solid.leaves = true;
  const own = d.row < far ? pack.parts[pack.leaves[0][d.row - 1].part].id : 'cabin door';
  console.log(`${sides ? 'BLOCKED' : 'no room'} ${d.mid.map(v => v.toFixed(1))},${z.toFixed(1)} ${d.long.toFixed(2)} m [${own}] ${deckOf(...d.mid, z)} <- ${[...why].map(([k, n]) => k + ' x' + n).join(', ')}`);
}
console.log(bad, 'blocked,', odd, 'without standing room, of', doors.list.length);
