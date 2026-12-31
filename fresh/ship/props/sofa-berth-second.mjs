// The sofa of a second-class cabin, which makes a berth: a loose squab as long as
// the wall, a stuffed back with a roll of its own above it, a reeded mahogany
// cap over that, and one loose cushion, all in a figured moquette with pagodas.
// E 89 of Olympic. See crew/props/sofa-berth-second.md.
//
// Metres. MEASURED in E 89 with the camera of the washstand beside it (found from
// the cabinet's known points; heights to about 5 mm, distances from the wall to
// about 7 %):
//   CAP, ROLL, BACK   the section, read at the half partition
//   SEAT              its top .40 high, front edge .87 from the wall
//   CUSHION           its four corners, from the repeat of its own cloth
//   cloth             where each piece was cut from the figure
// INFERRED: length 1.86 (it runs out of the picture; the settees of 1935 are 6 ft
// to 6 ft 6), everything under the squab, colours.
//
// How it makes a berth: the squab is as deep as a mattress and lies loose on a
// stretched canvas; sheets go over it, the back stays. The sale list of 1935
// calls such a piece "combination settee and sleeping bunk, in tapestry, with
// loose squab seat" (E 27 and others). No part of it folds.
//
// Axes: x out of the wall, y to the RIGHT of whoever faces it, z up; origin on
// the floor at the wall, under the middle. The half partition of E 89 stands at
// its left end, y = -.93.
import {addMaterial, add, sub, mul, dot, cross, unit, len, place} from '../core.mjs';
import {through, mix} from './_chair-b58.mjs';

const WOOD = 'store/mahogany', PI = Math.PI, HALF = .93;
const CAP = [[0, 1.272], [.086, 1.272], [.0945, 1.2705], [.0985, 1.2655], [.0975, 1.2610], [.1005, 1.2575], [.1015, 1.2535], [.0985, 1.2490], [.1005, 1.2455], [.1005, 1.2415], [.0970, 1.2375], [.0975, 1.2335], [.0935, 1.2290], [.0860, 1.2255], [0, 1.2250]];
const ROLL = [[.0400, .9960], [.0700, .9978], [.0855, 1.001], [.0975, 1.008], [.1020, 1.022], [.1025, 1.041], [.0980, 1.078], [.0895, 1.115], [.0865, 1.165], [.0855, 1.2265]];
const BACK = [[.1445, .387], [.1615, .397], [.1780, .410], [.1825, .428], [.1822, .455], [.1815, .486], [.1795, .542], [.1735, .651], [.1635, .758], [.1535, .866], [.1475, .931], [.1365, .965], [.1125, .989], [.0800, .9970], [.0400, .9985]];
// Squab: from the foot of its front over the corded edge to the back, [x, z].
const FRONT = .870, UNDER = .290;
const SEAT = [[.8560, UNDER], [.8655, .305], [.8690, .340], [.8685, .375], [.8620, .3945], [.845, .4010], [.800, .4045], [.700, .4055], [.560, .4030], [.400, .3985], [.260, .3945], [.165, .3915]];
// The figure: half of it lies on the sheet, `HALFW` mm across; pagodas stand at
// PAGODA + n x 368 mm along the sofa. `UP`: place on the sheet of the foot of
// each section above, mm, so that the bars under the pagoda come where E 89 has them.
const PAGODA = -.868, UP = {seat: -124.5, back: -50, roll: 159.5};
// Corners of the cushion's seam: left, foot, right, top. It stands on one corner.
const CUSHION = [[.3498, -.5293, .7360], [.4774, -.2015, .4120], [.3049, .1532, .6860], [.1810, -.1746, 1.0130]], SIDE = 485, CU = -39.3, CV = 84;
const FULL = .075;

