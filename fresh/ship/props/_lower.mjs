// Shared by the furniture of third class and crew: boards with their grain the right way.
import {add, sub, mul, cross, dot} from '../core.mjs';

// A flat board of any outline. U and V span it, W is its thickness; the grain runs along U, or
// along V with `up`. In metres, as the store wants it.
export function board(g, ring, o, U, V, W, {step = 9, up = false} = {}) {
  const left = dot(cross(U, V), W) < 0, area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) ring = [...ring].reverse();
  const L = k => ([u, v]) => add(o, add(mul(U, u), add(mul(V, v), mul(W, k)))), uv = up ? ([u, v]) => [u, v] : ([u, v]) => [v, u];
  g.fill(ring, L(1), {step, flip: left, uv}); g.fill(ring, L(0), {step, flip: !left, uv});
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], A = L(0)(p), along = Math.abs(q[up ? 1 : 0] - p[up ? 1 : 0]) >= Math.abs(q[up ? 0 : 1] - p[up ? 0 : 1]); g.quad(A, sub(L(0)(q), A), W, {step, back: left, uv: along ? (s, t) => [t, s] : (s, t) => [s, t]}); });
}
// A straight rectangular board from corner to corner, by its outline: cheaper than a bevelled box.
export const plank = (g, x0, y0, z0, x1, y1, z1, bevel = .004, skip = '') => g.box([x0, y0, z0], [x1, y1, z1], {bevel, skip});
