// How much water each compartment and deck could hold, in cubic metres; with two
// packs, what changed between them.
//
//   node fresh/flood/room.mjs <pack> [<earlier pack>]
import {load, BAYS} from './tight.mjs';

const floors = [-2, 2.4, 5.5, 8.3, 10.6, 13.3, 15.9, 18.6, 21.4, 24.1, 40], names = ['tanks', 'tanktop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A+'];
const sums = pack => { const s = load(pack), t = BAYS.map(() => floors.map(() => 0)); for (let c = 0; c < s.n; c++) { if (s.sea[c]) continue; const x = s.x(c), b = BAYS.findIndex(([, a, z]) => x >= a && x < z); if (b < 0) continue; for (let f = 0; f < names.length; f++) t[b][f] += Math.max(0, Math.min(s.hi[c], floors[f + 1]) - Math.max(s.lo[c], floors[f])) * s.dx * s.dx; } return t; };
const now = sums(process.argv[2]), was = process.argv[3] ? sums(process.argv[3]) : null, row = (n, v) => console.log(n.padEnd(12) + v.map(q => String(q).padStart(8)).join(''));
row('', names); BAYS.forEach(([n], b) => { row(n, now[b].slice(0, names.length).map(v => v.toFixed(0))); if (was) row('  changed', now[b].slice(0, names.length).map((v, f) => (v - was[b][f] > 0 ? '+' : '') + (v - was[b][f]).toFixed(0))); });