export default {
  name: 'sofa-berth-second', label: 'Sofa berth of a second-class cabin, in figured moquette',
  evidence: 'Greenwich 20503 (E 89, Olympic); White Star colour plate of a second-class stateroom, about 1911, for the hues; Greenwich 20504 (E 90) for the corded edge; Olympic sale list 1935, lots 3041, 3043, 3045, 3060, 3061, 102',
  status: 'sister', ship: 'Olympic',
  note: 'Section, cloth and cushion are measured in one photograph. Inferred: the length, the mahogany front with two drawers under the squab, the repeat of 686 mm along the cloth, and the colours, which follow a colour print of the time.',
  mount: 'floor', budget: 6000, wear: 1, solid: true, foot: [0, -HALF, FRONT, HALF], material: WOOD,
  options: {form: 'plain', cushion: true},
  forms: {near: {with: {form: 'near'}, at: 1.6}, far: {with: {form: 'far'}, at: 8}},
  look: [.45, -.1, .62],
  moving: {
    'drawer-left': {how: 'slide', axis: [1, 0, 0], from: 0, to: .42, rest: 0},
    'drawer-right': {how: 'slide', axis: [1, 0, 0], from: 0, to: .42, rest: 0},
  },
  photos: [
    {file: 'other/gaps-quarters/img/cE89.jpg', crop: [1100, 1040, 1652, 2000], note: 'E 89, Olympic: Greenwich 20503', light: 'day', shift: true, points: [
      // Points of the washstand (its own page) seen from here, then the sofa's own.
      [1.1975, -2.503, 1.843, 676, 840], [.7915, -2.503, 1.843, 826, 840], [1.1975, -2.503, 1.2635, 677.5, 1059], [.7915, -2.503, 1.2635, 829, 1055], [1.5085, -2.500, 1.204, 560, 1084], [1.5085, -2.500, 1.324, 559.5, 1039],
      [1.4915, -2.190, .735, 567, 1288], [1.5025, -2.470, 0, 569, 1547.5],
      [.0995, -.93, 1.249, 1410, 1097.5], [.1005, -.93, 1.015, 1409.5, 1232], [.1475, -.93, .931, 1385, 1282], [.1825, -.93, .424, 1367.5, 1574], [.4774, -.2015, .400, 1486, 1882], [.3498, -.5293, .733, 1430, 1497]]},
    {file: 'other/gaps-quarters/img/cE90.jpg', note: 'E 90, Olympic: Greenwich 20504, the next cabin', light: 'day'}],
  // The old sofa ran from its corner along +x, its back at y = 0.
  as: {'lower/sofa': {at: [.93, 0, 0], turn: PI / 2}, 'lower/sofa-m': {at: [.93, 0, 0], turn: -PI / 2}},

  draw(g, p) {
    const {form} = p.with, q = {near: form === 'near', far: form === 'far'};
    // A sheet has a shine of its own for each point, but the page knows a pile by
    // its material: so this one has the roughness of the store's velvets.
    const pile = piece => { const s = p.sheet(piece), mat = s.mat + '~pile'; addMaterial(mat, {...s.material, rough: .94}); return {...s, mat}; };
    const cloth = pile('cloth'), cord = pile('cord');
    stuffing(g, cloth, cord, q); squab(g, cloth, cord, q); wood(g, p, q);
    if (p.with.cushion) cushion(g, cloth, cord, q);
  },
};

