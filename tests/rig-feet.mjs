// How far the ends of the rigging are from what they are made fast to: every wire of masts.mjs and
// every guy of the funnels, measured on the ship as drawn. Used by tests/fresh-masts.test.js, which
// prints the whole list with FEET=1.
import {funnelOf} from '../fresh/ship/props/_funnel.mjs';

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0), add = (a, b, k) => a.map((v, i) => v + b[i] * k), len = a => Math.hypot(...a);
// Nearest point of a triangle to p, as a distance.
export function gap(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(sub(p, add(a, ab, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(sub(p, add(a, ac, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) return len(sub(p, add(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)))); const k = 1 / (va + vb + vc); return len(sub(p, add(add(a, ab, vb * k), ac, vc * k)));
}
// `solid(lo, hi)`: [{id, t}] of all that is not rigging and meets that box (`near` of solids.mjs). ->[{id, on, p, over, what, off}]: `over` how far the
// end is above the first surface under it (negative: under the first one over it), `off` its distance to anything.
export function feet(WIRES, solid) {
  const ends = [...WIRES.map(w => ({id: w.id, on: w.on, end: w.end, p: w.b})), ...[1, 2, 3, 4].flatMap(n => funnelOf(n).guys.map(g => ({id: g.id, on: 'guy', end: 'guy', p: g.foot})))];
  return ends.map(e => {
    const [x, y, z] = e.p; let below = {h: -99, id: null}, above = {h: 99, id: null}, off = 9, near = null;
    for (const s of solid([x - .5, y - .5, z - 3], [x + .5, y + .5, z + .5])) {
      const g = gap(e.p, s.t); if (g < off) { off = g; near = s.id; }
      const [a, b, c] = s.t, d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const h = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (h <= z && h > below.h) below = {h, id: s.id}; if (h > z && h < above.h) above = {h, id: s.id};
    }
    return {...e, over: z - below.h, what: below.id, roof: above.h - z, off, near};
  });
}
