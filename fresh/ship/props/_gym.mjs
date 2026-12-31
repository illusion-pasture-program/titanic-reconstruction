// What the machines of the gymnasium have in common: they came from one maker (Rossel, Schwarz
// & Co., Wiesbaden, after Zander), so nuts, eyes, rods, pulleys, belts, nets and straps are the
// same on all of them, and are drawn once, here.
import {place, add, sub, mul, dot, cross, unit, len} from '../core.mjs';

export const TAU = Math.PI * 2;
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const mix = (a, b, t) => a + (b - a) * t;
export const BLACK = 'store/black-paint', BRIGHT = 'store/nickel-plate', STEEL = 'store/steel-turned', NET = 'store/galvanised', HIDE = 'store/leather-brown', DARK = 'store/leather-dark', GREY = 'store/iron-scale' /* tone of the motor in H1730, about .07: the store has no paint so dark */, ASH = 'store/ash';

// How finely each form is drawn. n: sides of a round, wire: distance of the wires of a net.
export const FINE = {near: {n: 1, wire: .028, bolts: 6, near: true}, plain: {n: .6, wire: .045, bolts: 5, plain: true}, far: {n: .3, wire: 0, bolts: 0, far: true}};
export const sides = (F, n) => Math.max(F.far ? 5 : 6, Math.round(n * F.n));

// Frames for something turned: its axis stands along y (z of the drawing towards -y), or along x.
export const onY = (x, y, z) => ({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false});
export const onX = (x, y, z) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});
export const toward = (o, dir) => { const Z = unit(dir), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); return {X, Y: cross(Z, X), Z, o, flip: false}; };

// A turned piece about the y axis: [[radius, y], ...] with y rising.
export const turnY = (g, x, z, prof, n) => g.at(onY(x, 0, z), () => g.turn(prof.map(([r, y]) => [r, -y]).reverse(), n));
export const drum = (g, r, a, b, n = 18, e = .002) => g.turn([[0, a], [r - e, a], [r, a + e], [r, b - e], [r - e, b], [0, b]], n);
export const bar = (g, a, b, r, n = 8) => { const L = len(sub(b, a)); g.tube((L > .25 && r > .004 ? [0, .05, .5, .95, 1] : [0, 1]).map(t => add(a, mul(sub(b, a), t))), r, n, {caps: true}); };