// --- cloth on a surface ------------------------------------------------------------
// Triangles of corners {p, n, t}; t in mm: across from a pagoda, and up the cloth.
// They are cut along the sheet's edges. Every other half is turned over.
function lay(g, s, tris) {
  g.mat(s.mat); const W = s.w, H = s.h, seen = new Map();
  const v = (c, i, j) => {
    let u = Math.min(W, Math.max(0, c.t[0] - i * W)); if (i & 1) u = W - u; const w = Math.min(H, Math.max(0, c.t[1] - j * H));
    const key = [...c.p.map(x => x.toFixed(5)), u.toFixed(1), w.toFixed(1), ...c.n.map(x => x.toFixed(2))].join(); if (!seen.has(key)) seen.set(key, g.vertex(c.p, c.n, s.uv(u, w))); return seen.get(key);
  };
  const slabs = (poly, k, size) => {
    const out = [], ts = poly.map(c => c.t[k]), i0 = Math.floor(Math.min(...ts) / size + 1e-5), i1 = Math.max(i0, Math.ceil(Math.max(...ts) / size - 1e-5) - 1); let rest = poly;
    for (let i = i0; i < i1; i++) {
      const e = (i + 1) * size, lo = [], hi = [];
      rest.forEach((a, m) => { const b = rest[(m + 1) % rest.length], x = a.t[k] - e, y = b.t[k] - e; if (x <= 1e-6) lo.push(a); if (x >= -1e-6) hi.push(a); if (x < -1e-6 && y > 1e-6 || x > 1e-6 && y < -1e-6) { const f = x / (x - y), c = {p: mix(a.p, b.p, f), n: unit(mix(a.n, b.n, f)), t: mix(a.t, b.t, f)}; c.t[k] = e; lo.push(c); hi.push(c); } });
      if (lo.length > 2) out.push([lo, i]); rest = hi;
    }
    if (rest.length > 2) out.push([rest, i1]); return out;
  };
  for (const t of tris) for (const [a, i] of slabs(t, 0, W)) for (const [b, j] of slabs(a, 1, H)) for (let k = 1; k < b.length - 1; k++) {
    const [x, y, z] = [b[0], b[k], b[k + 1]], n = cross(sub(y.p, x.p), sub(z.p, x.p)); if (len(n) < 1e-10) continue;
    dot(n, add(x.n, add(y.n, z.n))) > 0 ? g.tri(v(x, i, j), v(y, i, j), v(z, i, j)) : g.tri(v(x, i, j), v(z, i, j), v(y, i, j));
  }
}
// Rows of {p, t} as one smooth skin. `out` gives the side that is seen.
function skin(g, s, rows, flip = false) {
  const light = new Map(), key = p => p.map(v => Math.round(v * 2e4)).join(), tris = [];
  const put = (a, b, c) => { const n = mul(cross(sub(b.p, a.p), sub(c.p, a.p)), flip ? -1 : 1); if (len(n) < 1e-10) return; for (const v of [a, b, c]) light.set(key(v.p), add(light.get(key(v.p)) ?? [0, 0, 0], n)); tris.push([a, b, c]); };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < rows[0].length - 1; i++) { const A = rows[k][i], B = rows[k][i + 1], C = rows[k + 1][i + 1], E = rows[k + 1][i]; if ((k + i) % 2) { put(A, B, C); put(A, C, E); } else { put(A, B, E); put(B, C, E); } }
  lay(g, s, tris.map(t => t.map(v => ({...v, n: unit(light.get(key(v.p)))}))));
}
// Places along the sofa: every fold of the figure, some between, and the rounds at the ends.
function places(q) {
  const step = q.far ? .368 : q.near ? .046 : .092, ends = q.far ? [0, .03] : [0, .004, .014, .034], ys = [];
  for (const e of ends) ys.push(-HALF + e, HALF - e);
  for (let y = PAGODA - .184; y < HALF; y += step) if (Math.abs(y) < HALF - .05) ys.push(y);
  return ys.sort((a, b) => a - b);
}
const shrink = (y, most) => { const e = Math.min(1, (HALF - Math.abs(y)) / .034); return most * (1 - Math.sqrt(Math.max(0, 1 - (1 - e) ** 2))); };
const run = sec => sec.reduce((s, p, i) => (s.push(i ? s[i - 1] + 1000 * Math.hypot(p[0] - sec[i - 1][0], p[1] - sec[i - 1][1]) : 0), s), []);
const fine = (sec, q) => q.near ? through(sec, 2) : q.far ? sec.filter((_, i) => i % 3 === 0 || i === sec.length - 1) : sec;
// The two ends of a stuffed body: a flat of the same cloth.
function shut(g, s, rows, mid, up) {
  for (const [i, n] of [[0, [0, -1, 0]], [rows[0].length - 1, [0, 1, 0]]]) {
    const ring = rows.map(r => r[i].p), c = [mid[0], ring[0][1], mid[1]], T = p => ({p, n, t: [n[1] * p[0] * 1000 + 60, p[2] * 1000 + up]});
    lay(g, s, ring.map((a, k) => [T(a), T(ring[(k + 1) % ring.length]), T(c)]));
  }
}
// A twisted cord along a line, its strands drawn on a small sheet of their own.
function corded(g, s, line, r, q) {
  const N = q.near ? 7 : 5, rows = [], far = [0]; let side = null; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + 1000 * len(sub(line[i], line[i - 1])));
  g.mat(s.mat);
  const dir = i => unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)]));
  const at = i => { const t = dir(i); side = unit(side ? sub(side, mul(t, dot(side, t))) : cross(t, Math.abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1])); const o = cross(t, side); return Array.from({length: N + 1}, (_, j) => { const a = j / N * 2 * PI; return add(mul(side, Math.cos(a)), mul(o, Math.sin(a))); }); };
  line.forEach((_, i) => rows.push(at(i)));
  for (let i = 0; i < line.length - 1; i++) {
    const k0 = far[i] % s.w, l = Math.min(s.w - k0, far[i + 1] - far[i]), u0 = l < far[i + 1] - far[i] ? 0 : k0, u1 = u0 + Math.min(s.w, far[i + 1] - far[i]);   // a length never runs over the edge
    const a = [], b = []; for (let j = 0; j <= N; j++) { a.push(g.vertex(add(line[i], mul(rows[i][j], r)), rows[i][j], s.uv(u0, j / N * s.h))); b.push(g.vertex(add(line[i + 1], mul(rows[i + 1][j], r)), rows[i + 1][j], s.uv(u1, j / N * s.h))); }
    for (let j = 0; j < N; j++) { g.tri(a[j], b[j + 1], b[j]); g.tri(a[j], a[j + 1], b[j + 1]); }
  }
}
const steps = (a, b, mm) => { const n = Math.max(1, Math.ceil(len(sub(b, a)) * 1000 / mm)); return Array.from({length: n + 1}, (_, i) => mix(a, b, i / n)); };

