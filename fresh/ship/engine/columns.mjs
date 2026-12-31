// The cast columns of the main engines, with the slides of the crossheads.
//
// Each cylinder stands on two columns, one inboard and one outboard. From the front of the
// ship the pair is an A; from the side each is an arch over the crank: two legs on the
// bedplate, over the main bearings, one waist, and a head that reaches out to its neighbour.
//
// Axes as in main-engines.mjs, but u from the middle of the cylinder: u forward, w away from
// the shaft, z up over the tank top. A column is drawn for w > 0 and for the neighbour (at the
// low-pressure cylinders) forward; the others are the same casting turned round, or its mirror.
//
// MEASURED on Olympic, The Shipbuilder 1911: engine-room-elevation (.0112 m a pixel along,
// .01135 up) and reciprocating-engine-room-section (.0086 across, .00868 up).
//   outline   the points of LINE and ARCH below, each read at the height given
//   rake      outer face w 1.63 at z 9.66 to 2.48 at 4.32, inner .805 to 1.235
//   joints    feet z 3.975, heads z 9.74; flanges .09
//   slides    running face w .595, z 6.51 to 9.31, half width .52 (LP) and .645 (IP)
//   girder    underside z 9.09, out of the head in a curve of .55
// From Fig. 54 (Olympic, port engine, erected): closed smooth castings with round edges, ribs
// between casting and slide about .70 m apart, bolts along the edge of the slide, small fins
// between the bolts of the head, nuts on collars on the feet.
// INFERRED: the slide of the HP as wide as that of the IP; where the girders are bolted
// together; covers of the core holes; oil boxes, irons, seats; number and size of the bolts.
import {place, mix, add, sub, mul, unit, cross, len} from '../core.mjs';
import {CYL, frame, hand} from '../main-engines.mjs';
import {OUT} from './bed.mjs';

const PI = Math.PI, TAU = 2 * PI, SMALL = 1e-9;

// --- the numbers others build on ------------------------------------------------------
export const TYPE = CYL.map(c => c.type === 'LP' ? 'LP' : 'HP'); // two patterns: IP and HP are one
export const FEET = {z: 3.975, thick: .09, w: [1.14, 2.77], u: {LP: [.92, 1.66], HP: [1.07, 1.81]}};
export const HEADS = {z: 9.74, thick: .09, w: [.65, 1.74], short: .80, long: 1.23};
export const SLIDE = {w: .595, z: [6.51, 9.31], half: {LP: .52, HP: .645}, plate: .650, seat: .690, back: .780}; // running plate to `plate`, open joint to `seat`, flange to `back`: Fig. 54, end on
export const GIRDER = {z: [9.09, 9.65], w: [.95, 1.62], stub: 1.162, face: 1.21};
export const outer = z => 1.63 + .1592 * (9.66 - z), inner = z => .805 + .0806 * (9.66 - z);
const TOP = HEADS.z - HEADS.thick, FOOT = FEET.z + FEET.thick, ARM = {from: 8.54, r: .55};
// Half width of the casting from the middle of the cylinder, [z, u]. HP: the mean of both edges of the IP and the HP.
const LINE = {
  LP: [[3.975, 1.455], [4.36, 1.36], [5.09, 1.17], [5.72, 1.014], [6.29, .874], [6.85, .745], [7.31, .682], [7.70, .640], [8.2, .614], [8.54, .612], [9.8, .612]],
  HP: [[3.975, 1.680], [4.40, 1.546], [5.15, 1.331], [6.17, 1.034], [6.85, .85], [7.42, .745], [7.99, .661], [8.40, .618], [8.54, .612], [9.8, .612]],
};
// The arch over the crank: crown, end of the curve, foot; half widths.
// The feet are .015 wider apart than the line drawn (.970, 1.110): the webs of the crank go by within.
const ARCH = {LP: {crown: 6.695, side: [6.535, .20], foot: [4.065, .985], c: [.12, .17, 6.63]}, HP: {crown: 6.69, side: [6.50, .31], foot: [4.065, 1.125], c: [.18, .275, 6.61]}};
const EDGE = {out: .070, in: .070};                              // radii of the long edges
const FIL = {foot: .11, arch: .035, toe: .07, head: .07, brow: .035}; // fillets into the flanges

// Smooth line through given points, never overshooting (Fritsch and Carlson).
function through(P) {
  const n = P.length, d = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), m = P.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => { let i = 0; while (i < n - 2 && z > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = Math.min(1, Math.max(0, (z - P[i][0]) / h)), a = 1 - t; return P[i][1] * (1 + 2 * t) * a * a + P[i + 1][1] * t * t * (3 - 2 * t) + h * (m[i] * t * a * a - m[i + 1] * t * t * a); };
}
export const half = Object.fromEntries(Object.entries(LINE).map(([k, p]) => [k, through(p)]));
// How far a fillet of radius R stands out at a height h over the flange.
const flare = (h, R) => h <= 0 ? R : h >= R ? 0 : R - Math.sqrt(R * R - (R - h) ** 2);
// The way up from the flange along such a fillet and on up the wall: v of the dirt over a foot.
const climb = (h, R) => Math.min(.999, Math.max(.001, h <= 0 ? 0 : h < R ? R * Math.acos(1 - h / R) : R * PI / 2 + h - R));

