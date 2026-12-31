// Where a photographer stood, from points of a thing found in his picture. Used
// by the bench (bench.mjs); anybody may use it for a room as well.
//
//   fit([[x, y, z, px, py], ...], width, height, shift) -> {eye, forward, up, focal, size, off}
//
// What comes back is a view for the page (without `crop`), and `off`: how many
// pixels the points miss by, on average. With `shift` the middle of the lens
// need not be the middle of the picture: a rising front, or a print cut down.
import {add, sub, mul, dot, cross, unit} from './ship/core.mjs';

const dot2 = (a, b = a) => a.reduce((s, v, i) => s + v * b[i], 0);
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let j = i; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    [M[i], M[p]] = [M[p], M[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const k = M[j][i] / (M[i][i] || 1e-12); for (let c = i; c <= n; c++) M[j][c] -= k * M[i][c]; }
  }
  return M.map((r, i) => r[n] / (r[i] || 1e-12));
}

export function fit(points, W, H, shift = false) {
  const N = shift ? 9 : 7;
  const frame = q => { const [a, b, r] = [q[3], q[4], q[5]], f = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], x = unit(cross(f, [0, 0, 1])), y = cross(x, f); return {f, x: add(mul(x, Math.cos(r)), mul(y, Math.sin(r))), y: sub(mul(y, Math.cos(r)), mul(x, Math.sin(r)))}; };
  const off = q => { const {f, x, y} = frame(q), k = Math.exp(q[6]) * W; return points.flatMap(([a, b, c, u, v]) => { const d = sub([a, b, c], q), z = dot(d, f); if (z < .05) return [1e4, 1e4]; return [W / 2 + (q[7] ?? 0) * W + k * dot(d, x) / z - u, H / 2 + (q[8] ?? 0) * W - k * dot(d, y) / z - v]; }); };
  // A lens is seldom of an odd length, or far from the middle. This holds the
  // answer where the points alone leave it open, and moves it little otherwise.
  const soft = i => i >= 7 ? 40 : i === 6 ? 2 : 0, usual = i => i === 6 ? Math.log(1.2) : 0;
  const cost = q => dot2(off(q)) + q.reduce((s, v, i) => s + soft(i) * (v - usual(i)) ** 2, 0);
  const mid = points.reduce((s, p) => add(s, p.slice(0, 3)), [0, 0, 0]).map(v => v / points.length), wide = Math.max(...points.map(p => Math.hypot(...sub(p.slice(0, 3), mid))));
  let best = null;
  for (const az of [-150, -110, -70, -40, -15, 15, 40, 70, 110, 150]) for (const el of [-20, 10, 40]) for (const r of [4, 12]) {
    const a = az * Math.PI / 180, b = el * Math.PI / 180, e = add(mid, mul([Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], r * wide)), d = unit(sub(mid, e));
    let q = [...e, Math.atan2(d[1], d[0]), Math.asin(d[2]), 0, Math.log(1.2), 0, 0].slice(0, N), E = cost(q), damp = 1e-2;
    for (let n = 0; n < 200; n++) {
      const o = off(q), J = q.map((v, i) => { const p = [...q]; p[i] += 1e-6; return off(p).map((w, j) => (w - o[j]) / 1e-6); });
      const A = J.map((s, i) => J.map((t, j) => dot2(s, t) + (i === j ? soft(i) : 0))), g = J.map((s, i) => -dot2(s, o) - soft(i) * (q[i] - usual(i)));
      const step = solve(A.map((s, i) => s.map((v, j) => i === j ? v * (1 + damp) + 1e-9 : v)), g), p = q.map((v, i) => v + step[i]), E2 = cost(p);
      if (E2 < E) { const done = E - E2 < 1e-9 * E; q = p; E = E2; damp = Math.max(1e-9, damp / 4); if (done) break; } else if ((damp *= 5) > 1e9) break;
    }
    if (!best || E < best.E) best = {E, q};
  }
  const {q} = best, {f, y} = frame(q);
  return {eye: q.slice(0, 3), forward: f, up: y, focal: Math.exp(q[6]) * W, size: [W + 2 * (q[7] ?? 0) * W, H + 2 * (q[8] ?? 0) * W], off: Math.sqrt(dot2(off(q)) / points.length)};
}