// --- back and roll -------------------------------------------------------------------
function stuffing(g, cloth, cord, q) {
  const ys = places(q);
  const body = (sec, up, mid, puff) => {
    const S = fine(sec, q), far = run(S), top = far.at(-1);
    const rows = S.map(([x, z], k) => ys.map(y => {
      // Horsehair is never quite even; and the cloth is drawn in a little at the ends.
      const w = Math.sin(PI * Math.min(1, far[k] / top)), even = q.far ? 0 : w * (.0022 * Math.sin(y * 6.1 + z * 9) + .0013 * Math.sin(y * 17.3 - z * 13 + 1)), e = shrink(y, .030) * Math.min(1, 2.2 * w);
      const d = unit([mid[0] - x, 0, mid[1] - z]); return {p: [x + even + puff * w * Math.cos(y / HALF * PI / 2) * .5 + d[0] * e, y, z + d[2] * e], t: [(y - PAGODA) * 1000, up + far[k]]};
    }));
    skin(g, cloth, rows); return rows; // facing the room: turned round it stood black (#2174)
  };
  const back = body(BACK, UP.back, [.05, .70], .004), roll = body(ROLL, UP.roll, [.03, 1.11], .002);
  // The sides and the ends reach the wall, a finger's breadth of it unseen.
  const wall = (rows, z0, z1) => [...rows, ys.map(y => ({p: [.004, y, z1]})), ys.map(y => ({p: [.004, y, z0]}))];
  shut(g, cloth, wall(back, .387, .9985), [.07, .70], -400); shut(g, cloth, wall(roll, .9960, 1.2265), [.05, 1.11], -760);
  if (q.far) return;
  corded(g, cord, steps([.1590, -HALF + .012, .3965], [.1590, HALF - .012, .3965], q.near ? 48 : 96), .0062, q);
}

// --- the squab -----------------------------------------------------------------------
function squab(g, cloth, cord, q) {
  const ys = places(q), S = fine(SEAT, q), far = run(S);
  const rows = S.map(([x, z], k) => ys.map(y => {
    const top = Math.max(0, Math.min(1, (z - .385) / .01)), in_ = Math.max(0, .85 - x) / .85;
    // Where people sit it has gone down; it is quilted by nothing, so it is only a little uneven.
    const sag = q.far ? 0 : top * (-.0050 * Math.exp(-(((x - .56) / .17) ** 2)) * (Math.exp(-(((y - .42) / .24) ** 2)) + .8 * Math.exp(-(((y + .36) / .26) ** 2))) + .0014 * Math.sin(y * 13 + x * 7) * in_), e = shrink(y, .016);
    return {p: [x - e * (x > .84 ? .6 : 0), y, z + sag - top * e], t: [(y - PAGODA) * 1000, UP.seat + far[k]]};
  }));
  skin(g, cloth, rows);
  shut(g, cloth, [...rows, ys.map(y => ({p: [.165, y, UNDER]}))], [.50, .34], -100);
  if (q.far) return;
  // Cord along the front edge, E 90. At the partition E 89 shows a plain seam.
  corded(g, cord, steps([FRONT - .0070, -HALF + .010, .3975], [FRONT - .0070, HALF - .010, .3975], q.near ? 48 : 96), .0072, q);
}

