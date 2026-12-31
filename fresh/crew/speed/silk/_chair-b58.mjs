// What the two chairs of B-58 share: the ways of a chairmaker with a stick of
// mahogany, a bent back, a splat of five ribs with its eight-sided boss, and a
// stuffed seat. The sizes are given by each chair. No object by itself.
//
// Used by chair-arm-b58; written so that chair-side-b58 can use it too:
//   stick(g, stations, o)    a leg, stile, rail or arm, its arrises white lines
//   splat(g, o)              ribs and boss between two rails
//   seat(g, o)               the stuffed seat with its cloth and gimp
//   under(g, o)              webbing, hessian, corner blocks
import {add, sub, mul, dot, cross, unit, len} from '../../../ship/core.mjs';

// Stained mahogany: in H1728 legs and rails are darker beside the white walls than
// plain mahogany comes out, seen as that plate saw, blind to red. Satinwood serves
// for the boxwood of the lines, the nearest in the store.
export const WOOD = 'store/mahogany-dark', LINE = 'store/satinwood';
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const smooth = t => t * t * (3 - 2 * t);
// Values between known ones: table [[key, value or vector], ...], key rising.
export const along = (table, k) => {
  let i = 1; while (i < table.length - 1 && table[i][0] < k) i++;
  const [a, b] = [table[i - 1], table[i]], t = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0])));
  return Array.isArray(a[1]) ? mix(a[1], b[1], t) : lerp(a[1], b[1], t);
};
// A smooth line through points (Catmull-Rom with the spacing of the points), n steps to a span.
export function through(points, n = 6) {
  const P = points, out = [], d = (a, b) => Math.max(1e-6, Math.hypot(...a.map((v, i) => v - b[i])) ** .5), beyond = (a, b) => a.map((v, i) => 2 * v - b[i]);
  for (let i = 0; i < P.length - 1; i++) {
    const p1 = P[i], p2 = P[i + 1], p0 = P[i - 1] ?? beyond(p1, p2), p3 = P[i + 2] ?? beyond(p2, p1);
    const a = d(p0, p1), b = d(p1, p2), c = d(p2, p3), k = Array.isArray(n) ? n[i] : n;
    const m1 = p1.map((_, j) => b * ((p1[j] - p0[j]) / a - (p2[j] - p0[j]) / (a + b)) + p2[j] - p1[j]), m2 = p1.map((_, j) => b * ((p3[j] - p2[j]) / c - (p3[j] - p1[j]) / (b + c)) + p2[j] - p1[j]);
    for (let s = 0; s < k; s++) { const t = s / k, t2 = t * t, t3 = t2 * t; out.push(p1.map((_, j) => (2 * t3 - 3 * t2 + 1) * p1[j] + (t3 - 2 * t2 + t) * m1[j] + (-2 * t3 + 3 * t2) * p2[j] + (t3 - t2) * m2[j])); }
  }
  out.push(P.at(-1)); return out;
}
// Four corners with their own directions of light, whichever way they were given.
function patch(g, p, n, uv) {
  const v = p.map((q, i) => g.vertex(q, n[i], uv[i])), way = (i, j, k) => dot(cross(sub(p[j], p[i]), sub(p[k], p[i])), add(n[i], add(n[j], n[k])));
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { const w = way(i, j, k); if (Math.abs(w) < 1e-13) continue; w > 0 ? g.tri(v[i], v[j], v[k]) : g.tri(v[i], v[k], v[j]); }
}

