// Does water find the openings that ship/ways-plan.mjs adds to the decks? For each: the share of its columns that
// stand open through the deck, and whether water that falls or rises there comes out on the deck above and on the
// deck below, within 4 m and through no shut door. Needs the slice (prepare.mjs and the slicer), not the night.
//
//   node fresh/flood/ways.mjs [pack]
import {load} from './tight.mjs';
import {added, carves} from './openings.mjs';

const s = load(process.argv[2]), of = new Map(), links = new Map();
const near = (c, q, m) => { const x = s.x(c), y = s.y(c); return x > q[0] - m && x < q[1] + m && y > q[2] - m && y < q[3] + m; };
const mine = new Uint8Array(s.n), gates = carves.filter(c => c.what.startsWith('goods lift gate')), boxes = [...added.map(w => w.box), ...gates.map(c => c.box.slice(0, 4))];
for (let c = 0; c < s.n; c++) if (!s.sea[c] && boxes.some(q => near(c, q, 4))) { mine[c] = 1; const k = s.col[c]; if (!of.has(k)) of.set(k, []); of.get(k).push(c); }
for (let l = 0; l < s.m; l++) { const a = s.a[l], b = s.b[l]; if (!mine[a] || !mine[b] || s.head[l] - s.sill[l] < .03) continue; for (const [p, q] of [[a, b], [b, a]]) { if (!links.has(p)) links.set(p, []); links.get(p).push([q, l]); } }
let bad = 0;
for (const w of added) {
  let all = 0; const through = [];
  for (const list of of.values()) { if (!near(list[0], w.box, 0)) continue; all++; const c = list.find(c => s.lo[c] < w.z - .12 && s.hi[c] > w.z + .3); if (c !== undefined) through.push(c); }
  const seen = new Set(through), row = [...through]; let up = null, down = null;
  while (row.length) { const c = row.pop(); if (!near(c, w.box, 0)) { if (Math.abs(s.lo[c] - w.z) < .12) up ??= c; if (Math.abs(s.lo[c] - w.floor) < .15) down ??= c; } if (up !== null && down !== null) break; for (const [q, l] of links.get(c) ?? []) if (!seen.has(q) && !(s.door[l] >> 1) && near(q, w.box, 4)) { seen.add(q); row.push(q); } }
  const ok = through.length > 0 && up !== null && down !== null; if (!ok) bad++;
  console.log(`${ok ? 'open ' : 'SHUT '} ${w.what} in ${w.deck}, x ${w.box[0].toFixed(2)} to ${w.box[1].toFixed(2)}, y ${w.box[2].toFixed(2)} to ${w.box[3].toFixed(2)}: ${through.length} of ${all} columns; ${up === null ? 'not out on ' : 'out on '}${w.deck}, ${down === null ? 'not down on ' : 'down on '}${w.below}`);
}
for (const c of gates) {
  // The gate is open when a link crosses the plane of the front inside its breadth.
  const [x0, x1, y0, y1, z0, z1] = c.box, k = x1 - x0 < .85 && x1 - x0 > .75 ? 0 : 1, at = k ? (y0 + y1) / 2 : (x0 + x1) / 2; let n = 0, area = 0;
  for (let l = 0; l < s.m; l++) { const a = s.a[l], b = s.b[l]; if (!mine[a] || !mine[b] || !near(a, c.box, .13)) continue; const p = k ? s.y(a) : s.x(a), q = k ? s.y(b) : s.x(b); if ((p - at) * (q - at) >= 0 || s.sill[l] > z1 || s.head[l] < z0 || s.door[l] >> 1) continue; n++; area += (Math.min(z1, s.head[l]) - Math.max(z0, s.sill[l])) * s.dx * s.clear[l]; }
  if (!n) bad++; console.log(`${n ? 'open ' : 'SHUT '} ${c.what}: ${area.toFixed(2)} of ${((k ? x1 - x0 : y1 - y0) * (z1 - z0)).toFixed(2)} m2`);
}
console.log(bad ? `${bad} shut` : 'all open'); process.exitCode = bad ? 1 : 0;
