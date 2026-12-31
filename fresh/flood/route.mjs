// The lowest way water can go from one point to another, and how high it must
// rise for it. Doors count as shut.
//
//   node fresh/flood/route.mjs <pack> x y z  x y z
import {load} from './tight.mjs';

const [pack, ...p] = process.argv.slice(2), [ax, ay, az, bx, by, bz] = p.map(Number), s = load(pack);
const near = (x, y, z) => { let best = -1, d = 1e9; for (let c = 0; c < s.n; c++) { if (s.sea[c]) continue; const e = Math.hypot(s.x(c) - x, s.y(c) - y) + Math.max(0, s.lo[c] - z, z - s.hi[c]) * 3; if (e < d) { d = e; best = c; } } return best; };
const from = near(ax, ay, az), to = near(bx, by, bz), at = c => `x ${s.x(c).toFixed(2)} y ${s.y(c).toFixed(2)} floor ${s.lo[c].toFixed(2)}`;
const next = Array.from({length: s.n}); for (let l = 0; l < s.m; l++) { if (s.door[l] >> 1) continue; for (const [a, b] of [[s.a[l], s.b[l]], [s.b[l], s.a[l]]]) (next[a] ??= []).push(b, l); }
const need = new Float32Array(s.n).fill(1e9), via = new Int32Array(s.n).fill(-1), bins = Array.from({length: 4000}, () => []), bin = v => Math.max(0, Math.min(3999, Math.round((v + 3) * 100)));
need[from] = s.lo[from]; bins[bin(need[from])].push(from);
for (let k = 0; k < 4000; k++) for (let i = 0; i < bins[k].length; i++) { const c = bins[k][i]; if (bin(need[c]) !== k) continue; const e = next[c] ?? []; for (let j = 0; j < e.length; j += 2) { const n = e[j]; if (s.sea[n]) continue; const v = Math.max(need[c], s.sill[e[j + 1]], s.lo[n]); if (v < need[n] - 1e-4) { need[n] = v; via[n] = c; bins[bin(v)].push(n); } } }
console.log(`from ${at(from)}\nto   ${at(to)}: must rise to ${need[to].toFixed(2)}`);
let last = null; for (let c = to; c >= 0; c = via[c]) { const line = `  ${at(c)} level ${need[c].toFixed(2)}`; if (process.env.ALL || !last || Math.hypot(s.x(c) - last[0], s.y(c) - last[1]) > 1 || need[c] !== last[2] && via[c] >= 0 && need[via[c]] < need[c] - .05) { console.log(line); last = [s.x(c), s.y(c), need[c]]; } }