// --- meshes ---------------------------------------------------------------------------
// A sheet through a grid of points. Its normals are the mean of the faces round each point
// by their area, so that flat faces stay flat beside a round edge. The first and last `skip`
// columns are there for the normals only. `patch(j)` numbers the parts of a row that have
// coordinates of their own on the material; `mat(i)` names the stuff of a row.
function skin(g, P, {skip = [0, 0], patch = () => 0, uv, mat, flip = false}) {
  const R = P.length, C = P[0].length, N = P.map(r => r.map(() => [0, 0, 0])), at = new Map(), was = g.material;
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) { const n = cross(sub(P[i + 1][j + 1], P[i][j]), sub(P[i + 1][j], P[i][j + 1])); for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) N[a][b] = add(N[a][b], n); }
  const s = flip ? -1 : 1, v = (i, j, m, k) => { const q = `${i} ${j} ${m} ${k}`; if (!at.has(q)) at.set(q, g.vertex(P[i][j], mul(unit(N[i][j]), s), uv(i, j, k, P[i][j], m))); return at.get(q); };
  for (let i = 0; i + 1 < R; i++) {
    for (let j = skip[0]; j + 1 < C - skip[1]; j++) {
      const k = patch(j), m = mat ? mat(i, k) : ''; if (m) g.mat(m);
      const [a, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]], V = () => [v(i, j, m, k), v(i, j + 1, m, k), v(i + 1, j + 1, m, k), v(i + 1, j, m, k)];
      const flat = (p, q, r) => len(cross(sub(q, p), sub(r, p))) < SMALL;
      // Split along the shorter diagonal; leave out what has no area.
      const [e, f] = len(sub(a, c)) <= len(sub(b, d)) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]], pts = [a, b, c, d];
      for (const t of [e, f]) if (!flat(...t.map(q => pts[q]))) { const x = V(); if (flip) g.tri(x[t[0]], x[t[2]], x[t[1]]); else g.tri(x[t[0]], x[t[1]], x[t[2]]); }
    }
  }
  g.material = was;
}
// Outline of a plate with round corners: [x, y, normal x, normal y], anticlockwise.
export function plateRing(x0, y0, x1, y1, R, n = 5) {
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({length: n + 1}, (_, i) => { const t = (q + i / n) * PI / 2, c = Math.cos(t), s = Math.sin(t); return [(a > 0 ? x1 - R : x0 + R) + R * c, (b > 0 ? y1 - R : y0 + R) + R * s, c, s, a, b, R]; }));
}
// The same outline drawn in by k: once the round of a corner is used up, the corner itself moves in.
const drawnIn = ([x, y, c, s, a, b, R], k) => k <= R ? [x - c * k, y - s * k] : [x - c * R - a * (k - R), y - s * R - b * (k - R)];
// A cast plate: the outline from local z `lo` to `hi`, its edges rounded by `r`. `ledge` is how
// far in the light on its faces varies, `low` and `high` ask for its faces.
function slab(g, ring, lo, hi, {r = .012, n = 3, ledge = .1, low = true, high = true, uv = 1} = {}) {
  const rows = []; let far = 0;
  const small = Math.min(...[0, 1].map(k => Math.max(...ring.map(p => p[k])) - Math.min(...ring.map(p => p[k])))); ledge = Math.min(ledge, small * .4 - r); n = Math.min(n, 2);
  const row = (k, z) => rows.push(ring.map(p => [...drawnIn(p, k), z]));
  if (low) row(r + ledge, lo); for (let i = 0; i <= n; i++) { const t = i / n * PI / 2; row(r * (1 - Math.sin(t)), lo + r * (1 - Math.cos(t))); }
  for (let i = n; i >= 0; i--) { const t = i / n * PI / 2; row(r * (1 - Math.sin(t)), hi - r * (1 - Math.cos(t))); } if (high) row(r + ledge, hi);
  // Closed all round: a column more at either end for the normals, and coordinates that run on.
  const P = rows.map(q => [q.at(-1), ...q, q[0], q[1]]), run = [0]; for (let j = 1; j < P[0].length; j++) run.push(run[j - 1] + len(sub(P[2][j], P[2][j - 1])));
  const up = [0]; for (let i = 1; i < rows.length; i++) up.push(far += len(sub(rows[i][0], rows[i - 1][0])));
  skin(g, P, {skip: [1, 1], uv: (i, j) => [run[j] * uv, up[i]], flip: false});
  for (const [on, q, z, s] of [[low, rows[0], lo, -1], [high, rows.at(-1), hi, 1]]) if (on) { const v = q.map(p => g.vertex(p, [0, 0, s], [p[0], p[1]])); for (let i = 1; i + 1 < v.length; i++) if (len(cross(sub(q[i], q[0]), sub(q[i + 1], q[0]))) > SMALL) s > 0 ? g.tri(v[0], v[i], v[i + 1]) : g.tri(v[0], v[i + 1], v[i]); }
}
// Frame whose z goes along `Z` and whose x lies as near `X` as can be.
const looking = (o, Z, X) => { Z = unit(Z); const Y = unit(cross(Z, X)); return {X: cross(Y, Z), Y, Z, o, flip: false}; };
// Hexagon nut on a collar, with the end of its bolt; `af` across the flats.
function nut(g, m, af, {high = af * .82, collar = true, end = af * .28, seg = 10, turn = 0} = {}) {
  g.at(m, () => {
    const R = af / Math.sqrt(3), c = af * .06, z0 = collar ? af * .10 : 0; if (collar) g.turn([[R * 1.16, 0], [R * 1.16, z0 * .7], [R * 1.08, z0]], seg);
    // Six faces, the corners of the top cut off as by the lathe.
    const P = (af < .055 ? [[R, z0], [R * .97, high]] : [[R, z0], [R, high - c], [af / 2 * .97, high]]).map(([q, z], i) => Array.from({length: 6}, (_, j) => { const t = turn + j / 6 * TAU; return [q * Math.cos(t), q * Math.sin(t), z]; }));
    g.loft(P, {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6], creaseRow: [1]});
    const top = P.at(-1).map(p => g.vertex(p, [0, 0, 1], [p[0], p[1]])); for (let j = 1; j < 5; j++) g.tri(top[0], top[j], top[j + 1]);
    if (end) { const b = af * .32; g.turn(af < .06 ? [[b, high - .001], [b, high + end], [0, high + end * 1.1]] : [[b, high - .001], [b, high + end * .75], [b * .86, high + end], [0, high + end * 1.1]], seg); }
  });
}

