// Where does light get into a hollow? From a point between two linings, rays go
// out all round. Inside a closed hollow each lands on the back of something. One
// that lands on a front has left through a gap: it is listed with the place
// where it landed and the edges it passed closest behind.
//   node fresh/bake/tools/gaps.mjs <pack> x,y,z [x,y,z ...] [--rays 4000] [--reach 5]
import {readFileSync} from 'node:fs';
import {partOf} from '../../app/bits.ts';

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : +a.splice(i, 2)[1]; };
const rays = opt('rays', 4000), reach = opt('reach', 5), [name, ...from] = a, dir = new URL(`../../../public/${name}/`, import.meta.url);
const parts = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')).parts;
const [, nv, ni] = readFileSync(new URL('bake/bake.txt', dir), 'utf8').split('\n')[0].split(' ').map(Number), b = readFileSync(new URL('bake/geometry.bin', dir));
const F = new Float32Array(b.buffer, b.byteOffset, nv * 8), U = new Uint32Array(b.buffer, b.byteOffset, nv * 8), I = new Uint32Array(b.buffer, b.byteOffset + nv * 32, ni);
const P = i => [F[i * 8], F[i * 8 + 1], F[i * 8 + 2]], sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];

for (const o of from.map(t => t.split(',').map(Number))) {
  const near = [];
  for (let t = 0; t < ni; t += 3) {
    const c = [P(I[t]), P(I[t + 1]), P(I[t + 2])];
    if ([0, 1, 2].some(k => Math.min(c[0][k], c[1][k], c[2][k]) > o[k] + reach || Math.max(c[0][k], c[1][k], c[2][k]) < o[k] - reach)) continue;
    const e = sub(c[1], c[0]), f = sub(c[2], c[0]); near.push([c[0], e, f, cross(e, f), partOf(U[I[t] * 8 + 7])]);
  }
  const out = new Map(); let front = 0, none = 0;
  for (let i = 0; i < rays; i++) {
    const z = 1 - 2 * (i + .5) / rays, r = Math.sqrt(1 - z * z), w = i * 2.399963, d = [r * Math.cos(w), r * Math.sin(w), z];
    let best = reach, hit = null;
    for (const t of near) {
      const h = cross(d, t[2]), det = dot(t[1], h); if (Math.abs(det) < 1e-14) continue;
      const s = sub(o, t[0]), u = dot(s, h) / det; if (u < 0 || u > 1) continue;
      const q = cross(s, t[1]), v = dot(d, q) / det; if (v < 0 || u + v > 1) continue;
      const far = dot(t[2], q) / det; if (far > 1e-4 && far < best) { best = far; hit = t; }
    }
    if (!hit) { none++; continue; }
    if (dot(hit[3], d) >= 0) continue; // the back of a sheet
    front++;
    const p = o.map((v, k) => v + d[k] * best), key = `${parts[hit[4]].id}  ${p.map(v => v.toFixed(1)).join(' ')}`;
    const g = out.get(key) ?? {n: 0, far: 0, d}; g.n++; g.far += best; out.set(key, g);
  }
  console.log(`\n${o.join(' ')}: of ${rays} rays ${front} land on a front, ${none} on nothing within ${reach} m`);
  for (const [k, g] of [...out].sort((p, q) => q[1].n - p[1].n).slice(0, 14)) console.log(`  ${String(g.n).padStart(4)}  ${(g.far / g.n).toFixed(2)} m  ${k}  way ${g.d.map(v => v.toFixed(3)).join(' ')}`);
}