// Six-sided nut with the end of its bolt, standing on a face that looks along `dir`.
export function nut(g, F, at, dir, s = .012, mat = BRIGHT) {
  if (F.far) return; const was = g.material; g.mat(mat); g.at(toward(at, dir), () => g.turn([[s, 0], [s, s * .75], [s * .8, s * .9], [s * .5, s * .92], [s * .5, s * 1.35], [0, s * 1.4]], F.near ? 6 : 5, {crease: 20})); g.material = was;
}
// Flat bar in the x-z plane between two pins, with a round eye at each end; y0 to y1 thick.
export function link(g, F, p, q, {w = .026, eye = .026, eye2 = eye, y0 = -.010, y1 = .010, waist = 1} = {}) {
  const d = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d), e = [d[0] / L, d[1] / L], n = [-e[1], e[0]], N = F.far ? 3 : F.near ? 10 : 6, at = (s, t) => [p[0] + e[0] * s + n[0] * t, p[1] + e[1] * s + n[1] * t], h = w / 2;
  const cap = (r, s, a0) => { const q0 = Math.asin(Math.min(.98, h / r)); return range(a0 + q0, a0 + TAU - q0, N).map(a => at(s + r * Math.cos(a), r * Math.sin(a))); };
  const ring = [...cap(eye2, L, Math.PI), at(L / 2, h * waist), ...cap(eye, 0, 0), at(L / 2, -h * waist)];
  slab(g, ring, y0, y1);
}
// An outline [[x, z], ...] given thickness in y, its edge smooth where it is round.
export function slab(g, ring, y0, y1) {
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = area < 0 ? [...ring].reverse() : ring;
  g.fill(r, ([s, t]) => [s, y1, t], {flip: true, step: 9}); g.fill(r, ([s, t]) => [s, y0, t], {step: 9});
  const sharp = r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], u = unit([p[0] - a[0], p[1] - a[1], 0]), v = unit([b[0] - p[0], b[1] - p[1], 0]); return dot(u, v) < .8 ? i : -1; }).filter(i => i >= 0);
  g.loft([r.map(p => [p[0], y0, p[1]]), r.map(p => [p[0], y1, p[1]])], {closeU: true, flip: true, creaseCol: sharp});
}
// A pin through eyes, along y, with a head and a nut.
export function pin(g, F, [x, z], y0, y1, r = .008, mat = STEEL) {
  const was = g.material; g.mat(mat); turnY(g, x, z, F.far ? [[0, y0], [r, y0], [r, y1], [0, y1]] : [[0, y0 - .007], [r * 1.5, y0 - .006], [r * 1.6, y0], [r, y0], [r, y1], [0, y1]], sides(F, 14)); g.material = was; if (!F.far) nut(g, F, [x, y1, z], [0, 1, 0], r * 1.45);
}
// Belt pulley about y: crowned rim, `arms` curved arms, boss with its set screw.
export function pulley(g, F, x, z, R, y0, y1, {arms = 5, bore = .014, boss = .032, bend = .5} = {}) {
  const n = sides(F, 44), t = .007, m = (y0 + y1) / 2; turnY(g, x, z, [[R - t, y0], [R - .001, y0], [R, m], [R - .001, y1], [R - t, y1], [R - t, y0]], n);
  turnY(g, x, z, [[bore, y0 - .002], [boss, y0 - .002], [boss, y1 + .002], [bore, y1 + .002]], sides(F, 18));
  for (let i = 0; i < arms; i++) { const a = i / arms * TAU; g.tube(range(0, 1, F.far ? 1 : F.near ? 7 : 4).map(k => { const q = a + bend * Math.sin(k * Math.PI) * .8 + bend * .3 * k, r = mix(boss * .9, R - t * .7, k); return [x + r * Math.cos(q), m, z + r * Math.sin(q)]; }), k => mix(.0095, .0065, k), F.far ? 3 : F.near ? 7 : 5); }
}
// The run of an open belt round two pulleys: radii to its middle. Returns the ring in x-z.
export function course(a, ra, b, rb, n = 16) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), f = Math.atan2(b[1] - a[1], b[0] - a[0]), k = Math.acos((ra - rb) / d), arc = (c, r, p, q) => range(p, q, n).map(t => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);
  return [...arc(b, rb, f - k, f + k), ...arc(a, ra, f + k, f + TAU - k)];
}
export function belt(g, ring, y0, y1, t = .004) {
  const N = ring.length, off = s => ring.map((p, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], e = unit([b[0] - a[0], b[1] - a[1], 0]); return [p[0] + e[1] * s, p[1] - e[0] * s]; }), o = off(t / 2), i = off(-t / 2), L = [0]; for (let k = 1; k <= N; k++) { const p = ring[k - 1], q = ring[k % N]; L.push(L[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  // Long straight runs are cut, so that the light on them is measured along the way.
  const at = [], put = (k, s) => { const a = k % N, b = (k + 1) % N; at.push([[mix(o[a][0], o[b][0], s), mix(o[a][1], o[b][1], s)], [mix(i[a][0], i[b][0], s), mix(i[a][1], i[b][1], s)], mix(L[k], L[k + 1], s)]); };
  for (let k = 0; k < N; k++) { const m = Math.max(1, Math.round((L[k + 1] - L[k]) / .2)); for (let j = 0; j < m; j++) put(k, j / m); }
  const rows = [q => [q[0][0], y0, q[0][1]], q => [q[0][0], y1, q[0][1]], q => [q[1][0], y1, q[1][1]], q => [q[1][0], y0, q[1][1]], q => [q[0][0], y0, q[0][1]]].map(f => at.map(f)), w = y1 - y0, v = [0, w, w + t, 2 * w + t, 2 * w + 2 * t];
  g.loft(rows, {closeU: true, flip: true, creaseRow: [1, 2, 3], uv: (r, c) => [v[r], at[c % at.length][2]]});
}
// Net of crossed wires in a flat convex frame of points in space.
export function net(g, F, P, {frame = .0055, open = [], angle = .96} = {}) {
  const e = unit(sub(P[1], P[0])), nrm = unit(cross(e, sub(P[2], P[0]))), h = cross(nrm, e), Q = P.map(p => [dot(sub(p, P[0]), e), dot(sub(p, P[0]), h)]), at = q => add(P[0], add(mul(e, q[0]), mul(h, q[1])));
  g.mat(BLACK); P.forEach((p, i) => { if (!open.includes(i)) bar(g, p, P[(i + 1) % P.length], frame, F.near ? 6 : 4); });
  const D = F.wire || .11; g.mat(NET);
  for (const s of [1, -1]) {
    const d = [Math.cos(angle), s * Math.sin(angle)], m = [-d[1], d[0]], w = Q.map(q => q[0] * m[0] + q[1] * m[1]), step = D * Math.sin(angle);
    for (let c = Math.ceil(Math.min(...w) / step) * step; c < Math.max(...w); c += step) {
      const hit = []; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], u = w[i] - c, v = w[(i + 1) % Q.length] - c; if (u * v < 0) hit.push([mix(a[0], b[0], u / (u - v)), mix(a[1], b[1], u / (u - v))]); });
      if (hit.length === 2 && Math.hypot(hit[0][0] - hit[1][0], hit[0][1] - hit[1][1]) > .008) g.tube([at(hit[0]), at(hit[1])], F.far ? .0022 : .0010, 3);
    }
  }
}
// A strap: a flat band along a path, `side` its width direction.
export function strap(g, pts, side, w = .022, t = .003) {
  const rows = pts.map((p, i) => { const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), n = unit(cross(side, d)), s = mul(side, w / 2), k = mul(n, t / 2); return [add(add(p, s), k), add(sub(p, s), k), sub(sub(p, s), k), sub(add(p, s), k)]; });
  g.loft(rows, {closeU: true, flip: true, creaseCol: [0, 1, 2, 3]}); g.loft([rows[0], rows[0].map(() => pts[0])], {closeU: true}); g.loft([rows.at(-1), rows.at(-1).map(() => pts.at(-1))], {closeU: true, flip: true});
}
export {place, add, sub, mul, dot, cross, unit, len};