// A stick of wood through stations {p, a, b, w, d}: p the middle of its front
// face, a the direction across that face, b the direction out of it, w wide,
// d deep behind it. Its four long arrises are taken off by `c`; `line` names
// those that carry a white line: 'fr fl br bl' (front or back, right or left,
// right being +a). `ends`: which ends are closed, 's e'.
export function stick(g, S, {c = .0012, line = '', wood = WOOD, white = LINE, ends = '', skip = '', wide = .0014} = {}) {
  const N = S.length, run = [0]; for (let i = 1; i < N; i++) run.push(run[i - 1] + len(sub(S[i].p, S[i - 1].p)));
  const t = S.map((_, i) => unit(sub(S[Math.min(N - 1, i + 1)].p, S[Math.max(0, i - 1)].p)));
  const F = S.map((s, i) => { const b = unit(sub(s.b, mul(t[i], dot(s.b, t[i])))), a = unit(sub(s.a, add(mul(t[i], dot(s.a, t[i])), mul(b, dot(s.a, b))))); return {a, b}; });
  const has = k => line.includes(k), cut = k => has(k) ? wide : c;
  // Eight points round the stick: [side across, depth], two to each corner.
  const at = i => {
    const {p, w, d} = S[i], {a, b} = F[i], P = (x, y) => add(p, add(mul(a, x), mul(b, y))), h = w / 2, m = Math.min(h * .8, d * .4), k = q => Math.min(m, cut(q));
    return [[P(-h + k('fl'), 0), P(h - k('fr'), 0)], [P(h, -k('fr')), P(h, -d + k('br'))], [P(h - k('br'), -d), P(-h + k('bl'), -d)], [P(-h, -d + k('bl')), P(-h, -k('fl'))]];
  };
  const R = S.map((_, i) => at(i)), names = ['f', 'r', 'b', 'l'], corner = ['fr', 'br', 'bl', 'fl'];
  // Light on a face follows its own bends.
  const norm = (k, i, e) => { const q = j => R[j][k][e], u = sub(q(Math.min(N - 1, i + 1)), q(Math.max(0, i - 1))), v = sub(R[i][k][1], R[i][k][0]), n = unit(cross(u, v)), o = [F[i].b, F[i].a, mul(F[i].b, -1), mul(F[i].a, -1)][k]; return dot(n, o) < 0 ? mul(n, -1) : n; };
  let off = 0;
  for (let k = 0; k < 4; k++) {
    if (!skip.includes(names[k])) { g.mat(wood); for (let i = 0; i < N - 1; i++) { const [A, B] = [R[i][k], R[i + 1][k]], w = [len(sub(A[1], A[0])), len(sub(B[1], B[0]))]; patch(g, [A[0], A[1], B[1], B[0]], [norm(k, i, 0), norm(k, i, 1), norm(k, i + 1, 1), norm(k, i + 1, 0)], [[off, run[i]], [off + w[0], run[i]], [off + w[1], run[i + 1]], [off, run[i + 1]]]); } }
    off += .06;
    const j = (k + 1) % 4; if (skip.includes(names[k]) && skip.includes(names[j])) continue;
    g.mat(has(corner[k]) ? white : wood);
    for (let i = 0; i < N - 1; i++) { const [a, b, x, y] = [R[i][k][1], R[i][j][0], R[i + 1][j][0], R[i + 1][k][1]]; patch(g, [a, b, x, y], [norm(k, i, 1), norm(j, i, 0), norm(j, i + 1, 0), norm(k, i + 1, 1)], [[off, run[i]], [off + len(sub(b, a)), run[i]], [off + len(sub(x, y)), run[i + 1]], [off, run[i + 1]]]); }
  }
  g.mat(wood);
  for (const [e, i, s] of [['s', 0, -1], ['e', N - 1, 1]]) if (ends.includes(e)) {
    const ring = R[i].flat(), n = mul(t[i], s), v = ring.map(p => g.vertex(p, n, [dot(sub(p, S[i].p), F[i].a), dot(sub(p, S[i].p), F[i].b)])), up = dot(cross(sub(ring[2], ring[0]), sub(ring[4], ring[0])), n) > 0;
    for (let q = 1; q < 7; q++) up ? g.tri(v[0], v[q], v[q + 1]) : g.tri(v[0], v[q + 1], v[q]);
  }
  return R;
}
// An upright stick of square section between two heights: x, y the front outer corner.
export const Z = [0, 0, 1];