// --- the loose cushion ---------------------------------------------------------------
// Two squares of cloth sewn face to face and filled: it is fattest in the middle,
// its sides draw in between the corners, and the corners stay thin. In E 89 it has
// sunk on the corner it stands on, with one sharp fold across.
function cushion(g, cloth, cord, q) {
  const N = q.far ? 4 : q.near ? 26 : 12, [A, B, C, D] = CUSHION, ease = i => { const t = i / N * 2 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.3); };
  const nrm = unit(cross(sub(A, B), sub(B, C))), out = nrm[0] > 0 ? nrm : mul(nrm, -1);
  // a runs from B to A (up the figure's breadth), b from B to C (down the cloth).
  const seam = (a, b) => {
    const s = (a * (1 - .050 * (1 - b * b) * Math.abs(a) ** 3) + 1) / 2, t = (b * (1 - .050 * (1 - a * a) * Math.abs(b) ** 3) + 1) / 2;
    const roam = q.far ? 0 : .006 * (Math.sin(a * 4.6 + b * 2) * (1 - a * a) * b * b + Math.sin(b * 4.1 + a + .6) * (1 - b * b) * a * a);
    // Down inside gathers where the cushion rests: the edge to the right of the corner hangs in a belly.
    const belly = .062 * Math.exp(-(((t - .36) / .27) ** 2)) * (1 - s) ** 3;
    return add(B.map((v, k) => v + (A[k] - v) * s + (C[k] - v) * t - (k === 2 ? belly : 0)), mul(out, roam));
  };
  // The fold: from beside the pagoda's bars to the lower edge, mm of the cloth.
  const F0 = [78, 0], F1 = [8, 142], fd = unit([F1[0] - F0[0], F1[1] - F0[1], 0]);
  const fold = (u, v) => { const x = u - F0[0], y = v - F0[1], l = (x * fd[0] + y * fd[1]) / 158, d = x * fd[1] - y * fd[0]; const w = Math.exp(-(((l - .45) / .5) ** 4)); return w * (-.0190 * Math.exp(-((d / 13) ** 2)) + .0110 * Math.exp(-(((d - 30) / 20) ** 2))); };
  const face = way => Array.from({length: N + 1}, (_, j) => Array.from({length: N + 1}, (_, i) => {
    const a = ease(i), b = ease(j), u = CU + (a + 1) / 2 * SIDE, v = -CV + (b + 1) / 2 * SIDE, fat = Math.max(0, (1 - Math.abs(a) ** 2.3) * (1 - Math.abs(b) ** 2.3)) ** .62;
    let h = FULL * fat * (1 - .10 * (a - b)); if (way < 0) h *= .72;                        // pressed flatter where it leans on the back
    if (fat > 0 && !q.far) {
      if (way > 0) h += fold(u, v) * Math.min(1, fat * 1.6);
      // Small gathers along the seams, where a square of cloth goes over a round.
      h += Math.min(1, fat * 2) * .0034 * (Math.exp(-(((1 - Math.abs(b)) / .24) ** 2)) * Math.sin(a * 15 + b * 3) * (1 - a * a) + Math.exp(-(((1 - Math.abs(a)) / .24) ** 2)) * Math.sin(b * 14 - a * 2) * (1 - b * b));
    }
    let P = add(seam(a, b), mul(out, way * h));
    P = [Math.max(P[0], backAt(P[2]) + .001), P[1], Math.max(P[2], P[0] < FRONT ? .4055 : 0)];   // it cannot go into the back or the seat
    return {p: P, t: [u, 406 - v]};
  }));
  const f = face(1), r = face(-1); skin(g, cloth, f, dot(cross(sub(f[0][1].p, f[0][0].p), sub(f[1][0].p, f[0][0].p)), out) < 0); skin(g, cloth, r, dot(cross(sub(r[0][1].p, r[0][0].p), sub(r[1][0].p, r[0][0].p)), out) > 0);
  if (q.far) return;
  const rim = []; for (let i = 0; i < N; i++) rim.push(f[0][i].p); for (let j = 0; j < N; j++) rim.push(f[j][N].p); for (let i = N; i > 0; i--) rim.push(f[N][i].p); for (let j = N; j >= 0; j--) rim.push(f[j][0].p);
  corded(g, cord, rim.map(p => add(p, [.0015, 0, .0015])), .0052, q);
}
const backAt = z => { let k = 1; const S = [...BACK, ...ROLL.slice(1)]; while (k < S.length - 1 && S[k][1] < z) k++; const [a, b] = [S[k - 1], S[k]]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (z - a[1]) / (b[1] - a[1] || 1))); };