// --- the casting ----------------------------------------------------------------------
const LEVEL = {
  near: {foot: [-.03, 0, .006, .02, .05, .11], leg: [4.3, 4.6, 4.95, 5.3, 5.65, 6.0, 6.3], crown: [.3, .6, .82, 1], shaft: [6.86, 7.1, 7.4, 7.7, 8.0, 8.3], arm: 6, head: [9.30, 9.50, 9.58, 9.615, 9.638, 9.65, 9.68], q: 4, wall: 4, face: 3},
  plain: {foot: [-.03, .01, .05, .11], leg: [4.6, 5.3, 6.0], crown: [.45, 1], shaft: [6.86, 7.4, 8.0], arm: 4, head: [9.45, 9.58, 9.63, 9.68], q: 3, wall: 3, face: 2},
  far: {foot: [-.03, .04], leg: [5.2], crown: [.6, 1], shaft: [7.4], arm: 2, head: [9.68], q: 1, wall: 1, face: 1},
};
// The outline of one half in rows from the foot to the head. Each row: `o` the outside, `i` the
// arch or, over its crown, the middle; both [u, z, normal u, normal z].
function outline(type, arm, L) {
  const A = ARCH[type], U = half[type], rows = [], slope = (A.foot[1] - A.side[1]) / (A.side[0] - A.foot[0]);
  const side = z => { const e = .01, d = (U(z + e) - U(z - e)) / (2 * e), l = Math.hypot(1, d); return [U(z), z, 1 / l, -d / l]; };
  const l = Math.hypot(1, slope), leg = z => [A.side[1] + (A.side[0] - z) * slope, z, -1 / l, -slope / l]; // into the opening
  for (const z of [...L.foot.map(h => FOOT + h), ...L.leg, A.side[0]]) rows.push({o: side(z), i: leg(z), arch: true});
  const B = [[A.side[1], A.side[0]], [A.c[1], A.c[2]], [A.c[0], A.crown], [0, A.crown]], bez = t => [0, 1].map(k => (1 - t) ** 3 * B[0][k] + 3 * t * (1 - t) ** 2 * B[1][k] + 3 * t * t * (1 - t) * B[2][k] + t ** 3 * B[3][k]);
  for (const t of L.crown) { const p = bez(t), a = bez(t - .02), b = bez(Math.min(1, t + .02)), d = unit([b[0] - a[0], b[1] - a[1], 0]); rows.push({o: side(p[1]), i: t === 1 ? [0, A.crown, 0, -1] : [...p, -d[1], d[0]], arch: true}); }
  for (const z of L.shaft) rows.push({o: side(z), i: [0, z, 0, 0]});
  for (let k = 0; k <= L.arm; k++) { const t = k / L.arm * PI / 2, z = ARM.from + ARM.r * Math.sin(t); rows.push({o: arm ? [U(ARM.from) + ARM.r * (1 - Math.cos(t)), z, Math.cos(t), -Math.sin(t)] : side(z), i: [0, z, 0, 0]}); }
  for (const z of L.head) rows.push({o: arm ? [GIRDER.stub, z, 1, 0] : side(z), i: [0, z, 0, 0], end: arm});
  return rows;
}
function casting(g, type, arms, form, turnU) {
  const L = LEVEL[form], q = L.q, near = form !== 'far';
  const eW = z => flare(z - FOOT, FIL.foot) + flare(TOP - z, FIL.brow), eI = z => flare(z - FOOT, FIL.toe) + flare(TOP - z, FIL.brow), Wo = z => outer(z) + eW(z), Wi = z => inner(z) - eI(z);
  const sweep = Array.from({length: q + 1}, (_, k) => k / q * PI / 2), rad = near ? EDGE : {out: .05, in: .03};
  // A point on the round edge at the outline point p, `f` 1 on the outer face and -1 on the inner.
  const edge = (p, eU, f, t, r) => { const [u, z0, a, b] = p, k = r * (1 - Math.sin(t)), z = z0 - b * k; return [u - a * k + Math.sign(a) * (Math.abs(a) > .5 ? Math.sin(t) * eU : 0), f > 0 ? outer(z) - r * (1 - Math.cos(t)) + Math.cos(t) * eW(z) : inner(z) + r * (1 - Math.cos(t)) - Math.cos(t) * eI(z), z]; };
  const walls = (p, eU) => { const a = edge(p, eU, 1, PI / 2, p.r ?? rad.out), b = edge(p, eU, -1, PI / 2, p.r ?? rad.in); return Array.from({length: L.wall - 1}, (_, k) => a.map((v, c) => mix(v, b[c], (k + 1) / L.wall))); };
  const face = (p, r, f) => [...Array(L.face - 1)].map((_, k) => 0) && ((a, b) => Array.from({length: L.face}, (_, k) => { const t = k / L.face, u = mix(a[0], b[0], t), z = mix(a[2], b[2], t); return [u, f > 0 ? Wo(z) : Wi(z), z]; }))(p, r);
  const both = [];
  for (const s of [1, -1]) {
    const arm = arms.includes(s), rows = outline(type, arm, L), along = [0];
    const P = rows.map(({o, i, end}, k) => {
      const eU = end || Math.abs(o[2]) < .5 ? 0 : flare(o[1] - FOOT, type === 'HP' ? .035 : FIL.foot * .9) + (arm ? 0 : flare(TOP - o[1], FIL.head)), eA = flare(i[1] - FOOT, FIL.arch), R = end ? {out: 0, in: 0} : rad, I = rows[k].arch;
      if (k) along.push(along[k - 1] + Math.hypot(o[0] - rows[k - 1].o[0], o[1] - rows[k - 1].o[1]));
      const O = sweep.map(t => edge(o, eU, 1, t, R.out)), Q = sweep.map(t => edge(o, eU, -1, t, R.in)).reverse(), W = Array.from({length: L.wall - 1}, (_, m) => O.at(-1).map((v, c) => mix(v, Q[0][c], (m + 1) / L.wall)));
      const a = I ? edge(i, eA, 1, 0, rad.out) : [0, Wo(i[1]), i[1]], b = I ? edge(i, eA, -1, 0, rad.in) : [0, Wi(i[1]), i[1]], F = face(a, O[0], 1), G = face(b, Q.at(-1), -1).reverse();
      // Beyond the inner line a column for the normals: round the edge of the arch, or the other half.
      const ga = I ? edge(i, eA, 1, sweep[1], rad.out) : [-F[1]?.[0] || -O[0][0], Wo(i[1]), i[1]], gb = I ? edge(i, eA, -1, sweep[1], rad.in) : [-(G.at(-2)?.[0] ?? Q.at(-1)[0]), Wi(i[1]), i[1]];
      return [ga, ...F, ...O, ...W, ...Q, ...G, gb].map(p => [p[0] * s, p[1], p[2]]);
    });
    const n0 = 1 + L.face, n1 = n0 + 2 * q + L.wall + 1 - 1, wide = P.map(r => { const a = [0]; for (let j = 1; j < r.length; j++) a.push(a[j - 1] + (j > n0 && j <= n1 + 1 ? len(sub(r[j], r[j - 1])) : 0)); return a; });
    const oily = i => rows[i].i[1] > 8.71 && rows[i].i[1] >= rows[Math.min(i, rows.length - 1)].i[1];
    const low = i => form === 'near' && i + 1 < rows.length && rows[i + 1].o[1] < 4.96; // what gathers over the foot
    skin(g, P, {skip: [1, 1], flip: s > 0, patch: j => j < n0 ? 0 : j <= n1 ? 1 : 2, mat: (i, k) => near && oily(i) && !(arm && k === 1) ? 'weep' : low(i) ? 'foot' : 'plain', // no weep on the arm: its under side lies level
      uv: (i, j, k, p, m) => m === 'foot' ? [(k === 1 ? p[1] + .31 * s : p[0] + turnU + k * .37), climb(p[2] - FOOT, FIL.foot)] : m === 'weep' ? [(k === 1 ? p[1] + .31 * s : p[0] + turnU + k * .37), Math.min(.999, p[2] - 8.655)] : k === 1 ? [wide[i][j], along[i]] : [p[0], p[2]]});
    both.push(rows.filter(r => r.arch));
  }
  // The lining of the arch, in one from foot to foot.
  const R = both[0], way = [...R.map(r => r.i), ...R.slice(0, -1).reverse().map(r => [-r.i[0], r.i[1], -r.i[2], r.i[3]])], run = [0]; way.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1])); });
  const P = way.map(p => {
    const eA = Math.abs(p[2]) > .5 ? flare(p[1] - FOOT, FIL.arch) : 0, O = sweep.map(t => edge(p, eA, 1, t, rad.out)), Q = sweep.map(t => edge(p, eA, -1, t, rad.in)).reverse(), W = Array.from({length: L.wall - 1}, (_, m) => O.at(-1).map((v, c) => mix(v, Q[0][c], (m + 1) / L.wall)));
    const back = (e, f) => { const z = e[2] - p[3] * .12; return [e[0] - p[2] * .12, f > 0 ? Wo(z) : Wi(z), z]; };
    return [back(O[0], 1), ...O, ...W, ...Q, back(Q.at(-1), -1)];
  });
  skin(g, P, {skip: [1, 1], flip: false, mat: i => form === 'near' && Math.max(way[i][1], way[i + 1][1]) < 4.96 ? 'foot' : 'plain', uv: (i, j, k, p, m) => m === 'foot' ? [p[1] + .53, climb(p[2] - FOOT, FIL.arch) + .06] : [j * .1, run[i]]});
}