// Ribs with an eight-sided boss. `foot` and `head` give for a place `u` across
// the splat (metres from its middle) the point where a rib begins and ends, on
// the front of the ribs; `out` is where the front looks.
export function splat(g, {foot, head, out, pitch, rib, deep, ribs = 5, at = .49, boss, thick, proud = .003}) {
  for (let i = 0; i < ribs; i++) {
    const u = (i - (ribs - 1) / 2) * pitch, a = foot(u), b = head(u), n = out(u), across = unit(cross(Z, n));
    stick(g, [{p: a, a: across, b: n, w: rib, d: deep}, {p: b, a: across, b: n, w: rib, d: deep}], {c: .0016});
  }
  const lo = foot(0), hi = head(0), up = unit(sub(hi, lo)), n0 = out(0), a = unit(cross(up, n0)), n = unit(cross(a, up)), o = add(mix(lo, hi, at), mul(n, proud));
  const ring = (r, z) => Array.from({length: 8}, (_, k) => { const q = (k + .5) * Math.PI / 4, R = r / Math.cos(Math.PI / 8); return add(o, add(add(mul(a, R * Math.cos(q)), mul(up, R * Math.sin(q))), mul(n, z))); });
  // Front and back alike: a flat field, a bevel, a straight edge.
  const r = boss / 2, C = .0028, rows = [ring(r - C, 0), ring(r, -C), ring(r, -thick + C), ring(r - C, -thick)];
  g.mat(WOOD);
  for (const [k, s] of [[0, 1], [3, -1]]) { const v = rows[k].map(p => { const d = sub(p, o); return g.vertex(p, mul(n, s), [dot(d, a), dot(d, up)]); }); for (let q = 1; q < 7; q++) s > 0 ? g.tri(v[0], v[q], v[q + 1]) : g.tri(v[0], v[q + 1], v[q]); }
  for (let k = 0; k < 8; k++) {
    const j = (k + 1) % 8, q = (k + 1) * Math.PI / 4, e = add(mul(a, Math.cos(q)), mul(up, Math.sin(q)));
    for (const [i, m] of [[0, unit(add(e, n))], [1, e], [2, unit(sub(e, n))]]) patch(g, [rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k]], [m, m, m, m], [[0, 0], [.03, 0], [.03, .01 * (i + 1)], [0, .01 * (i + 1)]].map(([x, y]) => [y, x]));
  }
}

// Lays a drawn piece that repeats over a surface. Each triangle has corners
// {p, n, t}: place, light, and place on the cloth in mm. It is cut along the
// edges of the piece, so that every bit lies on one copy of the drawing.
export function repeat(g, sheet, tris) {
  g.mat(sheet.mat); const W = sheet.w, H = sheet.h, seen = new Map();
  const v = (q, i, j) => { const u = Math.min(W, Math.max(0, q.t[0] - i * W)), w = Math.min(H, Math.max(0, q.t[1] - j * H)), key = [...q.p.map(x => x.toFixed(5)), u.toFixed(2), w.toFixed(2), ...q.n.map(x => x.toFixed(2))].join(); if (!seen.has(key)) seen.set(key, g.vertex(q.p, q.n, sheet.uv(u, w))); return seen.get(key); };
  const part = (poly, k, e) => {              // what lies below and above the line t[k] = e
    const lo = [], hi = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], s = a.t[k] - e, r = b.t[k] - e; if (s <= 1e-7) lo.push(a); if (s >= -1e-7) hi.push(a);
      if (s < -1e-7 && r > 1e-7 || s > 1e-7 && r < -1e-7) { const f = s / (s - r), m = {p: mix(a.p, b.p, f), n: unit(mix(a.n, b.n, f)), t: mix(a.t, b.t, f)}; m.t[k] = e; lo.push(m); hi.push(m); }
    });
    return [lo, hi];
  };
  const slabs = (poly, k, size) => { const out = [], ts = poly.map(q => q.t[k]), i0 = Math.floor(Math.min(...ts) / size + 1e-6), i1 = Math.floor(Math.max(...ts) / size - 1e-6); let rest = poly; for (let i = i0; i < i1; i++) { const [a, b] = part(rest, k, (i + 1) * size); if (a.length > 2) out.push([a, i]); rest = b; } if (rest.length > 2) out.push([rest, Math.max(i0, i1)]); return out; };
  for (const t of tris) for (const [a, i] of slabs(t, 0, W)) for (const [b, j] of slabs(a, 1, H)) for (let k = 1; k < b.length - 1; k++) {
    const [p, q, r] = [b[0], b[k], b[k + 1]]; const n = cross(sub(q.p, p.p), sub(r.p, p.p)); if (len(n) < 1e-11) continue;
    dot(n, add(p.n, add(q.n, r.n))) > 0 ? g.tri(v(p, i, j), v(q, i, j), v(r, i, j)) : g.tri(v(p, i, j), v(r, i, j), v(q, i, j));
  }
}

