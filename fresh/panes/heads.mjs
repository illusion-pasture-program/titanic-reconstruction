// The head of water over the grand staircase's walls in a finished night, from flood.bin: a check of
// the figures on the board (#3732). Only spaces with air over the water have a level there. A space
// that is full says no more than that its water stands at least at the ceiling.
//
//   node fresh/panes/heads.mjs <pack>
import {baked} from '../flood/baked.mjs';

const w = baked(process.argv[2] ?? 'fresh-v3');
// [name, x0, x1, y0, y1, floor from, floor to]
const PLACES = [
  ['A promenade port', 157, 170, 8.8, 13.4, 25, 25.9], ['A promenade starboard', 157, 170, -13.4, -8.8, 25, 25.9],
  ['A hall port', 157, 165, 3.6, 7.9, 25, 25.9], ['A hall starboard', 157, 165, -7.9, -3.6, 25, 25.9],
  ['boat deck port', 157, 165, 8.8, 13, 27.8, 28.8], ['boat deck starboard', 157, 165, -13, -8.8, 27.8, 28.8],
  ['boat hall port', 157, 165, 3.6, 7.9, 27.8, 28.8], ['boat hall starboard', 157, 165, -7.9, -3.6, 27.8, 28.8],
  ['B side port', 157, 165, 8.9, 13.2, 22.3, 23.3], ['B side starboard', 157, 165, -13.2, -8.9, 22.3, 23.3], ['B hall port', 157, 165, 3.6, 8.1, 22.3, 23.3], ['B hall starboard', 157, 165, -8.1, -3.6, 22.3, 23.3],
];
const cells = PLACES.map(([, a, b, c, d, e, f]) => { const l = []; for (let q = 0; q < w.n; q++) { const x = w.x(q), y = w.y(q), z = w.lo(q); if (x > a && x < b && y > c && y < d && z > e && z < f && w.hi(q) - z > 1.5) l.push(q); } return l; });
const mid = l => l.sort((a, b) => a - b)[l.length >> 1];
for (const T of [8700, 9000, 9120, 9240, 9300, 9360, 9400, 9446, 9464, 9480, 9500]) {
  if (T > w.end) break; const s = w.at(T, cells.flat()), p = w.lean(T); console.log(`${T} s  sea ${p.level.toFixed(2)} amidships, trim ${p.trim.toFixed(3)}, list ${p.list.toFixed(3)}`);
  PLACES.forEach(([name], k) => {
    let full = 0, dry = 0; const h = [], z = []; for (const c of cells[k]) { if (s.D[c] < .01) { dry++; continue; } if (s.D[c] > w.hi(c) - w.lo(c) - .01) { full++; continue; } h.push(s.sea(c) - s.X[c]); z.push(s.X[c] - w.lo(c)); }
    if (cells[k].length && dry < cells[k].length) console.log(`   ${name.padEnd(22)} dry ${dry} full ${full} part ${h.length}` + (h.length ? `: sea minus water ${mid(h).toFixed(2)} m, water over the floor ${mid(z).toFixed(2)} m` : ''));
  });
}