// --- slide and its shoe ---------------------------------------------------------------
// Between the raking casting and the upright back of the slide stand ribs: seen from the side
// a row of pockets with round corners, closed in the middle by a web (Fig. 54).
// Fig. 54: ribs at z 7.22 and 7.94; over about 8.5 the casting closes on the slide.
const POCKETS = [6.76, 7.24, 7.95, 8.50];
function pocket(g, h, lo, hi, n, lip) {
  const A = SLIDE.back - .03, B = z => inner(z) + .02, c0 = SLIDE.back + .018, c1 = z => inner(z) - .044, zl = lo + .026, zh = hi - .026, zm = (lo + hi) / 2, mid = [(c0 + c1(zm)) / 2, zm];
  // The opening: a four-sided figure with its corners rounded; points by their angle.
  const corner = [[c1(zh), zh], [c0, zh], [c0, zl], [c1(zl), zl]], R = Math.min(.075, (c1(zh) - c0) * .42), loop = [], frame = [];
  for (let k = 0; k < 4; k++) {
    const p = corner[k], a = corner[(k + 3) % 4], b = corner[(k + 1) % 4], da = unit([a[0] - p[0], a[1] - p[1], 0]), db = unit([b[0] - p[0], b[1] - p[1], 0]), P = [p[0] + da[0] * R, p[1] + da[1] * R], Q = [p[0] + db[0] * R, p[1] + db[1] * R];
    const w = [k === 0 || k === 3 ? B(k === 0 ? hi : lo) : A, k < 2 ? hi : lo];
    for (let i = 0; i <= n; i++) { const t = i / n; loop.push([0, 1].map(m => (1 - t) ** 2 * P[m] + 2 * t * (1 - t) * p[m] + t * t * Q[m])); frame.push(t < .5 ? [[w[0], mix(P[1], w[1], t * 2)], [mix(P[0], w[0], t * 2), w[1]]][k % 2] : [[mix(w[0], Q[0], t * 2 - 1), w[1]], [w[0], mix(w[1], Q[1], t * 2 - 1)]][k % 2]); }
  }
  void mid; const N = loop.length, at = (q, u) => q.map(p => [u, p[0], p[1]]), web = .022, nrm = loop.map((_, i) => { const a = loop[(i + N - 1) % N], b = loop[(i + 1) % N], d = unit([b[0] - a[0], b[1] - a[1], 0]); return [d[1], -d[0]]; }); // out of the opening
  const wide = k => loop.map((p, i) => [p[0] + nrm[i][0] * k, p[1] + nrm[i][1] * k]);
  for (const s of [1, -1]) {
    const S = s * h, rows = [at(frame, S), at(wide(lip), S)]; const m = lip ? 2 : 0, deep = Math.min(.03, (c1(zh) - c0) * .2);
    for (let i = 1; i <= m; i++) { const t = i / m * PI / 2; rows.push(at(wide(lip * (1 - Math.sin(t))), s * (h - lip * (1 - Math.cos(t))))); }
    rows.push(at(loop, s * mix(h, web, .5)), at(loop, s * (web + .03)), at(wide(-deep * .25), s * (web + .008)), at(wide(-deep), s * web));
    const P = rows.map(r => [r.at(-1), ...r, r[0], r[1]]), run = [0]; for (let j = 1; j < P[0].length; j++) run.push(run[j - 1] + len(sub(P[1][j], P[1][j - 1])));
    skin(g, P, {skip: [1, 1], flip: s < 0, uv: (i, j, k, p) => i < 3 ? [p[1], p[2]] : [run[j], Math.abs(p[0])]});
    const f = rows.at(-1), v = f.map(p => g.vertex(p, [s, 0, 0], [p[1], p[2]])), c = g.vertex([s * web, mid[0], mid[1]], [s, 0, 0], mid); for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (len(sub(f[i], f[j])) > 1e-6) s > 0 ? g.tri(c, v[i], v[j]) : g.tri(c, v[j], v[i]); }
  }
}
function slide(g, type, form) {
  const S = SLIDE.half[type], h = S - .075, [z0, z1] = SLIDE.z, near = form === 'near', far = form === 'far', zm = (z0 + z1) / 2, T = {X: [-1, 0, 0], Y: [0, 0, 1], Z: [0, 1, 0], o: [0, 0, 0], flip: false}; // x aft, y up, z away from the shaft
  g.mat('store/engine-enamel');
  if (far) { g.box([-S, SLIDE.plate, z0], [S, SLIDE.back, z1], {step: 2}); g.box([-h, SLIDE.back, z0], [h, inner(6.6) + .06, 6.76], {step: 2}); g.loft([6.76, 9.3].flatMap(z => [[[-h, .70, z], [-h, inner(z) + .02, z]]]), {}); g.loft([6.76, 9.3].flatMap(z => [[[h, .70, z], [h, inner(z) + .02, z]]]), {flip: true}); g.mat('store/steel-oiled'); g.box([-S + .01, SLIDE.w, z0 + .005], [S - .01, SLIDE.plate, z1 - .005], {step: 2}); return; }
  const n = near ? 4 : 2;
  g.at(T, () => {
    slab(g, plateRing(-S, z0, S, z1, .03, n), SLIDE.seat, SLIDE.back, {r: .016, n: near ? 3 : 1, ledge: .06});                   // the flange the slide is bolted to
    slab(g, plateRing(-h - .01, z0 - .005, h + .01, POCKETS[0] + .012, .03, n), .70, inner(6.5) + .10, {r: .03, n: 2, ledge: .08}); // the shoe under it, its lower side level with the end of the slide
    slab(g, plateRing(-h - .01, POCKETS.at(-1) - .012, h + .01, z1 + .035, .03, n), .70, .885, {r: .02, n: near ? 3 : 1, ledge: .04});      // and the one on top
  });
  for (let i = 0; i + 1 < POCKETS.length; i++) pocket(g, h, POCKETS[i], POCKETS[i + 1], near ? 5 : 2, near ? .014 : 0);
  // Under the shoe a hollow curve on each leg, as in the section.
  { const R = .22, zc = z0 - .004, wf = inner(6.40) + .01, a0 = ARCH[type].side[1] + .115, a1 = h + .008, m = near ? 7 : 3, e = .012, arc = Array.from({length: m + 1}, (_, i) => { const t = i / m * PI / 2; return [wf - R + R * Math.sin(t), zc - R + R * Math.cos(t)]; });
    for (const s of [1, -1]) {
      const P = arc.map(([w, z], i) => { const t = i / m * PI / 2, k = [Math.sin(t) * e, Math.cos(t) * e]; return [[s * a0, w + k[0], z + k[1]], [s * (a0 + e), w, z], [s * (a1 - e), w, z], [s * a1, w + k[0], z + k[1]]]; });
      skin(g, P, {flip: s > 0, uv: (i, j, k, p) => [p[0], i * .05]});
      for (const [j, d] of [[0, -s], [3, s]]) { const u = P[0][j][0], v = P.map(r => g.vertex(r[j], [d, 0, 0], [r[j][1], r[j][2]])), c = g.vertex([u, wf + .05, zc + .02], [d, 0, 0], [wf, zc]); for (let i = 0; i < m; i++) d > 0 ? g.tri(c, v[i], v[i + 1]) : g.tri(c, v[i + 1], v[i]); }
    } }
  // Fillet where the ribs meet the raking face.
  // Its foot goes on into the casting, whose edge falls away there.
  const c = .03, m = near ? 5 : 2, lev = [6.70, 7.2, 7.7, 8.2, 8.7, 9.26]; for (const s of [1, -1]) skin(g, lev.map(z => [[s * (h + c), inner(z) + .06, z], ...Array.from({length: m + 1}, (_, i) => { const t = i / m * PI / 2; return [s * (h + c * (1 - Math.sin(t))), inner(z) - c * (1 - Math.cos(t)), z]; })]), {flip: s > 0, uv: (i, j, k, p) => [j * .02, p[2]]});
  // The plate the slipper runs on, of hard cast iron, planed and scraped, with its oil grooves.
  g.mat('store/steel-oiled'); g.at(T, () => slab(g, plateRing(-S + .006, z0 + .004, S - .006, z1 - .004, .008, 1), SLIDE.w, SLIDE.plate + .001, {r: near ? .004 : .002, n: 1, ledge: .12, high: false}));
  if (near) { g.mat('store/iron-oily'); const y = SLIDE.w - .0006, a = S - .09, cut = (p, q) => { const d = unit(sub(q, p)), x = mul(cross(d, [0, 1, 0]), .0045), nn = [0, -1, 0], v = [sub(p, x), add(p, x), add(q, x), sub(q, x)].map(t => g.vertex(t, nn, [t[0], t[2]])), k = cross(sub(add(p, x), sub(p, x)), sub(q, p))[1] < 0; if (k) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } };
    for (const z of [zm - .84, zm - .28, zm + .28, zm + .84]) { cut([-a, y, z - .16], [a, y, z + .16]); cut([-a, y, z + .16], [a, y, z - .16]); } }
  // It lies on a narrower planed strip: seen end on, a dark open joint between plate and flange.
  g.mat('store/iron-cast~2'); g.at(T, () => slab(g, plateRing(-S + .085, z0 + .02, S - .085, z1 - .02, .008, 1), SLIDE.plate - .004, SLIDE.seat + .004, {r: .002, n: 1, ledge: .05, low: false, high: false}));
  // The bolts that hold it cross the joint down both edges, nuts on the back of the flange.
  g.mat('store/steel-worn'); if (near) for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const m = looking([s * (S - .040), 0, mix(z0 + .14, z1 - .26, i / 7)], [0, 1, 0], [0, 0, 1]); g.at(m, () => g.turn([[.0145, SLIDE.plate - .002], [.0145, SLIDE.seat + .002]], 8)); nut(g, {...m, o: add(m.o, [0, SLIDE.back, 0])}, .042, {collar: false, seg: 6, end: .012}); }
}