// The stuffed seat. `ring`: its outline on the frame, closed, [x, y] with the
// outside on the right hand when walked (clockwise from above gives y to -y at
// the front). `side`: [[outward, height], ...] from the show wood up over the
// stitched roll; `crown`: height of the middle over the end of `side`. `phase`
// where a diamond has its middle, [x, y]. Cloth lies flat on top and is drawn
// down over the edge, so its pattern runs on without a break.
export function seat(g, cloth, {ring, side, crown, phase, mid = [0, 0], steps = [.86, .70, .52, .34, .17], sag = () => 0, rise = () => 0}) {
  const N = ring.length, out = ring.map((_, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], d = unit([b[0] - a[0], b[1] - a[1], 0]); return [-d[1], d[0]]; });
  const turn = ring.reduce((s, p, i) => { const q = ring[(i + 1) % N]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0 ? -1 : 1; for (const o of out) { o[0] *= turn; o[1] *= turn; }
  const rows = side.map(([e, z]) => ring.map((p, i) => [p[0] + out[i][0] * e, p[1] + out[i][1] * e, z])), top = rows.at(-1), z1 = side.at(-1)[1];
  // How far down from the brow of the roll each row lies, measured on the cloth.
  const far = side.map((_, k) => { let s = 0; for (let j = k; j < side.length - 1; j++) s += Math.hypot(side[j + 1][0] - side[j][0], side[j + 1][1] - side[j][1]); return s; });
  const T = (x, y) => [(phase[1] - y) * -1000 , (phase[0] - x) * 1000];
  const flat = rows.map((r, k) => ring.map((p, i) => T(top[i][0] + out[i][0] * far[k], top[i][1] + out[i][1] * far[k])));
  for (const f of steps) { rows.push(top.map(p => { const x = lerp(mid[0], p[0], f), y = lerp(mid[1], p[1], f); return [x, y, z1 + crown * (1 - f ** 2.4) - sag(x, y)]; })); flat.push(rows.at(-1).map(p => T(p[0], p[1]))); }
  // The stuffing stands higher at one end than at the other: nothing at the wood, all of it from the roll on.
  const z0 = side[0][1]; for (const r of rows) for (const p of r) p[2] += rise(p[0], p[1]) * Math.min(1, (p[2] - z0) / (z1 - z0));
  const M = rows.length, normal = (k, i) => { const u = sub(rows[k][(i + 1) % N], rows[k][(i + N - 1) % N]), v = sub(rows[Math.min(M - 1, k + 1)][i], rows[Math.max(0, k - 1)][i]), n = unit(cross(u, v)), o = [out[i][0], out[i][1], .6]; return dot(n, o) < 0 ? mul(n, -1) : n; };
  const V = rows.map((r, k) => r.map((p, i) => ({p, n: normal(k, i), t: flat[k][i]}))), c = {p: [...mid, z1 + crown - sag(...mid) + rise(...mid)], n: [0, 0, 1], t: T(...mid)}, tris = [];
  for (let k = 0; k < M - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, [a, b, d, e] = [V[k][i], V[k][j], V[k + 1][j], V[k + 1][i]]; tris.push([a, b, d], [a, d, e]); }
  for (let i = 0; i < N; i++) tris.push([V[M - 1][i], V[M - 1][(i + 1) % N], c]);
  // Corners of the drawing at a crossing: the middle of a diamond is half a repeat above one.
  repeat(g, cloth, tris); return {rows, out};
}

// Gimp along a line on the cloth, `n` where it looks, `up` across it.
export function gimp(g, sheet, line, {high = .010, rise = .0016} = {}) {
  let s = 0; const tris = [], rows = line.map((q, i) => { if (i) s += len(sub(q.p, line[i - 1].p)) * 1000; const t = unit(sub(line[Math.min(line.length - 1, i + 1)].p, line[Math.max(0, i - 1)].p)), up = unit(sub(q.up, mul(t, dot(q.up, t)))), n = unit(sub(q.n, add(mul(t, dot(q.n, t)), mul(up, dot(q.n, up))))); return [[-.5, .0002, -.7], [-.32, rise, -.25], [.32, rise, .25], [.5, .0002, .7]].map(([a, b, l]) => ({p: add(q.p, add(mul(up, a * high), mul(n, b))), n: unit(add(n, mul(up, l))), t: [s, (a + .5) * sheet.h]})); });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 3; k++) { const [a, b, c, d] = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]]; tris.push([a, b, c], [a, c, d]); }
  repeat(g, sheet, tris);
}

