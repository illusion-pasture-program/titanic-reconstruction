// Where the dots of bossing-root.py lie on the side of the ship, beside our root and our lap P.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {half} from '../../ship/plan.mjs';
import {foot} from '../../ship/plating.mjs';
import {upperRoot} from '../../ship/underwater.mjs';
const {camera: c, rows} = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => a.map(v => v / Math.hypot(...a));
const f = unit(c.forward), r = unit(cross(f, c.up)), u = cross(r, f), mid = c.middle ?? [c.size[0] / 2, c.size[1] / 2];
// First place along the ray where it is inside the lines, port side.
function hit(a, b) {
  const d = unit(f.map((v, i) => v + (a - mid[0]) / c.focal * r[i] - (b - mid[1]) / c.focal * u[i])), at = t => c.eye.map((v, i) => v + t * d[i]), out = t => { const p = at(t); return p[1] - half(p[0], p[2]); };
  let t = 20; while (t < 160 && out(t) > 0) t += .25; if (t >= 160) return null; let lo = t - .25, hi = t; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (out(m) > 0) lo = m; else hi = m; } return at(hi);
}
// With a second path: the readings of the lap as laps-make.py takes them, x, height of ours, hers minus ours.
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({about: 'Foot of strake M close over the port bossing, st0113 (Titanic), by crew/tools/bossing-root.py and .mjs: x, z of ours when it was read, hers minus ours.', rows: rows.filter(q => q.lapM).map(q => hit(q.u, q.lapM)).filter(Boolean).map(l => [l[0], foot('M', l[0]), l[2] - foot('M', l[0])].map(v => Math.round(v * 1000) / 1000)).sort((a, b) => a[0] - b[0])}, null, 0));
for (const q of rows) { if (q.lapM) { const l = hit(q.u, q.lapM); if (l) console.log(`u ${q.u}  lap M x ${l[0].toFixed(2)} z ${l[2].toFixed(3)} ours ${foot('M', l[0]).toFixed(3)} (${(l[2] - foot('M', l[0])).toFixed(3)}) dark ${q.dark}`); continue; } const e = hit(q.u, q.edge), l = hit(q.u, q.lap); if (!e || !l) continue; console.log(`u ${q.u}  round's edge x ${e[0].toFixed(2)} z ${e[2].toFixed(3)} ours ${(upperRoot(e[0]) + .06).toFixed(3)} (${(e[2] - upperRoot(e[0]) - .06).toFixed(3)})   dark line over it z ${l[2].toFixed(3)} our lap P ${foot('P', l[0]).toFixed(3)} M ${foot('M', l[0]).toFixed(3)}`); }