// --- what is bolted and screwed to it -------------------------------------------------
const RAKE = unit([0, 1, .1592]), onFace = (u, z, out = 0) => looking(add([u, outer(z), z], mul(RAKE, out)), RAKE, [-1, 0, 0]);
function cover(g, u, z, R, form) {
  const near = form === 'near', n = near ? 28 : 12; g.mat('store/engine-enamel');
  g.at(onFace(u, z, -.004), () => g.turn(near ? [[R + .012, 0], [R, .012], [R, .026], [R - .005, .031], [R * .62, .031], [R * .55, .035], [R * .50, .046], [R * .25, .052], [0, .054]] : [[R, 0], [R, .031], [R * .55, .035], [0, .054]], n));
  g.mat('store/steel-worn'); if (near) for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * TAU, m = onFace(u, z, .027); nut(g, {...m, o: add(m.o, add(mul(m.X, R * .81 * Math.cos(t)), mul(m.Y, R * .81 * Math.sin(t))))}, .030, {collar: false, seg: 6, end: .009, turn: t}); }
}
function fittings(g, type, arms, form, seat, side, inboard) {
  const near = form === 'near', far = form === 'far', [f0, f1] = FEET.u[type], [w0, w1] = FEET.w, n = near ? 6 : 2;
  // Feet.
  g.mat('store/engine-enamel');
  for (const s of [1, -1]) {
    if (far) { g.box([s * f0, w0, FEET.z], [s * f1, w1, FOOT], {step: 2, skip: '-z'}); continue; }
    slab(g, plateRing(Math.min(s * f0, s * f1), w0, Math.max(s * f0, s * f1), w1, .09, n), FEET.z, FOOT, {r: .014, n: near ? 3 : 1, ledge: .06, low: false});
  }
  if (!far) {
    // Nuts of .110 across the flats: a row along the outer edge, two on the end, as in Fig. 54.
    g.mat('store/steel-worn'); const o = {seg: near ? 14 : 7};
    for (const s of [1, -1]) { const list = [...[.10, .37, .64].map(d => [f0 + d, w1 - .078]), ...[1.62, 2.12].map(w => [f1 - (type === 'HP' ? .074 : .078), w])]; list.forEach(([u, w], i) => nut(g, place(s * u, w, FOOT, i * 1.3 + s), type === 'HP' && i > 2 ? .092 : .108, near ? o : {...o, collar: false, end: 0})); }
  }
  // Head.
  const a = arms.includes(-1) ? -HEADS.long : -HEADS.short, b = arms.includes(1) ? HEADS.long : HEADS.short, [h0, h1] = HEADS.w; g.mat('store/engine-enamel');
  if (far) g.box([a, h0, TOP], [b, h1, HEADS.z], {step: 2}); else slab(g, plateRing(a, h0, b, h1, .09, n), TOP, HEADS.z, {r: .012, n: near ? 3 : 1, ledge: .05});
  if (!far) {
    // Heads of its bolts under the flange, and the fins between them: also at the middle distance,
    // where Fig. 54 was taken and shows them.
    const under = (u, w, k) => nut(g, {X: [Math.cos(k), Math.sin(k), 0], Y: [Math.sin(k), -Math.cos(k), 0], Z: [0, 0, -1], o: [u, w, TOP], flip: false}, .070, {collar: false, end: 0, high: .046, seg: 6}), row = Array.from({length: Math.round((b - a) / .27)}, (_, i, q = Math.round((b - a) / .27)) => mix(a + .10, b - .10, i / (q - 1)));
    g.mat('store/steel-worn'); row.forEach((u, i) => { under(u, h1 - .047, i); if (near) under(u, h0 + .055, i + .5); });
    for (const s of [1, -1]) if (!arms.includes(s)) for (const w of [1.02, 1.225, 1.43]) under(s * (HEADS.short - .055), w, w);
    g.mat('store/engine-enamel');
    const fin = (p, out, side, deep, tall) => { // a three-cornered plate with a hollow edge, its edges rounded
      const t = .021, N = near ? 6 : 2, e = Array.from({length: N + 1}, (_, i) => { const k = i / N; return [deep * (1 - k) ** 1.7 + .004, -tall * k]; }), at = (x, z, y) => add(add(p, mul(out, x)), add(mul(side, y), [0, 0, z]));
      const P = e.map(([x, z]) => !near ? [at(-.05, z, -t), at(x, z, -t), at(x, z, t), at(-.05, z, t)] : [at(-.05, z, -t),at(Math.max(0, x - .012), z, -t), at(x - .003, z, -t * .7), at(x, z, 0), at(x - .003, z, t * .7), at(Math.max(0, x - .012), z, t), at(-.05, z, t)]); skin(g, P, {flip: cross(out, side)[2] > 0, uv: (i, j, k, q) => [j * .02, q[2]]}); };
    const z = TOP + .002; for (let i = 0; i + 1 < row.length; i++) { const u = (row[i] + row[i + 1]) / 2; if (i % 2 === 0) { fin([u, outer(9.6), z], [0, 1, 0], [1, 0, 0], .095, .26); if (near && Math.abs(u) > .26) fin([u, inner(9.6), z], [0, -1, 0], [1, 0, 0], .13, .26); } }
    // On the free end at w .95 and 1.50, .28 long: Fig. 54.
    for (const s of [1, -1]) if (!arms.includes(s)) for (const w of [.95, 1.50]) fin([s * .612, w, z], [s, 0, 0], [0, 1, 0], .165, .30);
    // Plug of a core hole in the free end of one casting of the pair: Fig. 54, z 7.13, w 1.23.
    if (type === 'LP' && side > 0) { const h = 7.13, d = (half.LP(h + .01) - half.LP(h - .01)) / .02; g.at(looking([-half.LP(h) + .003, 1.23, h], [-1, 0, -d], [0, 1, 0]), () => g.turn([[.046, 0], [.043, .010], [.038, .016], [.034, .017], [.030, .013], [0, .013]], 20)); }
  }
  // The end of the arm, planed for the girder to the next column.
  for (const s of arms) {
    const m = {X: [0, s, 0], Y: [0, 0, 1], Z: [s, 0, 0], o: [0, 0, 0], flip: false}, y = [.745, 1.80].map(v => v * s), z = [9.005, TOP - .008]; g.mat('store/engine-enamel');
    if (far) { g.box([s * GIRDER.stub, .745, z[0]], [s * GIRDER.face, 1.80, z[1]], {step: 2}); continue; }
    g.at(m, () => slab(g, plateRing(Math.min(...y), z[0], Math.max(...y), z[1], .06, n), GIRDER.stub, GIRDER.face, {r: .010, n: near ? 3 : 1, ledge: .05}));
    if (near) { g.mat('store/steel-worn'); for (const [w, h] of [...[.82, 1.05, 1.28, 1.51, 1.72].map(v => [v, 9.046]), [.787, 9.25], [.787, 9.46], [1.757, 9.25], [1.757, 9.46]]) nut(g, looking([s * GIRDER.stub, w, h], [-s, 0, 0], [0, 0, 1]), .050, {collar: false, seg: 7, end: .014}); }
  }
  if (far) return;
  if (!seat) cover(g, 0, 8.42, .16, form); { const z = 5.0, u = (half[type](z) + ARCH[type].side[1] + (ARCH[type].side[0] - z) * (ARCH[type].foot[1] - ARCH[type].side[1]) / (ARCH[type].side[0] - 4.065)) / 2; for (const s of [1, -1]) cover(g, s * u, z, .115, form); }
  oil(g, type, near, inboard);
  if (!near) return;
  // Irons to climb by, up the face from the guide gallery to the heads.
  g.mat('store/steel-worn'); if (!seat) for (const z of IRONS.z) { const u = IRONS.u, k = .15, P = [[u - k, -.01], [u - k, .085], [u - k + .008, .103], [u - k + .026, .112], [u, .112], [u + k - .026, .112], [u + k - .008, .103], [u + k, .085], [u + k, -.01]].map(([x, d]) => onFace(x, z, d).o); rod(g, P, .0115, 9); g.mat('store/engine-enamel'); for (const q of [-1, 1]) g.at(onFace(u + q * k, z), () => g.turn([[.034, -.003], [.032, .008], [.020, .014], [.0118, .015]], 14)); g.mat('store/steel-worn'); }
  // Seat for a lamp: a planed boss with its four holes.
  g.mat('store/engine-enamel'); g.at(onFace(LAMP.u, LAMP.z, -.003), () => { g.turn([[LAMP.r + .010, 0], [LAMP.r, .010], [LAMP.r, .018], [LAMP.r - .004, .022], [0, .022]], 24); });
}
export const IRONS = {u: -.36, z: [7.15, 7.48, 7.81, 8.14, 8.47]};
export const LAMP = {u: .36, z: 8.02, r: .075, stands: .019}; // middle of the seat, and how far it stands off the raking face
// A bent round bar.
function rod(g, P, r, seg) {
  let side = [0, 0, 1]; const rows = P.map((p, i) => { const t = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); side = unit(sub(side, mul(t, side[0] * t[0] + side[1] * t[1] + side[2] * t[2]))); const o = cross(t, side); return Array.from({length: seg}, (_, j) => { const a = j / seg * TAU; return add(p, add(mul(side, r * Math.cos(a)), mul(o, r * Math.sin(a)))); }); });
  g.loft(rows, {closeU: true});
}
// A line through corners, each rounded over the length R before and after it.
function bent(P, R, n) {
  const out = [P[0]];
  for (let i = 1; i + 1 < P.length; i++) { const p = P[i], r = Math.min(R[i - 1], len(sub(P[i - 1], p)) * .49, len(sub(P[i + 1], p)) * .49), a = add(p, mul(unit(sub(P[i - 1], p)), r)), b = add(p, mul(unit(sub(P[i + 1], p)), r)); for (let k = 0; k <= n; k++) { const t = k / n; out.push([0, 1, 2].map(q => (1 - t) ** 2 * a[q] + 2 * t * (1 - t) * p[q] + t * t * b[q])); } }
  return [...out, P.at(-1)];
}
// Oil. A box on the outer face of each outboard column feeds the two main bearings under its
// legs. The pipe is in the open from end to end: down the leg, round its edge over the nuts of
// the foot, along its side, across to the keep, between the nuts there, and by a union into the
// oil box of the bearing (oilBox in engine/bed.mjs). The inboard columns have no such box: one
// pipe is enough for a bearing, and there the knees of the guide gallery and the foot of the
// reversing engine are bolted to the face. A second box, over the slide of every column, feeds
// its face by two pipes. All inferred.
export const OILS = {box: {z: 7.70, wide: .30}, leg: 4.62, over: 4.400 /* over the lower bracket of the turning engine, top 4.325 */, along: 4.322, keep: 4.307, into: {w: .085, z: 4.490}};
function oil(g, type, near, inboard) {
  const box = (m, a, b, c) => g.at(m, () => { // a wide, b high, c deep; x across, y up, z out
    g.mat('store/bronze-bearing'); g.box([-a / 2, -b / 2, .012], [a / 2, b / 2, c], {bevel: .008}); g.box([-a / 2 - .012, -b / 2 - .012, 0], [a / 2 + .012, b / 2 + .012, .013], {bevel: .003});
    g.mat('store/brass-satin~3'); g.box([-a / 2 - .006, b / 2 - .002, .004], [a / 2 + .006, b / 2 + .010, c + .006], {bevel: .004}); // lid
    if (near) { for (const s of [-1, 1]) g.box([s * a * .32 - .016, b / 2 + .004, .001], [s * a * .32 + .016, b / 2 + .018, .012], {bevel: .003}); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, b / 2 + .010, c * .6], flip: false}, () => g.turn([[.006, 0], [.005, .010], [.011, .016], [.012, .022], [.008, .029], [0, .031]], 10)); }
  });
  const z = OILS.box.z, zu = OILS.leg, zo = OILS.over, seg = near ? 7 : 5;
  if (!inboard) box(onFace(0, z), OILS.box.wide, .15, .115);
  const A = ARCH[type], legs = zz => (half[type](zz) + A.side[1] + (A.side[0] - zz) * (A.foot[1] - A.side[1]) / (A.side[0] - A.foot[0])) / 2;
  if (!inboard) for (const s of [1, -1]) {
    const off = .016, top = z - .075, u0 = s * .10, zb = 6.35, u1 = s * (legs(zu) + .15), u2 = s * (legs(zb) + .14); // outside the covers of the legs
    const edge = half[type](zo), u3 = s * (edge - .13), side = s * (edge + .018), ub = s * OUT[type], {w: wi, z: zi} = OILS.into, wo = outer(zo) + .018;
    const P = [...[[u0, top + .02, .05], [u0, top - .05, .05], [u0, top - .10, off], [u0, 7.12, off], [u2, zb, off], [u1, zu, off], [u3, zo, off]].map(([u, h, d]) => onFace(u, h, d).o), [side, wo, zo], [side, 1.12, zo], [ub, .86, OILS.along], [ub, .40, OILS.along], [ub, .24, zi], [ub, wi + .003, zi]];
    g.mat('store/copper-dull'); rod(g, bent(P, [.04, .04, .16, .22, .10, .05, .09, .06, .06, .05, .05], near ? 5 : 3), .0075, seg);
    // It enters the oil box of the bearing only through a union, at every distance it is drawn at.
    g.mat('store/bronze-bearing'); g.at(looking([ub, wi, zi], [0, 1, 0], [1, 0, 0]), () => g.turn(near ? [[.020, -.001], [.020, .010], [.014, .013], [.014, .026], [.0076, .030]] : [[.020, 0], [.014, .013], [.0076, .030]], 6)); if (!near) continue; g.at(place(...P[1], 0), () => g.turn([[.0076, .010], [.014, .014], [.014, .032], [.0076, .034]], 6));
    // Clips that hold it to the casting: on the face, on the side of the leg, on the keep.
    const slope = (half[type](zo + .01) - half[type](zo - .01)) / .02, flank = w => looking([s * edge, w, zo], [s, 0, -slope], [0, 0, 1]);
    for (const m of [...[[u0, 7.38], [mix(u0, u2, .5), mix(7.12, zb, .5)], ...[.22, .60, .93].map(t => [mix(u2, u1, t), mix(zb, zu, t)])].map(([u, h]) => onFace(u, h)), ...[2.27, 1.80, 1.36].map(flank), looking([ub, .695, OILS.keep], [0, 0, 1], [1, 0, 0])]) { g.mat('store/brass-dull'); g.at(m, () => { g.box([-.034, -.009, 0], [-.008, .009, .003], {}); g.box([.008, -.009, 0], [.034, .009, .003], {}); g.box([-.011, -.009, .001], [.011, .009, off + .010], {bevel: .004}); g.mat('store/steel-worn'); for (const q of [-1, 1]) g.at(place(q * .023, 0, .003), () => g.turn([[.006, 0], [.005, .003], [0, .004]], 8)); }); }
  }
  // Over the slide, on its upper shoe, under the head.
  const zt = SLIDE.z[1] + .035; g.at({X: [-1, 0, 0], Y: [0, 0, 1], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => { g.mat('store/bronze-bearing'); g.box([-.17, zt, .705], [.17, zt + .11, .795], {bevel: .008}); g.mat('store/brass-satin~3'); g.box([-.178, zt + .108, .698], [.178, zt + .120, .802], {bevel: .004}); });
  // Down in front of the box into a union on the upper edge of the running plate.
  const wp = (SLIDE.w + SLIDE.plate) / 2, zp = SLIDE.z[1] - .005;
  for (const s of [1, -1]) {
    g.mat('store/copper-dull'); rod(g, [[.715, zt + .05], [.692, zt + .05], [.670, zt + .044], [.650, zt + .028], [.634, zt + .006], [wp, zt - .012], [wp, zp - .004]].map(([w, z]) => [s * .10, w, z]), .0065, seg);
    g.mat('store/bronze-bearing'); g.at(place(s * .10, wp, zp), () => g.turn(near ? [[.0135, 0], [.0135, .009], [.0100, .011], [.0100, .019], [.0066, .021]] : [[.0135, 0], [.0100, .011], [.0066, .021]], 6));
  }
}