// Under the seat: hessian over a lattice of webbing, tacked to the rails, and a
// screwed block in each corner.
export function under(g, {ring, z, x: [x0, x1], y: [y0, y1], nx = 3, ny = 3, wide = .051, blocks = []}) {
  g.mat('store/sacking'); const c = [0, 0]; for (const p of ring) { c[0] += p[0] / ring.length; c[1] += p[1] / ring.length; }
  const n = [0, 0, -1], v = ring.map(p => g.vertex([p[0], p[1], z + .003], n, p)), m = g.vertex([...c, z], n, c), ccw = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0;
  v.forEach((a, i) => { const b = v[(i + 1) % v.length]; ccw ? g.tri(m, b, a) : g.tri(m, a, b); });
  g.mat('store/canvas');
  // Over and under by turns; `lo` hangs lower.
  const band = (axis, k, count, a0, a1, b0, b1, other) => {
    const mid = lerp(b0, b1, (k + 1) / (count + 1)) , cuts = [a0, ...Array.from({length: other}, (_, i) => lerp(a0, a1, (i + 1) / (other + 1))), a1], P = cuts.map((a, i) => [a, z - .002 - ((i + k + axis) % 2 && i && i < cuts.length - 1 ? .0024 : 0) - .003 * Math.sin(Math.PI * i / (cuts.length - 1))]);
    for (let i = 0; i < P.length - 1; i++) { const [a, za] = P[i], [b, zb] = P[i + 1], q = (s, h, e) => axis ? [mid + e * wide / 2, s, h] : [s, mid + e * wide / 2, h]; patch(g, [q(a, za, -1), q(b, zb, -1), q(b, zb, 1), q(a, za, 1)], [n, n, n, n], [[0, a], [0, b], [wide, b], [wide, a]]); }
  };
  for (let k = 0; k < ny; k++) band(0, k, ny, x0, x1, y0, y1, nx);
  for (let k = 0; k < nx; k++) band(1, k, nx, y0, y1, x0, x1, ny);
  for (const {p: [x, y], sx, sy, size = .045, lo, hi} of blocks) {
    // A three-cornered block glued and screwed into the corner.
    const A = [x, y], B = [x + sx * size, y], C = [x, y + sy * size], f = unit([sx, sy, 0]), pts = [A, B, C]; g.mat(WOOD);
    patch(g, [[...B, lo], [...C, lo], [...C, hi], [...B, hi]], [f, f, f, f], [[0, 0], [0, size * 1.41], [hi - lo, size * 1.41], [hi - lo, 0]]);
    const w = pts.map(p => g.vertex([...p, lo], n, p)); sx * sy > 0 ? g.tri(w[0], w[2], w[1]) : g.tri(w[0], w[1], w[2]);
    g.mat('store/steel-worn'); const o = [x + sx * size * .30, y + sy * size * .30, lo - .0006], e = Array.from({length: 7}, (_, i) => g.vertex([o[0] + .0042 * Math.cos(i * 2 * Math.PI / 7), o[1] + .0042 * Math.sin(i * 2 * Math.PI / 7), o[2]], n, [.0042 * Math.cos(i * 2 * Math.PI / 7), .0042 * Math.sin(i * 2 * Math.PI / 7)])); for (let i = 1; i < 6; i++) g.tri(e[0], e[i + 1], e[i]);
  }
}
export {patch};