// --- the joiner's part ----------------------------------------------------------------
function wood(g, p, q) {
  g.mat(WOOD);
  // Cap: three reeds under a rounded edge, along the top of the roll.
  const cap = q.far ? [0, 4, 9, 13, 14].map(i => CAP[i]) : q.near ? CAP.flatMap((c, i) => i && i < CAP.length - 2 && i > 1 ? [mix(CAP[i - 1], c, .5).map((v, k) => k ? v : v + .0012), c] : [c]) : CAP, w = run(cap).map(v => v / 1000);
  const ends = [-HALF, ...(q.far ? [] : [-.62, -.31, 0, .31, .62]), HALF];
  g.loft(ends.map(y => cap.map(([x, z]) => [x, y, z])), {uv: (i, j) => [w[j], ends[i] + 3], creaseCol: [cap.length - 2]});
  for (const [y, s] of [[-HALF, -1], [HALF, 1]]) { const v = cap.map(([x, z]) => g.vertex([x, y, z], [0, s, 0], [z, x])); for (let i = 1; i < v.length - 1; i++) s < 0 ? g.tri(v[0], v[i + 1], v[i]) : g.tri(v[0], v[i], v[i + 1]); }

  // Under the squab: two ends, a rail, a stile between two drawers, a plinth set back.
  const F = .848, T = .022, R0 = .078, bevel = q.far ? 0 : .0012, y1 = HALF - .004, box = (a, b, o = {}) => g.box(a, b, {bevel, step: 9, ...o});
  for (const s of [-1, 1]) box([.012, s * y1, 0], [F - .001, s * (y1 - T), UNDER - .001], {grain: 2});
  box([F - T, -y1 + T, .252], [F, y1 - T, UNDER - .001]); box([F - T, -y1 + T, R0 - .018], [F, y1 - T, R0 + .010]); box([F - T, -.024, R0 + .010], [F, .024, .252], {grain: 2});
  box([F - .062, -y1 + T, 0], [F - .044, y1 - T, R0 - .010], {skip: q.far ? '-x-y+y-z' : ''});
  // A fillet on the wall carries the stuffed back and keeps the squab in its place.
  box([.006, -y1, UNDER - .001], [.1635, y1, .3865]);
  if (!q.far) { g.mat('store/canvas'); g.quad([.16, -y1 + T, UNDER - .004], [F - T - .16, 0, 0], [0, 2 * (y1 - T), 0], {step: 9}); }
  for (const s of [-1, 1]) p.move(s < 0 ? 'drawer-left' : 'drawer-right', () => {
    const a = s < 0 ? -y1 + T + .002 : .026, b = s < 0 ? -.026 : y1 - T - .002, lo = R0 + .012, hi = .250, front = F - .002;
    g.mat(WOOD); box([front - .020, a, lo], [front, b, hi], {grain: 1});
    if (q.far) return;
    // A thin bead stands round the front; behind it the box, of plain deal.
    const c = .0045; for (const [m, n] of [[[a, lo], [b, lo + c]], [[a, hi - c], [b, hi]], [[a, lo + c], [a + c, hi - c]], [[b - c, lo + c], [b, hi - c]]]) g.box([front - .001, m[0], m[1]], [front + .0022, n[0], n[1]], {bevel: .0012, step: 9, skip: '-x'});
    g.mat('store/pine'); const x0 = front - .52; g.box([x0, a + .008, lo + .010], [front - .020, b - .008, lo + .017], {step: 9});
    for (const y of [a + .008, b - .019]) g.box([x0, y, lo + .017], [front - .020, y + .011, hi - .022], {step: 9}); g.box([x0, a + .019, lo + .017], [x0 + .011, b - .019, hi - .022], {step: 9});
    // Two turned knobs of the wood, as on the washstand of the same cabins.
    g.mat(WOOD); for (const y of [a + (b - a) * .22, a + (b - a) * .78]) g.at(place(front, y, (lo + hi) / 2 + .004, 0, {tilt: PI / 2}), () => g.turn([[.0070, -.001], [.0062, .006], [.0085, .011], [.0135, .0145], [.0145, .0185], [.0125, .0225], [.0060, .0240], [0, .0235]], q.near ? 20 : 9));
  });
}