// --- one column -----------------------------------------------------------------------
// The object of props/main-engine-column.mjs: x forward, y away from the shaft from the middle
// of the feet, z over the bedplate. `hand` 1: the neighbour is on +x (LP only).
export const STANDS = 1.955;
export function drawColumn(g, p) {
  const {type, hand: side, form} = p.with, arms = type === 'LP' ? [1] : [1, -1], own = {mat: g.mat};
  // Rows of the casting name their stuff by what it does there.
  const names = {plain: 'store/engine-enamel', weep: 'store/engine-enamel-weep', foot: 'store/engine-enamel-foot'}; void own;
  const G = new Proxy(g, {get: (o, k) => k === 'mat' ? n => { o.mat(names[n] ?? n); return G; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k], set: (o, k, v) => { o[k] = v; return true; }});
  g.at(place(0, -STANDS, -FEET.z), () => g.at(side < 0 ? place(0, 0, 0, PI, {mirror: true}) : place(0, 0, 0), () => {
    g.step = .5; casting(G, type, arms, form, side * .23 + (type === 'LP' ? 0 : .5)); slide(g, type, form); fittings(g, type, arms, form, p.with.seat, side, p.with.inner);
  }));
}

// --- the engine's eight, and the girders between their heads ---------------------------
// Where column k (cylinder `cyl`, q 1 outboard, -1 inboard) of an engine stands: x, y and turn in
// the frame of main-engines.mjs, and which object. That frame is a mirror to starboard, but an
// object set down is only ever turned, so the hand of the casting takes the mirror up.
export function standing(sg, cyl, q) {
  const type = TYPE[cyl], toward = cyl === 0 ? 1 : -1, turned = sg * q < 0;
  return {x: CYL[cyl].u, y: q * STANDS, turn: turned ? PI : 0, with: {type, hand: type === 'LP' ? (turned ? -toward : toward) : 1, ...(cyl === SEATED && q < 0 ? {seat: 1} : {}), ...(q < 0 ? {inner: 1} : {})}};
}
function girder(g, u0, u1) {
  const [w0, w1] = GIRDER.w, z0 = GIRDER.z[0], z1 = TOP - .035, T = .05, mid = (u0 + u1) / 2, m = {X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}; g.mat('store/engine-enamel');
  // A box girder: its walls hollowed a little between the flanges by a panel on each side.
  g.at(m, () => { slab(g, plateRing(w0, z0, w1, z1, .045, 5), u0 + T - .01, u1 - T + .01, {r: .01, n: 1, ledge: .04});
    for (const [a, b] of [[u0, u0 + T], [u1 - T, u1]]) slab(g, plateRing(.745, 9.005, 1.80, TOP - .008, .06, 5), a, b, {r: .010, n: 3, ledge: .05}); });
  // Ribs round it, against the end flanges and between.
  const k = Math.max(1, Math.round((u1 - u0) / 1.0)); g.at(m, () => { for (let i = 1; i < k; i++) { const u = mix(u0, u1, i / k); slab(g, plateRing(w0 - .035, z0 - .035, w1 + .035, z1 + .02, .06, 5), u - .022, u + .022, {r: .012, n: 3, ledge: .03}); } });
  g.mat('store/steel-worn'); for (const [u, s] of [[u0 + T, 1], [u1 - T, -1]]) for (const [w, h] of [...[.82, 1.05, 1.28, 1.51, 1.72].map(v => [v, 9.046]), [.787, 9.25], [.787, 9.46], [1.757, 9.25], [1.757, 9.46]]) nut(g, looking([u, w, h], [s, 0, 0], [0, 0, 1]), .050, {collar: false, seg: 7, end: .014});
  void mid;
}
// Seat of the weigh shaft on the inboard column of the HP, as engine-valves asked (#2933). Its face is
// proud of the raking casting at the top and let into it at the bottom. That column has no upper
// cover and no irons: the bearing and Brown's engine stand there.
export const WEIGH_PAD = {u: 2.90, z: 8.81, wide: .46, high: .72, w: 1.79};
const SEATED = CYL.reduce((b, c, i) => Math.abs(c.u - WEIGH_PAD.u) < Math.abs(CYL[b].u - WEIGH_PAD.u) ? i : b, 0);
// The turning engine needs no pad: its plate lies on the raking leg of the after LP (#2937).
// `g` stands in the frame of the engine; sg is 1 for port, -1 for starboard.
export function columns(g, sg) {
  for (let cyl = 0; cyl < 4; cyl++) for (const q of [1, -1]) { const s = standing(sg, cyl, q); g.put('prop/main-engine-column', s.x, s.y, FEET.z, s.turn, {with: s.with}); }
  for (const q of [1, -1]) g.at(place(0, 0, 0, 0, {mirror: q < 0}), () => { for (let c = 0; c < 3; c++) girder(g, CYL[c].u + GIRDER.face, CYL[c + 1].u - GIRDER.face); });
  g.at(place(0, 0, 0, 0, {mirror: true}), () => { const {u, z, wide, high, w} = WEIGH_PAD; g.mat('store/engine-enamel'); g.at({X: [-1, 0, 0], Y: [0, 0, 1], Z: [0, 1, 0], o: [u, 0, z], flip: false}, () => slab(g, plateRing(-wide / 2, -high / 2, wide / 2, high / 2, .05, 6), outer(z + high / 2) - .03, w, {r: .012, n: 3, ledge: .05, low: false})); });
}
export {frame, hand};