// Which way the outside of a closed outline [x, y] lies at each of its points.
export function outward(ring) {
  const N = ring.length, turn = ring.reduce((s, p, i) => { const q = ring[(i + 1) % N]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0 ? 1 : -1;
  return ring.map((_, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], d = unit([b[0] - a[0], b[1] - a[1], 0]); return [d[1] * turn, -d[0] * turn]; });
}
// The frame of the seat, of one bent outline: `sec` is its section, [[outward, height], ...], gone round once.
export function frame(g, {ring, sec}) {
  const N = ring.length, o = outward(ring), run = [0]; for (let i = 0; i < N; i++) run.push(run[i] + Math.hypot(ring[(i + 1) % N][0] - ring[i][0], ring[(i + 1) % N][1] - ring[i][1]));
  const P = ([e, z], i) => [ring[i % N][0] + o[i % N][0] * e, ring[i % N][1] + o[i % N][1] * e, z], area = sec.reduce((s, p, k) => { const q = sec[(k + 1) % sec.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) > 0 ? 1 : -1;
  g.mat(WOOD); let v = 0;
  sec.forEach((a, k) => {
    const b = sec[(k + 1) % sec.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(b[1] - a[1]) / l * area, -(b[0] - a[0]) / l * area], n = i => [o[i % N][0] * m[0], o[i % N][1] * m[0], m[1]];
    for (let i = 0; i < N; i++) patch(g, [P(a, i), P(a, i + 1), P(b, i + 1), P(b, i)], [n(i), n(i + 1), n(i + 1), n(i)], [[v, run[i]], [v, run[i + 1]], [v + l, run[i + 1]], [v + l, run[i]]]);
    v += l;
  });
}
// A rolled end across an arm: a short roller along `a` with its edges eased.
export function roller(g, o, a, r, w, segs = 14, c = .0022) {
  const up = Math.abs(a[2]) > .9 ? [1, 0, 0] : Z, u = unit(cross(up, a)), v = unit(cross(a, u)), S = [[-w / 2, r - c, -.7], [-w / 2 + c, r, -.15], [w / 2 - c, r, .15], [w / 2, r - c, .7]], q = i => i / segs * 2 * Math.PI, e = i => add(mul(u, Math.cos(q(i))), mul(v, Math.sin(q(i))));
  g.mat(WOOD);
  for (let i = 0; i < segs; i++) for (let k = 0; k < 3; k++) { const p = (s, j) => add(o, add(mul(a, s[0]), mul(e(j), s[1]))), n = (s, j) => unit(add(e(j), mul(a, s[2]))); patch(g, [p(S[k], i), p(S[k], i + 1), p(S[k + 1], i + 1), p(S[k + 1], i)], [n(S[k], i), n(S[k], i + 1), n(S[k + 1], i + 1), n(S[k + 1], i)], [[S[k][0], q(i) * r], [S[k][0], q(i + 1) * r], [S[k + 1][0], q(i + 1) * r], [S[k + 1][0], q(i) * r]]); }
  for (const s of [-1, 1]) { const m = mul(a, s), c0 = add(o, mul(a, s * w / 2)); for (let i = 0; i < segs; i++) { const p = [c0, add(c0, mul(e(i), r - c)), add(c0, mul(e(i + 1), r - c))]; patch(g, [...p, p[2]], [m, m, m, m], p.concat([p[2]]).map(x => { const d = sub(x, c0); return [dot(d, u), dot(d, v)]; })); } }
}
