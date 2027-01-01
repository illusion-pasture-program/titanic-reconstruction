// The stern below the counter: post and sole, rudder, bossings, three screws,
// bilge keels; then the names on bow and stern and the side lights in the shell.
//
// Sizes and where each comes from: crew/briefs/stern.md. The shell itself is
// the architect's. He leaves a square open in it, x 0 to 6, and the stern frame
// here fills that square round the opening for the centre screw.
import {place, mix, clamp, smooth, unit, sub, add, mul, dot, cross} from './core.mjs';
import {plan, knuckleAt, SOLE_FOOT} from './plan.mjs';
import {both, mirror} from './front.mjs';
import {shellNet, STEM_BAR} from './hull.mjs'; // each reads the other, so only inside functions
import {faceAt} from './structure/plates.mjs';
import {foot} from './plating.mjs';
import {AFT} from './structure/sizes.mjs';
import {PLATE, lightOf} from './structure/lights.mjs';
import {seaForms, uncut} from './props/_side-light-sea.mjs';
import {half, outward, aftEnd, foreEnd, keelAt, blockLetter} from './sheets.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), TAU = 2 * Math.PI, FOUL = 10.75;
const SB = 'The Shipbuilder 1911, p0216', T57 = 'H1557, Titanic, May 1911', O13 = 'H1513, Olympic in dock, April 1911';

// --- what turns ------------------------------------------------------------
export const AXIS = -.30, HARD_OVER = 40;
export const WING = {x: 9.21, y: 5.944, z: 3.76, diameter: 7.163, blades: 3, pitch: 10.668, area: 14.864};
export const CENTRE = {x: 2.70, y: 0, z: 3.77, diameter: 5.182, blades: 3, pitch: 4.42, area: 11.148};
// Olympic's of 1911, the other reading. centreScrew(g, 4) draws it.
export const CENTRE_FOUR = {...CENTRE, diameter: 5.029, blades: 4, area: 11.148};
// Axes for whoever sets them going. `hand` 1: clockwise from astern going ahead.
export const TURNS = [
  {part: 'hull/screw-starboard', at: [WING.x, -WING.y, WING.z], axis: [1, 0, 0], hand: 1},
  {part: 'hull/screw-port', at: [WING.x, WING.y, WING.z], axis: [1, 0, 0], hand: -1},
  {part: 'hull/screw-centre', at: [CENTRE.x, 0, CENTRE.z], axis: [1, 0, 0], hand: 1},
  {part: 'hull/rudder', at: [AXIS, 0, 0], axis: [0, 0, 1], limit: HARD_OVER},
];
// The centre shaft from the screw to the bearing `machinery` has at x 72.4.
export const centreLine = x => mix(CENTRE.z, 4.414, (x - CENTRE.x) / (72.393 - CENTRE.x));

// --- tools -----------------------------------------------------------------
// A loft that finds out for itself which way is out. `out` gives a direction
// that leaves the body at a point.
function skin(g, rows, out, opt = {}) {
  let s = 0; const C = rows[0].length;
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < C; j++) { const p = rows[i][j]; s += dot(cross(sub(rows[i][j + 1], p), sub(rows[i + 1][j], p)), out(p)); }
  g.loft(rows, {uv: (i, j) => { const p = rows[Math.min(i, rows.length - 1)][j % C]; return [p[0] + p[1], p[2]]; }, ...opt, flip: s < 0});
}
const fan = (g, ring, n) => {
  const c = mul(ring.reduce(add, [0, 0, 0]), 1 / ring.length), m = g.vertex(c, n, [c[0] + c[1], c[2]]), v = ring.map(p => g.vertex(p, n, [p[0] + p[1], p[2]]));
  v.forEach((a, i) => { const j = (i + 1) % v.length, front = dot(cross(sub(ring[i], c), sub(ring[j], c)), n) > 0; if (front) g.tri(m, a, v[j]); else g.tri(m, v[j], a); });
};
// An upright body on a plan [[x, y], ...], with a small bevel.
function prism(g, ring, z0, z1, e = .02) {
  const c = ring.reduce(([a, b], p) => [a + p[0] / ring.length, b + p[1] / ring.length], [0, 0]), low = typeof z0 === 'function' ? z0 : () => z0;
  const inset = ([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]); return [mix(x, c[0], e / d), mix(y, c[1], e / d)]; }, at = (f, h) => ring.map(p => { const q = f(p); return [q[0], q[1], h(q)]; });
  const rows = [at(inset, ([x]) => low(x)), at(p => p, ([x]) => low(x) + e), at(p => p, () => z1 - e), at(inset, () => z1)];
  skin(g, rows, p => [p[0] - c[0], p[1] - c[1], 0], {closeU: true, creaseRow: [1, 2]});
  fan(g, rows[0], [0, 0, -1]); fan(g, rows[3], [0, 0, 1]);
}
// Turned about a line along x: [[radius, x], ...].
const turned = (g, pts, n = 28, crease = []) => skin(g, pts.map(([r, x]) => range(0, TAU, n).slice(0, -1).map(q => [x, r * Math.cos(q), r * Math.sin(q)])), p => [0, p[1], p[2]], {closeU: true, creaseRow: crease});
const bezier = (a, b, c, d, n) => range(0, 1, n).map(t => { const u = 1 - t; return a.map((_, k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
// n steps along a broken line; its corners stay corners.
function along(pts, n) {
  const l = pts.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - pts[i][k]))), all = l.reduce((a, b) => a + b, 0), k = l.map(v => Math.max(1, Math.round(v / all * n)));
  while (k.reduce((a, b) => a + b, 0) !== n) { const d = Math.sign(n - k.reduce((a, b) => a + b, 0)); k[k.indexOf(Math.max(...k))] += d; }
  return [pts[0], ...k.flatMap((m, i) => range(0, 1, m).slice(1).map(t => pts[i].map((v, q) => mix(v, pts[i + 1][q], t))))];
}
const joined = parts => parts.flatMap(p => p.slice(0, -1));

// Something small, drawn about its own place and set down there: whole from close
// by, and in a plain form from `far` metres on (`near`: a fuller one up to there).
function small(s, id, at, label, material, draws, dist, turn = 0) {
  if (!s.kinds?.byId.has('kind/' + id)) {
    const say = {label, material, evidence: 'As its part', status: 'photograph'}, kind = n => s.kinds.byId.get('kind/' + n);
    s.kind(id, say, draws.plain); const k = kind(id), size = Math.hypot(...k.hi.map((v, i) => v - k.lo[i]));
    for (const w of ['near', 'far']) if (draws[w]) { s.kind(`${id}-${w}`, {...say, label: `${label}, ${w} form`}, draws[w]); (k.forms ??= {})[w] = {kind: `${id}-${w}`, px: +(size * 935.3 / dist[w]).toFixed(1)}; }
  }
  s.put(id, ...at, turn);
}
// The same on both sides: `draw(g)` draws to starboard in the axes of the ship.
function paired(s, id, at, label, material, draws, dist) {
  for (const k of [-1, 1]) { const o = [at[0], k * Math.abs(at[1]), at[2]], own = f => f && (g => g.at(place(-o[0], -o[1], -o[2]), () => k < 0 ? f(g) : g.at(mirror, () => f(g)))); small(s, `${id}-${k < 0 ? 'starboard' : 'port'}`, o, label, material, {plain: own(draws.plain), near: own(draws.near), far: own(draws.far)}, dist); }
}

// The after shell as it is drawn, starboard side, x under 12, in flat triangles.
let faces = null;
function plating() {
  if (faces) return faces; const xs = shellNet.xs.filter(x => x < 12.5), R = xs.map(x => shellNet.rows(x)), P = R[0].map((_, i) => xs.map((x, j) => shellNet.at(x, R[j][i])));
  faces = []; for (let i = 1; i < P.length; i++) for (let j = 1; j < xs.length; j++) for (const T of [[P[i - 1][j - 1], P[i - 1][j], P[i][j]], [P[i - 1][j - 1], P[i][j], P[i][j - 1]]]) if (Math.hypot(...cross(sub(T[1], T[0]), sub(T[2], T[0]))) > 1e-7) faces.push(T);
  return faces;
}
// First point of it met along axis `k` (0 going forward, 2 going up) from the two other places.
// The aftermost column of the shell's net where it leaves the post: `low` its last place with
// breadth at x 0, `up` the first that has closed on the middle line.
export function flatOfTrunk() {
  const x = shellNet.xs[0], C = shellNet.rows(x).map(z => shellNet.at(x, z)), i = C.findIndex(p => p[0] < -.05); return {down: C[i - 2], low: C[i - 1], up: C[i]};
}
function meets(k, u, v) {
  const [a, b] = [0, 1, 2].filter(i => i !== k); let best = null;
  for (const [A, B, C] of plating()) {
    const d = (B[a] - A[a]) * (C[b] - A[b]) - (C[a] - A[a]) * (B[b] - A[b]); if (Math.abs(d) < 1e-9) continue;
    const s = ((u - A[a]) * (C[b] - A[b]) - (C[a] - A[a]) * (v - A[b])) / d, t = ((B[a] - A[a]) * (v - A[b]) - (u - A[a]) * (B[b] - A[b])) / d; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
    const w = A[k] + s * (B[k] - A[k]) + t * (C[k] - A[k]); if (best === null || w < best) best = w;
  }
  return best;
}

export function under(s, {colour}) {
  frame(s, colour); rudder(s); bossings(s); screws(s); keels(s); eyes(s); openings(s); counter(s);
}

// Eye plates under the counter, from which rudder and screws are handled in dock.
function eyes(s) {
  s.part({id: 'hull/eye-plates', name: 'Eye plates under the counter', parent: 'hull/black', material: 'black', evidence: `H1568, st0113 and st0395 (Titanic) for the places from x 7 aft; ${O13} for those forward; st0039 and The Shipbuilder 1911, Fig. 35, for the form`, status: 'photograph', note: 'A thin tongue with one hole, .10 wide and .25 deep, on a flat pad. The four places by the rudder are read on her own prints.'}, g => {
    // Places on the shell. The first stands on the lap of its strake.
    [[1.79, 18.98], [6.91, 17.51], [8.56, 16.92], [12.53, 15.18], [2.73, 17.54], [-.60, 18.40], [-2.48, 18.80]].forEach(([x, z], i) => { const y = -half(x, z), n = outward(x, z), a = Math.atan2(n[1], n[0]); paired(g, 'eye-plate-' + (i + 1), [x, y, z], 'Eye plate', 'black', {far: k => k.at(place(x, y, z, a), () => k.box([.01, -.03, -.25], [.11, .03, .02], {step: 1})), plain: k => {
      // The pad follows the plating; the tongue hangs plumb from it, square to the side.
      const X = unit(cross([0, 0, 1], n)), Z = cross(X, n).map(v => -v), Y = mul(n, -1);
      k.at({X, Y, Z, o: [x, y, z], flip: dot(cross(X, Y), Z) < 0}, () => { k.box([-.13, -.024, -.10], [.13, .02, .10], {bevel: .008, step: 1}); });
      const tongue = [[-.05, .10], [.11, .10], [.11, -.17], ...range(0, -Math.PI, 8).slice(1, -1).map(q => [.06 + .05 * Math.cos(q), -.20 + .05 * Math.sin(q)]), [.01, -.17]];
      k.at(place(x, y, z, a), () => { for (const d of [-1, 1]) { fan(k, tongue.map(([u, v]) => [u, d * .02, v]), [0, d, 0]); k.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, d, 0], o: [.06, d * .0205, -.185], flip: d > 0}, () => { k.mat('dark'); fan(k, range(0, TAU, 8).slice(0, -1).map(q => [.024 * Math.cos(q), .024 * Math.sin(q), 0]), [0, 0, 1]); k.mat('black'); }); } skin(k, [tongue.map(([u, v]) => [u, -.02, v]), tongue.map(([u, v]) => [u, .02, v])], p => [p[0] - .05, 0, p[2] + .06], {closeU: true}); });
    }}, {far: 28}); });
  });
}

// Two round openings a side in the black of the counter, as wide as a side light, with a
// lip that shines below: five prints of Titanic and st0039. No drawing names them; they
// open under the poop, by the bollards of its fairleads. Dark within.
export const OPENINGS = [[1.66, 21.85], [-5.13, 21.61]];
function openings(s) {
  s.part({id: 'hull/counter-openings', name: 'Round openings in the counter', parent: 'hull/black', material: 'black', evidence: 'st0113, st0395, H1558, st0158, H1568 (Titanic); st0039; The Shipbuilder 1911, Fig. 35', status: 'photograph', note: 'Place within .1 of five prints, .33 m wide. What they serve is not known.'}, g => OPENINGS.forEach(([x, z], i) => {
    const w = meets(1, x, z), n = outward(x, z), X = unit(cross([0, 0, 1], n)), Z = cross(n, X), set = draw => k => k.at({X, Y: mul(n, -1), Z, o: [x, w, z], flip: dot(cross(X, mul(n, -1)), Z) < 0}, () => draw(k)), disc = (k, m, d) => { k.mat('dark'); fan(k, range(0, TAU, m).slice(0, -1).map(q => [.165 * Math.cos(q), d, .165 * Math.sin(q)]), [0, -1, 0]); };
    paired(g, 'counter-opening-' + (i + 1), [x, w, z], 'Round opening', 'black', {far: set(k => disc(k, 8, -.02)), plain: set(k => { disc(k, 20, -.014); k.mat('black'); skin(k, [[.158, -.013], [.163, -.03], [.18, -.036], [.196, -.026], [.20, .02]].map(([r, d]) => range(0, TAU, 20).slice(0, -1).map(q => [r * Math.cos(q), d, r * Math.sin(q)])), () => [0, -1, 0], {closeU: true}); })}, {far: 40});
  }));
}

// The plates of the counter abaft x 7, where plates.mjs ends: seams as [x, z], butts
// across them. Read on the port side of H1568 and st0113 and on the starboard side of
// st0395; st0039 has the same scheme and gives the butts between knuckle and paint. The
// upper plate lies over the lower, so an edge looks down and throws a shadow.
export const SEAMS = [
  {id: 'a', at: [[6, 17.29], [3.34, 17.31], [1.6, 17.32], [.6, 17.33]]},
  {id: 'b', at: [[6.6, 17.60], [3.66, 17.67], [1.26, 17.80]]},
  {id: 'c', at: [[7, 18.0], [4.5, 18.03], [2.22, 18.20], [.4, 18.40], [-1.12, 18.60], [-1.9, 18.72]]},
  {id: 'd', at: [[7, 18.70], [4.75, 18.80], [2.06, 19.0], [-.08, 19.22], [-2.2, 19.48], [-4.2, 19.76]]},
  {id: 'e', at: [[5.6, 19.23], [4.44, 19.33], [1.46, 19.58], [-1.6, 19.86], [-4.4, 20.10]]},
  {id: 'f', at: [[5.6, 19.52], [3.94, 19.63], [1.08, 19.91], [-2, 20.18], [-4.8, 20.38]]},
  {id: 'g', at: [[7, 20.97], [6, 21.06], [3.06, 21.24], [1.4, 21.36], [-.05, 21.47]]},
];
// Butts: [x, z] from the lower seam to the upper. Those marked `ring` run round the end.
export const BUTTS = [
  [[2.70, 17.79], [2.95, 18.05], [3.13, 18.12]], [[4.0, 18.30], [3.7, 18.6], [3.47, 18.86]], [[.85, 18.62], [.6, 18.85], [.42, 19.12]], [[-.89, 18.58], [-1.25, 18.65], [-1.6, 18.80]],
  [[-1.09, 19.38], [-1.45, 19.55], [-1.76, 19.83]], [[-3.14, 20.0], [-3.10, 20.25]], [[2.3, 19.53], [2.2, 19.78]], [[5.2, 19.60], [5.1, 19.95], [5.0, 20.2]],
  [[5.55, 21.13], [5.55, 22.28]], [[3.3, 20.45], [3.3, 21.2]], [[1.2, 21.42], [1.2, 22.5]], [[-.05, 20.68], [-.08, 22.55]], [[-1.42, 20.74], [-1.45, 22.6]], [[-2.96, 20.80], [-3.0, 22.66]], [[-4.45, 20.84], [-4.75, 22.72]],
];
// Round the end the butts lie athwart, by breadth: each a curve in a plane that leans aft.
const RINGS = [[-1.92, .0, .95, .22], [-3.05, 0, 1.9, .30], [-5.6, 0, 2.7, .42]], ENDS = [5.1, 2.95]; // none is seen across the names in st0395
export const counterLines = () => {
  const out = SEAMS.map(s => ({id: 'seam-' + s.id, seam: true, line: s.at})).concat(BUTTS.map((b, i) => ({id: 'butt-' + (i + 1), line: b})));
  return out.map(l => { const n = l.line.slice(1).map((p, i) => Math.max(1, Math.ceil(Math.hypot(p[0] - l.line[i][0], p[1] - l.line[i][1]) / .34))); return {...l, line: [l.line[0], ...n.flatMap((m, i) => range(0, 1, m).slice(1).map(t => l.line[i].map((v, q) => mix(v, l.line[i + 1][q], t))))]}; });
};
function counter(s) {
  s.part({id: 'hull/counter-laps', name: 'Laps and butts of the counter', parent: 'hull/black', material: 'black', evidence: 'H1568 and st0113 (port), st0395 (starboard), Titanic; st0039 for the butts over the knuckle', status: 'photograph', note: 'Seams and butts read on her own prints under the knuckle. The upright butts at x 5.55, -.08, -1.42 and -2.96 are read too, the others are spaced as on her sister. Each edge stands .016 proud and dies out in .2 m.'}, g => both(g, k => {
    const on = (x, z, o) => { const w = meets(1, x, z); if (w === null) return null; const n = outward(x, z); return [x + n[0] * o, w + n[1] * o, z + n[2] * o]; };
    // A strip along the edge: the edge itself, and the plate running back into the skin.
    const strip = (P, back, face) => { const rows = [[-.004, 0], [.019, 0], [-.004, .20]].map(([o, d]) => P.map(p => { const q = back(p, d); return on(q[0], q[1], o); })); if (rows.flat().some(p => !p)) return; skin(k, rows.slice(0, 2), face); skin(k, rows.slice(1), p => outward(p[0], p[2])); };
    for (const l of counterLines()) { const P = l.line; if (l.seam) strip(P, (p, d) => [p[0], p[1] + d * .8], () => [0, 0, -1]); else strip(P, (p, d) => [p[0] + d, p[1]], () => [-1, 0, 0]); }
    // Round the end by breadth: the shell met going forward.
    const end = (y, z, o) => { const x = meets(0, -Math.max(y, .003), z); if (x === null) return null; const n = outward(Math.max(x, aftEnd(z) + .1), z); return [x + n[0] * o, -y + n[1] * o * (y > .01 ? 1 : 0), z + n[2] * o]; };
    for (const y of ENDS) { const rows = [[-.004, 0], [.019, 0], [-.004, -.20]].map(([o, d]) => range(20.9, 22.7, 6).map(z => end(Math.max(0, y + d), z, o))); if (rows.flat().every(Boolean)) { skin(k, rows.slice(0, 2), () => [0, -1, 0]); skin(k, rows.slice(1), () => [-1, 0, 0]); } }
    for (const [x0, , wide, bow] of RINGS) { // under the shell, met going up
      const rows = [[-.004, 0], [.019, 0], [-.004, .20]].map(([o, d]) => range(0, wide, 7).map(y => { const x = x0 + bow * (y / wide) ** 2 + d, z = meets(2, x, -Math.max(y, .003)); return z === null ? null : [x, -y, z - o]; })); if (rows.flat().every(Boolean)) { skin(k, rows.slice(0, 2), () => [-1, 0, 0]); skin(k, rows.slice(1), () => [0, 0, -1]); }
    }
  }));
}

// --- stern frame -----------------------------------------------------------
const POST = .14, BOSS = .60, TIP = 3.30, LOW = .60;
// The opening, from the lower corner of the boss's end, up and round.
const N = [6, 9, 12, 30, 10, 10, 12, 9], bz = centreLine(TIP);
const OPENING = joined([
  along([[TIP, bz - BOSS], [TIP, bz + BOSS]], N[0]),
  // The arch from H1568 and st0113 by the joint cameras: a full round head, 7.40 at x 2.5;
  // fore edge 4.25 at z 5.4 and 3.9 at 6.7; after edge .55 at 5.8 and .77 at 6.8. The foot,
  // 1.0, lies over a sole .45 deep (st0039; H1568).
  // Fore edge 4.46: st0113 looks through from abeam and abaft and sees clear water from x 4.32 to .69 of the middle
  // plane, 131 dots, and the lip, .14 to a side, hides as much of it (4.27 stood here with a lip .42 thick: 114 dots).
  bezier([TIP, bz + BOSS], [4.20, 4.42], [4.46, 4.75], [4.46, 5.35], N[1]),
  bezier([4.46, 5.35], [4.46, 6.62], [3.70, 7.40], [2.50, 7.40], N[2]),
  bezier([2.50, 7.40], [1.15, 7.40], [.53, 6.75], [.55, 5.60], N[3]),
  along([[.55, 5.60], [.64, 4.60], [.66, 1.95]], N[4]),
  bezier([.66, 1.95], [.66, 1.30], [1.35, 1.0], [2.50, 1.0], N[5]),
  bezier([2.50, 1.0], [3.60, 1.0], [4.30, 1.40], [4.30, 2.30], N[6]),
  bezier([4.30, 2.30], [4.30, 2.90], [4.12, bz - BOSS - .02], [TIP, bz - BOSS], N[7]),
]);
// Under side of the sole piece, and the line where casting and side meet.
const FOOT = SOLE_FOOT, SOLE = [[.05, 1.0], [.5, .87], [1.2, .80], [2.5, .78], [3.2, .76], [4.75, .60]];
const lineAt = (T, x) => { const i = T.findIndex(p => p[0] >= x); if (i < 0) return T.at(-1)[1]; if (!i) return T[0][1]; const [a, b] = [T[i - 1], T[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
export const opening = OPENING;
// Where the plating laps on the casting.
const LAP = joined([
  along([[4.90, 3.00], [5.02, 3.80], [4.90, 4.60]], N[0]),
  along([[4.90, 4.60], [4.76, 5.10], [4.75, 5.60]], N[1]),
  bezier([4.75, 5.60], [4.75, 6.90], [3.70, 7.72], [2.45, 7.74], N[2]),
  along([[2.45, 7.74], [2.10, 7.56], [1.75, 7.38], [1.40, 7.30], [1.12, 7.345], [.875, 7.46], [.63, 7.64], [.41, 7.86], [.28, 8.0], [.05, 8.0], [.05, 5.60]], N[3]),
  along([[.05, 5.60], [.05, 1.75]], N[4]),
  along([[.05, 1.75], ...SOLE.slice(0, 4)], N[5]),
  along([...SOLE.slice(3, 5), [4.80, .66], [5.00, 2.20]], N[6]),
  along([[5.00, 2.20], [4.90, 3.00]], N[7]),
]);
const EDGE = 6.02, SQUARE = joined([
  along([[EDGE, 3.0], [EDGE, 4.6]], N[0]), along([[EDGE, 4.6], [EDGE, 6]], N[1]), along([[EDGE, 6], [EDGE, 8.02], [2.45, 8.02]], N[2]),
  along([[2.45, 8.02], [.05, 8.02], [.05, 5.60]], N[3]), along([[.05, 5.60], [.05, 1.75]], N[4]), along([[.05, 1.75], ...SOLE.slice(0, 4)], N[5]),
  along([...SOLE.slice(3), [EDGE, .75], [EDGE, 2.2]], N[6]), along([[EDGE, 2.2], [EDGE, 3.0]], N[7]),
]).map((r, i) => LAP[i][0] < .06 ? LAP[i] : r); // along the post nothing laps
// Half the thickness. The hull lines are nought abaft x 5 under the arch,
// where there is no plating, so there they are drawn on from x 5 and 6.
const plate = (x, z) => x >= 5 || z >= 7.5 ? half(x, z) : half(5, z) - (5 - x) * (half(6, z) - half(5, z));
export function thick(x, z) {
  const p = Math.max(POST, plate(x, z)), d = z - centreLine(x), r = bossAt(x); if (x < TIP - .01 || Math.abs(d) >= r + .25) return p;
  const b = Math.sqrt(Math.max(0, r * r - d * d)), k = .16, h = clamp(.5 + (b - p) / (2 * k)), round = mix(p, b, h) + k * h * (1 - h); // the round between boss and frame
  return mix(p, round, smooth(r + .25, r - .05, Math.abs(d)));
}
// The boss swells forward and is lost in the plating by x 8.5.
const bossAt = x => BOSS + .045 * Math.max(0, x - TIP);
const lug = (forward, r = .27) => { // plan of a lug about the pintle; its neck goes to the post, or to the blade
  const k = forward ? 1 : -1, neck = forward ? [-.61, .20] : [.03, POST - .005], arc = range(-105, 105, 14).map(a => { const q = a * Math.PI / 180; return [AXIS + k * r * Math.cos(q), r * Math.sin(q)]; });
  return [[neck[0], -neck[1]], ...arc, [neck[0], neck[1]]];
};
// Height of the joint between a lug of the rudder and the one of the post under it.
export const JOINTS = [12.68, 10.46, 8.24, 6.01, 3.82, 1.50];
const paint = z => z > FOUL ? 'black' : 'antifoul';

// Half-breadth of the shell as it is drawn, x 0 to 6: flat between its stations,
// half a metre apart, and its rows. Where the counter flares it lies up to 3.5 cm
// outside the lines.
function drawn(x, z) {
  if (z <= FOUL) return half(x, z);
  const a = Math.floor(x * 2) / 2, s = (x - a) * 2, A = shellNet.rows(a), B = shellNet.rows(a + .5), h = (X, w) => half(Math.max(X, aftEnd(w)), w);
  let i = 0; while (i < A.length - 2 && mix(A[i + 1], B[i + 1], s) < z) i++;
  // Each square of the shell is two flat triangles, cut from its low after corner to its high fore one.
  const p = h(a, A[i]), q = h(a + .5, B[i + 1]), t = (z - A[i] - s * (B[i] - A[i])) / (B[i + 1] - B[i]);
  if (t <= s) { const b = h(a + .5, B[i]); return p + s * (b - p) + t * (q - b); }
  const d = h(a, A[i + 1]), r = (z - A[i] - s * (B[i + 1] - A[i + 1])) / (A[i + 1] - A[i]); return p + r * (d - p) + s * (q - d);
}
// The plating never thinner than the bar it lies on, without an edge between.
const soften = p => { const h = clamp(.5 + (p - POST) / .1); return mix(POST, p, h) + .05 * h * (1 - h); };
function frame(s, colour) {
  s.part({id: 'hull/stern-frame', name: 'Stern frame', parent: 'hull/bottom', material: 'antifoul', evidence: `${SB}, Fig. 17; ${T57}, by the draught figures on the post; both profiles of NARA 5722336; ${O13}`, status: 'measured'}, g => {
    both(g, k => {
      // The casting is dished: from the lap of the plates it draws in to a lip of its printed 11 in, but at the boss
      // and the sole it keeps its body (Fig. 17; the dark band round the arch in st0113, H1707 and H1708).
      const lip = i => { const p = OPENING[i], body = thick(...p); return mix(body, Math.min(body, 5.5 * .0254), smooth(BOSS + .05, BOSS + .75, Math.abs(p[1] - bz)) * smooth(1.2, 2, p[1])); };
      const dish = (P, i, d) => { const p = OPENING[i], q = LAP[i], u = clamp(Math.hypot(P[0] - p[0], P[1] - p[1]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)), body = thick(...P), in_ = thick(...p) - lip(i); return [P[0], -(body - in_ * (1 - smooth(0, 1, u))) + d, P[1]]; };
      const at = (p, d) => [p[0], -thick(...p) + d, p[1]], to = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), gap = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), near = (p, q, d) => to(p, q, d / Math.max(d, gap(p, q)));
      k.mat('antifoul');
      const row = f => OPENING.map((p, i) => f(p, LAP[i], SQUARE[i], i));
      const side = [row((p, q, r, i) => dish(p, i, .07)), row((p, q, r, i) => dish(near(p, q, .02), i, .022)), row((p, q, r, i) => dish(near(p, q, .07), i, 0)), ...[.3, .6, .85].map(u => row((p, q, r, i) => dish(to(near(p, q, .07), q, u), i, 0))), row((p, q) => at(q, 0))];
      const out = p => [0, p[1], 0];
      skin(k, side, out, {closeU: true});
      // The plating laps over the casting, 14 mm proud.
      const proud = (q, r) => gap(q, r) > .03 ? -.014 : 0;
      skin(k, [row((p, q, r) => at(q, 0)), row((p, q, r) => at(q, proud(q, r))), row((p, q, r) => at(to(q, r, .5), proud(q, r) * .8)), row((p, q, r) => at(r, r[1] > 7.9 && r[0] > .06 && r[0] < 2.1 ? -.022 /* over the sheet that begins at z 8: under it a corner is black */ : -.003))], out, {closeU: true, creaseRow: [1]});
      // Their edge there is one dark line, down from the post at figure 27 in a quarter round to the head of the
      // arch, where it is lost in the lip (st0113, H1557, H1707); it shows as every lap of the side does.
      k.mat('hullGap');
      for (let i = 1, run = []; i <= LAP.length; i++) {
        const j = i % LAP.length, on = i < LAP.length && gap(LAP[j], SQUARE[j]) > .03 && LAP[j][1] > 7.2 && LAP[j][0] < 2.2 && LAP[j][0] > .2;
        if (on) { run.push(j); continue; } if (run.length > 1) skin(k, [run.map(n => at(LAP[n], -.018)), run.map(n => at(near(LAP[n], SQUARE[n], .022), -.018))], out); run = []; // on the plate, for the lip falls away from its edge
      }
      k.mat('antifoul');
      // Round the inside of the opening.
      const turn = OPENING.map((p, i) => { const a = OPENING.at(i - 1), b = OPENING[(i + 1) % OPENING.length]; return [-(b[1] - a[1]), 0, b[0] - a[0]]; }), look = new Map(OPENING.map((p, i) => [p.join(), turn[i]]));
      skin(k, [row(p => [p[0], 0, p[1]]), row((p, q, r, i) => dish(p, i, .07))], p => look.get([p[0], p[2]].join()) ?? [0, 0, 0], {closeU: true, creaseCol: [0, N[0]]});
      // The plating swells over the boss beyond the square.
      skin(k, range(5.5, 9, 7).map(x => range(-1, 1, 12).map(v => { const z = centreLine(x) + v * (bossAt(x) + .26); return [x, -thick(x, z) - .003 + (Math.abs(v) > .99 ? .012 : 0), z]; })), out);
      // After face of the post, and the bare post above the opening.
      const nose = z => [[.05, -POST, z], [.016, -POST + .012, z], [0, -POST + .045, z], [0, 0, z]];
      skin(k, [.98, ...range(1.75, 8, 6)].map(nose), () => [-1, -.3, 0]);
      for (const [a, b, n] of [[8, FOUL, 3], [FOUL, 17.8, 7]]) {
        // The bare bar, and the plating that laps on it and ends in one clean line (H1513).
        k.mat(paint(a + .1)); skin(k, range(a, b, n).map(z => [[.55, -POST, z], ...nose(z)]), () => [-.2, -1, 0]);
        // Its rows lie on the rows of the shell, so that the two run side by side.
        const high = a === FOUL, R = shellNet.rows(1), rowAt = high ? i => mix(R[i >> 1], R[(i >> 1) + 1], i % 2 / 2) : i => mix(a, b, i / 6), last = high ? 15 : 6, zs = range(0, last, last), xs = [.115, .115, .13, .2, .3, .4, .5, .75, 1, 1.25, 1.5, 1.75, 1.99, 2];
        const rows = zs.map(i => xs.map((x, j) => {
          const z = rowAt(i), p = drawn(x, z), h = clamp(.5 + (p - POST) / .1), wide = soften(p), n = outward(Math.max(x, .3), z);
          if (!j) return k.vertex([x, -POST + .01, z], [-1, 0, 0], [x, z]); // the end of the plating, down to the bar
          const lift = high && i === last ? -.02 : [0, .012, .018][j] ?? (j === xs.length - 1 ? -.02 : mix(.018, .012, clamp(x / 2)));
          return k.vertex([x, -wide - lift, z], j ? unit([n[0] * h, mix(-1, n[1], h), n[2] * h]) : [-1, 0, 0], [x, z]);
        }));
        for (let i = 1; i < rows.length; i++) for (let j = 1; j < xs.length; j++) { const [A, B, C, D] = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]]; k.tri(A, B, C); k.tri(A, C, D); }
      }
      // The hole in the counter through which the stock goes up: dark and round, a hand wider than the stock.
      // It lies a finger's breadth under the flat faces of the shell, not under its lines.
      // Broad flat round it (st0039). The net of the shell still has breadth at x 0 where the
      // under side begins and closes only a row higher: between its two last columns lies this flat.
      const {down, low: A, up: B} = flatOfTrunk(), flatZ = x => mix(A[2], B[2], x / B[0]), inFlat = (x, y) => x <= 0 && y <= -A[1] * (1 - x / B[0]);
      k.mat('black'); { const n = unit([-(B[2] - A[2]), 0, B[0]]), t = [[0, 0, A[2]], A, B].map(p => k.vertex(p, n, [p[0], p[1]])); k.tri(...t);
        // The end of the net at x 0 beside the post, up to the flat: open, one saw her far side through it.
        const y0 = -POST + .005, e = [[0, y0, down[2]], [0, Math.min(y0, down[1]), down[2]], A, [0, y0, A[2]]].map(p => k.vertex(p, [-1, 0, 0], [p[1], p[2]])); k.tri(e[0], e[1], e[2]); k.tri(e[0], e[2], e[3]); }
      const roof = (x, y) => (inFlat(x, y) ? flatZ(x) : meets(2, x, -Math.max(y, .002)) ?? A[2]) - .008;
      k.mat('dark'); const hole = [.27, .32, .37, .42].map((r, i) => range(0, Math.PI, 20).map(q => { const x = Math.min(AXIS + (r + i * .05 * Math.max(0, -Math.cos(q))) * Math.cos(q), 0) /* the post stands before it; behind it a narrow crescent shows */, y = r * Math.sin(q); return [x, -y, roof(x, y)]; }));
      // Its normals look outward and not down: from the water one sees it at a grazing angle,
      // and a level disc there shone white with the sea (h1558#20).
      const rim = hole.map(R => R.map((p, j) => { const q = j * Math.PI / 20; return k.vertex(p, unit([Math.cos(q), -Math.sin(q), -.5]), [p[0], p[1]]); }));
      for (let i = 1; i < rim.length; i++) for (let j = 1; j <= 20; j++) { k.tri(rim[i - 1][j - 1], rim[i][j], rim[i][j - 1]); k.tri(rim[i - 1][j - 1], rim[i - 1][j], rim[i][j]); }
      // Sole piece: from the foot of the opening round under the keel.
      k.mat('antifoul');
      const foot = x => mix(lineAt(FOOT, x), keelAt(x) - .015, smooth(3.6, 5.2, x)), sole = [.05, .3, .5, .82, 1.2, 1.8, 2.5, 3.2, 3.85, 4.43, 4.75, 5.4, EDGE];
      skin(k, sole.map(x => { const top = x <= 4.75 ? lineAt(SOLE, x) : Math.max(LOW, keelAt(x) + .03, foot(x) + .03), w = thick(x, top) + .002; return range(0, 90, 5).map(a => { const q = a * Math.PI / 180; return [x, -w * Math.cos(q) ** .6, top - (top - foot(x)) * Math.sin(q)]; }); }), p => [0, p[1], p[2] - 1]);
    });
    // Rivets of the palm that takes the forward half of the frame.
    const palm = each => { for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) each(4.80 + j * .17 + (i % 2) * .085, 1.75 + i * .15); };
    const rivet = (k, x, z, r, m) => { const n = outward(x, z), c = [x, -thick(x, z) - .014, z], u = unit([-n[1], n[0], 0]), v = cross(n, u), rim = range(0, TAU, m).slice(0, -1).map(q => add(c, add(mul(u, r * Math.cos(q)), mul(v, r * Math.sin(q))))); if (m < 5) return void fan(k, rim.map(p => add(p, mul(n, .01))), n); const o = k.vertex(add(c, mul(n, r * .55)), n, [x, z]), V = rim.map(p => k.vertex(p, unit(add(n, mul(unit(sub(p, c)), .8))), [x, z])); V.forEach((a, i) => { const b = V[(i + 1) % m], up = dot(cross(sub(rim[i], c), sub(rim[(i + 1) % m], c)), n) > 0; if (up) k.tri(o, a, b); else k.tri(o, b, a); }); };
    paired(g, 'frame-rivets', [5.2, thick(5.2, 2.4), 2.4], 'Rivets of the stern frame', 'antifoul', {plain: k => palm((x, z) => rivet(k, x, z, .042, 6)), far: k => k.box([4.8, -thick(5.2, 2.4) + .02, 2.4], [4.81, -thick(5.2, 2.4) + .03, 2.41])}, {far: 45});
    // Lugs on the post, and the heel that carries the lowest pintle.
    const round = q => prism(q, lug(false), -.55, -.012), block = q => prism(q, [[.03, -POST + .005], [AXIS - .10, -.27], [AXIS - .27, 0], [AXIS - .10, .27], [.03, POST - .005]], -.55, -.012, .01);
    for (const j of [...JOINTS.slice(0, -1), 14.887]) small(g, 'post-lug-' + paint(j), [0, 0, j], 'Lug on the stern post', paint(j), {plain: round, far: block}, {far: 35});
    g.mat('antifoul'); prism(g, [[.12, -POST], ...lug(false, .275).slice(1, -1), [.12, POST]], x => mix(.80, 1.08, clamp(-x / .57) ** .8), JOINTS.at(-1) - .012, .03);
    // Stops for the rudder: a cheek on each side of the post at two lugs.
    for (const [z0, z1] of [[14.90, 15.40], [8.26, 8.80]]) for (const k of [-1, 1]) { g.mat(paint(z0)); prism(g, [[-.055, k * .20], [-.03, k * .30], [.12, k * .27], [.16, k * (POST - .01)], [0, k * (POST - .01)]], z0, z1, .012); }
  });
  s.part({id: 'hull/stern-frame-zinc', name: 'Zinc on the stern post', parent: 'hull/stern-frame', material: 'store/zinc~4', evidence: `${T57}; ${O13}; modelbook b042_f1. Zincs guard the steel against the bronze`, status: 'photograph'}, g => {
    const draw = far => k => {
    const edge = z => { const i = OPENING.findIndex((p, n) => n > N[0] + N[1] + N[2] && p[0] < 2 && p[1] <= z); if (i < 1) return .66; const a = OPENING[i - 1], b = OPENING[i]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])); };
    const top = 6.84, low = x => 1.52 + .24 * x / .66, w = POST + .012;
    skin(k, range(0, 1, far ? 4 : 12).map(v => { const z = mix(low(.3), top, v), e = edge(clamp(z, 1.8, top)) + .012; return [[-.010, 0, mix(low(0), top, v)], [-.010, -w + .04, mix(low(0), top, v)], [.03, -w, mix(low(0), top, v)], ...range(.03, e - .03, far ? 1 : 3).slice(1).map(x => [x, -w, mix(low(x), top, v)]), [e, -w + .04, mix(low(e), top, v)], [e, 0, mix(low(e), top, v)]]; }), p => [p[0] - .3, p[1] * 3, 0]);
    k.box([.38, -POST - .016, 6.87], [.80, -POST, 7.44], {bevel: far ? 0 : .004, step: 1}); if (!far) for (const x of [.43, .75]) for (const z of [6.94, 7.15, 7.36]) k.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, -POST - .014, z], flip: false}, () => k.turn([[.024, 0], [.022, .014], [.001, .016]], 6));
    };
    paired(g, 'post-zinc', [.3, POST, 4.4], 'Zinc on the stern post', 'store/zinc~4', {plain: draw(false), far: draw(true)}, {far: 35});
  });
  // Draught figures: a foot apart, their feet on the mark, six inches high.
  s.part({id: 'hull/draught-aft', name: 'Draught figures on the stern post', parent: 'hull/stern-frame', material: 'white', evidence: `${T57}: 18 to 36 can be read on her post; ${O13} shows up to 40`, status: 'photograph', note: 'Under 18 and over 36 the row is carried on'}, g => {
    const Z = 8.2, face = (a, z, n) => z > 7.4 ? soften(drawn(a, z)) + .021 : Math.max(n < 23 ? POST + .013 : POST, half(a, z)) + .004;
    for (const k of [-1, 1]) {
      const all = draw => q => q.at(place(-.27, -k * POST, -Z), () => { for (let n = 14; n <= 40; n++) draw(q, n); });
      small(g, 'draught-aft-' + (k < 0 ? 'starboard' : 'port'), [.27, k * POST, Z], 'Draught figures', 'white', {
        plain: all((q, n) => { const t = String(n), w = t.length * .085; [...t].forEach((c, i) => stroke(q, c, (u, v) => { const a = .27 + k * (w / 2 - i * .095 - u * .125), z = n * .3048 + v * .1524; return [[a, k * face(a, z, n), z], [0, k, 0]]; }, .27)); }), // strokes .034: strong squares of .14 by .16 in st0395 and st0113
        // Far off one stroke for each, with as much paint in it.
        far: all((q, n) => { const z = n * .3048, y = k * (face(.27, z + .07, n) + .003), P = [[.215, y, z], [.325, y, z], [.325, y, z + .15], [.215, y, z + .15]]; fan(q, P, [0, k, 0]); }),
      }, {far: 32});
    }
  });
}
const DIGITS = {0: [[0, .15], [0, .85], [.12, 1], [.38, 1], [.5, .85], [.5, .15], [.38, 0], [.12, 0], [0, .15]], 1: [[.25, 0], [.25, 1], [.1, .85]], 2: [[0, .82], [.12, 1], [.38, 1], [.5, .82], [.5, .62], [0, 0], [.5, 0]], 3: [[0, .85], [.12, 1], [.38, 1], [.5, .85], [.5, .65], [.3, .52], [.5, .38], [.5, .15], [.38, 0], [.12, 0], [0, .15]], 4: [[.4, 0], [.4, 1], [0, .3], [.52, .3]], 5: [[.48, 1], [.04, 1], [.02, .55], [.36, .6], [.5, .45], [.5, .15], [.36, 0], [.12, 0], [0, .14]], 6: [[.48, .86], [.36, 1], [.12, 1], [0, .82], [0, .14], [.12, 0], [.38, 0], [.5, .14], [.5, .42], [.38, .56], [.12, .56], [0, .42]], 7: [[0, 1], [.5, 1], [.18, 0]], 8: [[.14, .53], [0, .7], [0, .86], [.12, 1], [.38, 1], [.5, .86], [.5, .7], [.36, .53], [.14, .53], [0, .36], [0, .14], [.12, 0], [.38, 0], [.5, .14], [.5, .36], [.36, .53]], 9: [[.02, .14], [.14, 0], [.38, 0], [.5, .16], [.5, .86], [.38, 1], [.12, 1], [0, .86], [0, .58], [.12, .44], [.38, .44], [.5, .58]]};
function stroke(g, c, put, weight = .13) {
  const L = DIGITS[c];
  for (let i = 1; i < L.length; i++) {
    const [p, q] = [L[i - 1], L[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * weight / 2, (q[0] - p[0]) / l * weight / 2], e = [(q[0] - p[0]) / l * weight * .3, (q[1] - p[1]) / l * weight * .3];
    const Q = [[p[0] - n[0] - e[0], p[1] - n[1] - e[1]], [q[0] - n[0] + e[0], q[1] - n[1] + e[1]], [q[0] + n[0] + e[0], q[1] + n[1] + e[1]], [p[0] + n[0] - e[0], p[1] + n[1] - e[1]]].map(([u, w]) => put(u, w)), v = Q.map(([p, n]) => g.vertex(p, n, [0, 0]));
    if (dot(cross(sub(Q[1][0], Q[0][0]), sub(Q[3][0], Q[0][0])), Q[0][1]) > 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); }
  }
}

// --- rudder ----------------------------------------------------------------
const outline = plan.rudder.outline.filter(([x, z]) => x < -.31 && z > 1.15).sort((a, b) => a[1] - b[1]);
// Over the topmost coupling the after edge as H1568 and st0113 have it, by the joint cameras:
// it leaves the trunk at once and runs aft in one long curve. NARA's small profile, which
// stood here, has it plumb first and then bent, .3 farther forward at z 15.7.
const EDGE_UP = [[13.36, -2.58], [14.34, -2.05], [15.0, -1.72], [15.7, -1.35], [16.3, -1.10], [16.9, -.90], [17.4, -.74], [17.75, -.62], [18.6, -.60]];
export const tail = z => { if (z > EDGE_UP[0][0]) return table(EDGE_UP)(z); const drawnEdge = plain(z), read = EDGE_UP[0][1] - plain(EDGE_UP[0][0]); return drawnEdge + read * smooth(11.6, EDGE_UP[0][0], z); };
const plain = z => { const i = outline.findIndex(p => p[1] > z); if (i < 0) return outline.at(-1)[0]; if (!i) return outline[0][0]; const [a, b] = [outline[i - 1], outline[i]]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); };
const FORE = -.585, RIBS = [13.17, 10.95, 8.74, 6.49, 3.83], HEAD = 14.89, TOE = 1.29;
const STOCK = .2985;
export const RUDDER = {fore: FORE, ribs: RIBS, head: HEAD, stock: STOCK, toe: TOE, axis: AXIS}; // for structure/stern.mjs
// Two objects that turn as one, ship/props/rudder.mjs: the red blade, and the black
// head under the counter, where it is dark. A thing set down takes its light from one
// place, so in one piece the head stood too bright. Drawn in the axes of the ship.
function rudder(s) {
  s.part({id: 'hull/rudder', name: 'Rudder', parent: 'hull/bottom', material: 'antifoul', evidence: `${SB}: cast steel in five parts, stock 23 1/2 in, pintles 11 in; outline from the profile of NARA 5722336; ${T57}; ${O13}; modelbook b055_f2`, status: 'measured', note: 'It turns about the pintles, x -.30, to 40 degrees each way. Thickness of the blade from the sections of the modelbook.'}, g => { for (const piece of ['blade', 'head']) g.put('prop/rudder', AXIS, 0, 0, 0, {with: {piece}}); });
  s.part({id: 'hull/rudder-zinc', name: 'Zinc strips on the rudder', parent: 'hull/rudder', material: 'store/zinc~4', evidence: `${T57}; ${O13}; modelbook b055_f2`, status: 'photograph', note: 'Drawn with the blade, that they turn with it'});
}
// What the rudder did that night: ship/helm-log.mjs, by which the gear on C deck goes too.
export function drawRudder(g, piece = 'blade', far = false) {
    const head = piece === 'head', here = z => z > FOUL === head, few = (a, b) => far ? b : a;
    const hf = z => mix(.125, .285, smooth(12.6, HEAD, z)), ht = z => mix(.03, .10, smooth(11, HEAD, z));
    // The foot of the edge drawn is at z 1.16; hers stands at 1.29.
    const last = z => tail(z - (TOE - 1.16) * (1 - smooth(TOE, 2.6, z)));
    // From the topmost coupling up the blade stays thick nearly to its after edge and is
    // bevelled there, .20 wide at z 14 and .36 under the counter: the pale strip of every print.
    const bevel = z => mix(.05, .36, smooth(13.4, 16.8, z)), thickAft = z => mix(ht(z), .28, smooth(13.4, 17.2, z));
    const close = (up, b, z) => [...up, [b, 0], ...up.slice().reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [x, y, z]);
    const ring = z => {
      const a = FORE, b = Math.min(last(z), a - .1), f = hf(z), t = Math.min(thickAft(z), f), e = Math.min(bevel(z), (a - b) * .55), wide = x => mix(f, t, clamp((a - x) / (a - b - e || 1)));
      return close([[a, -f + .035], [a - .035, -f], ...[.3, .6, .85].map(u => [mix(a, b + e, u), -wide(mix(a, b + e, u))]), [b + e, -t], [b + .012, -Math.min(t * .6, .045)]], b, z);
    };
    // Over the topmost lug it is the stock with the blade running into it: round before,
    // the blade behind it drawing in until only the round is left, up in the hole.
    const trunk = (z, by = 1) => {
      const R = STOCK * by, b = Math.min(tail(z), AXIS - R - .004), t = Math.min(thickAft(z), R * .94), e = Math.min(bevel(z), (AXIS - b) * .8);
      return close([[AXIS + R, 0], ...[25, 50, 75].map(q => [AXIS + R * Math.cos(q * Math.PI / 180), -R * Math.sin(q * Math.PI / 180)]), [AXIS, -R], [Math.min(b + e, AXIS - .02), -t], [b + .02 + e * .12, -t * .42]], b, z);
    };
    const out = p => [0, p[1], 0], body = (a, b, n) => skin(g, range(a, b, n).map(ring), out, {closeU: true});
    if (!head) { g.mat('antifoul'); const low = few([TOE, 1.32, 1.37, 1.45, 1.55, 1.68, 1.85, 2.1, 2.4, 2.8, 3.3], [TOE, 1.37, 1.55, 1.85, 2.4, 3.3]); skin(g, low.map(ring), out, {closeU: true}); fan(g, ring(TOE), [0, 0, -1]); body(3.3, FOUL, few(12, 5)); }
    else {
      g.mat('black'); body(FOUL, HEAD, few(10, 5)); fan(g, ring(HEAD), [0, 0, 1]);
      // Its fore end stands on the lug, so no plate shows. The head is a dome in the hole.
      const up = few([...range(HEAD, 17.75, 9), 18.1], [HEAD, 16.3, 17.75, 18.1]); skin(g, up.map(z => trunk(z)), p => [p[0] - AXIS, p[1], 0], {closeU: true}); fan(g, trunk(HEAD), [0, 0, -1]);
      const dome = [[18.1, 1], [18.24, .93], [18.33, .72], [18.38, .4]].map(([z, q]) => range(0, TAU, few(16, 8)).slice(0, -1).map(a => [AXIS + STOCK * q * Math.cos(a), STOCK * q * Math.sin(a), z])); skin(g, dome, p => [p[0] - AXIS, p[1], .3], {closeU: true}); fan(g, dome.at(-1), [0, 0, 1]);
    }
    // Far off the flanges are bars and the lugs blocks, of the same outline.
    if (far) {
      for (const z of RIBS.filter(here)) { g.mat(paint(z)); const end = tail(z) - .06, a = FORE - .03, bar = (x, w, h) => [[w * .5, -h], [w, -h + .02], [w, h - .06], [w * .4, h + .03], [-w * .4, h + .03], [-w, h - .06], [-w, -h + .02], [-w * .5, -h]].map(([y, u]) => [x, y, z + u]), rows = [bar(a, .29, .185), bar(end, .12, .125)]; skin(g, rows, p => [0, p[1], (p[2] - z) * 2], {closeU: true, creaseCol: [1, 2, 5, 6]}); fan(g, rows[0], [1, 0, 0]); fan(g, rows[1], [-1, 0, 0]); }
      for (const j of JOINTS.filter(here)) { g.mat(paint(j)); g.at(place(AXIS, 0, j), () => g.turn([[.27, .003], [.27, .50], [.19, .73], [.01, .74]], 6)); }
      if (!head) { g.mat('store/zinc~4'); g.box([-.94, -.148, 2.4], [-.76, .148, 7.72], {step: 6}); }
      return;
    }
    // Couplings of the five castings: a flat band, .37 deep at the post and .25 at the after
    // edge, with a rounded ledge along its upper and lower edge, and a square block that
    // stands .06 out of the edge of the blade (st0113, .04 to .08; Olympic's in st0039 .1; #stern-14).
    for (const z of RIBS.filter(here)) {
      g.mat(paint(z)); const end = tail(z) - .06, a = FORE - .03, W = t => mix(.26, .085, t), H = t => mix(.185, .125, t), ledge = .05;
      // One side of the section, from the blade below up to the blade above: ledge, flat, ledge.
      // Its upper side slopes to the blade: level, it shone in white dots at a grazing angle.
      const half = (w, h) => [[.02, -h], [w + ledge - .012, -h], [w + ledge, -h + .014], [w + ledge, -h + .04], [w + ledge - .014, -h + .054], [w, -h + .062], [w, h - .062], [w + ledge - .014, h - .054], [w + ledge, h - .04], [w + ledge, h - .018], [w + ledge - .02, h], [.02, h + .12]];
      const shape = (x, w, h) => { const S = half(w, h); return [...S.map(([y, u]) => [x, y, z + u]), ...S.slice().reverse().map(([y, u]) => [x, -y, z + u])]; };
      const rows = [0, .5, 1].map(t => shape(mix(a, end + .13, t), W(t), H(t)));
      skin(g, rows, p => [0, p[1], (p[2] - z) * 3], {closeU: true, creaseCol: [0, 1, 5, 6, 10, 11, 12, 13, 17, 18, 22, 23]}); fan(g, rows[0], [1, 0, 0]);
      g.box([end, -W(1) - ledge, z - H(1)], [end + .13, W(1) + ledge, z + H(1)], {bevel: .012, step: 1});
    }
    // Lugs with their pintles: a hexagon head on a washer.
    for (const j of JOINTS.filter(here)) {
      g.mat(paint(j)); prism(g, lug(true), j + .003, j + .50);
      g.at(place(AXIS, 0, j + .50, .26), () => { g.turn([[.235, 0], [.235, .025], [.01, .028]], 20); g.turn([[.215, .02], [.215, .215], [.185, .24], [.01, .245]], 6); });
      g.at(place(AXIS, 0, 0), () => g.turn([[.135, j - .02], [.135, j + .01]], 12));
    }
    // Ears that meet the stops at 40 degrees.
    for (const [z0, z1] of [[14.90, 15.40], [8.26, 8.72]].filter(e => here(e[0]))) for (const k of [-1, 1]) { g.mat(paint(z0)); prism(g, [[84, .24], [84, .36], [104, .36], [118, .24]].map(([a, r]) => [AXIS + r * Math.cos(a * Math.PI / 180), k * r * Math.sin(a * Math.PI / 180)]), z0, z1, .012); }
    if (head) return;
    // Two eyes on the after edge for the emergency tackle, under the coupling (H1568, st0113).
    g.mat('antifoul'); for (const [z, r] of [[10.62, .10], [10.28, .06]]) g.at(place(tail(z) - r * .7, 0, z), () => g.tube(range(0, TAU, 12).map(q => [r * Math.cos(q), r * Math.sin(q), 0]), r * .35, 6));
    // Zinc strips along the fore edge, each on three or four dark bolts (H1557, near): the pale squares
    // below each other on the blade in st0113, .30 apart, are these with their bolts between, not a second
    // row of figures (shell-quarter#12). On the ship in dock in H1707 they are plates .47 broad instead.
    for (const [a, b] of [[7.04, 7.72], [5.20, 6.27], [4.10, 5.16], [2.40, 3.55]]) for (const k of [-1, 1]) {
      const y = k * .119; g.mat('store/zinc~4'); g.box([-.94, Math.min(y, y + k * .03), a], [-.76, Math.max(y, y + k * .03), b], {bevel: .004, step: 2, skip: k > 0 ? '-y' : '+y'}); g.mat('antifoul');
      for (const z of range(a + .08, b - .08, Math.max(2, Math.round((b - a) / .35)))) g.at({X: [k, 0, 0], Y: [0, 0, 1], Z: [0, -k, 0].map(v => -v), o: [-.85, k * .148, z], flip: k < 0 ? false : false}, () => g.turn([[.024, 0], [.021, .012], [.001, .014]], 6));
    }
}

// --- screws ----------------------------------------------------------------
// One blade on a true screw surface. Right-handed, about x, its middle up.
// Flat on the driving side, which looks aft, and round on the back.
export function outlineOf(D, foot) {
  const R = D.diameter / 2, t0 = .56, form = t => t < t0 ? .36 + .64 * Math.sin(Math.PI / 2 * t / t0) ** 1.25 : Math.sqrt(Math.max(0, 1 - ((t - t0) / (1 - t0)) ** 2.15));
  let sum = 0; const n = 400; for (let i = 0; i < n; i++) sum += form((i + .5) / n) / n;
  const most = D.area / D.blades / ((R - foot) * sum);
  return {R, foot, most, chord: r => most * form(clamp((r - foot) / (R - foot)))};
}
// `rake`: how far the middle leans aft for each metre out from the shaft.
function blade(g, D, foot, from, thickRoot, rake = 0, far = false) {
  const {R, chord} = outlineOf(D, foot), us = far ? [0, .25, .5, .7, .84, .93, .98, 1] : [...range(0, .8, 13), ...[.86, .91, .95, .978, .993, 1]], K = far ? 3 : 9;
  const rows = us.map(u => {
    const r = mix(from, R, u), c = Math.max(chord(Math.max(r, foot)), .02), f = Math.atan2(D.pitch, TAU * r), t = Math.min(mix(thickRoot, .03, clamp((r - foot) / (R - foot)) ** .85), c * .5);
    const p = (a, h) => { const x = a * Math.sin(f) + h * Math.cos(f), w = (a * Math.cos(f) - h * Math.sin(f)) / r; return [x - rake * (r - foot), -r * Math.sin(w), r * Math.cos(w)]; };
    const s = range(-1, 1, K).map(v => Math.sin(v * Math.PI / 2)), back = s.map(v => p(v * c / 2, t * (.10 + .90 * (1 - v * v)))), face = s.slice(1, -1).reverse().map(v => p(v * c / 2, 0));
    return [...back, ...face];
  });
  skin(g, rows, q => { const r = Math.hypot(q[1], q[2]), w = Math.atan2(-q[1], q[2]), f = Math.atan2(D.pitch, TAU * r); return [q[0] + rake * (r - foot) - w * r * Math.tan(f) > .001 ? 1 : -1, 0, 0]; }, {closeU: true});
}
const spun = a => ({X: [1, 0, 0], Y: [0, Math.cos(a), Math.sin(a)], Z: [0, -Math.sin(a), Math.cos(a)], o: [0, 0, 0], flip: false});

export function wingScrew(g, far = false) {
  const D = WING;
  if (far) { turned(g, [[.70, .96], [.91, .35], [.90, -.28], [.77, -.74], [.58, -1.40], [.24, -2.08], [.01, -2.31]], 10); for (let b = 0; b < D.blades; b++) g.at(spun(b / D.blades * TAU), () => blade(g, D, .97, .80, .30, .30, true)); return; }
  turned(g, [[.70, .96], [.80, .90], [.875, .62], [.915, .30], [.92, .02], [.90, -.28], [.84, -.55], [.76, -.74]]);
  // Cone, with the flat for the key at its point.
  turned(g, [[.77, -.74], [.765, -.80], [.70, -1.05], [.58, -1.40], [.42, -1.75], [.24, -2.08], [.09, -2.27], [.06, -2.30], [.004, -2.31]], 28, [1]);
  for (let b = 0; b < D.blades; b++) g.at(spun(b / D.blades * TAU), () => {
    blade(g, D, .97, .90, .30, .30);
    const f = Math.atan2(D.pitch, TAU * 1.0), X = [Math.sin(f), -Math.cos(f), 0], Y = cross([0, 0, 1], X);
    g.at({X, Y, Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => {
      g.turn([[.50, .70], [.50, .90], [.475, .93], [.30, .955], [.02, .96]], 26);
      for (const k of [-1, 1]) for (const a of range(42, 138, 4)) { const q = k * a * Math.PI / 180; g.at(place(.405 * Math.cos(q), .405 * Math.sin(q), .925, q), () => g.turn([[.062, 0], [.062, .06], [.05, .07], [.03, .072], [.03, .095], [.004, .1]], 6)); }
    });
  });
}
export function centreScrew(g, blades = 3, far = false) {
  const D = blades === 4 ? CENTRE_FOUR : CENTRE;
  if (far) { turned(g, [[.50, .57], [.60, .40], [.525, -.47], [.37, -1.12], [.01, -1.75]], 9); for (let b = 0; b < D.blades; b++) g.at(spun(b / D.blades * TAU), () => blade(g, D, .60, .50, .24, 0, true)); return; }
  turned(g, [[.50, .57], [.595, .55], [.60, .40], [.585, 0], [.555, -.30], [.52, -.47]]);
  turned(g, [[.525, -.47], [.52, -.53], [.47, -.80], [.37, -1.12], [.23, -1.45], [.09, -1.69], [.05, -1.74], [.004, -1.75]], 28, [1]);
  for (let b = 0; b < D.blades; b++) g.at(spun(b / D.blades * TAU), () => blade(g, D, .60, .50, .24));
}
function screws(s) {
  const book = 'Engineering notebook of Harland and Wolff, given by M. Chirnside and S. Halpern 2021 and 2022: blades, diameter, pitch and area';
  s.part({id: 'hull/screws', name: 'Three screws', parent: 'hull/bottom', material: 'store/bronze-propeller', evidence: book, status: 'maker'});
  const wing = {material: 'store/bronze-propeller', parent: 'hull/screws', evidence: `${book}. Form of blades, flanges and cone: ${O13} and Olympic from astern in dock`, status: 'sister', ship: 'Olympic', note: 'Numbers are Titanic’s own, the form is her sister’s.'};
  s.part({id: 'hull/screw-starboard', name: 'Starboard screw', ...wing}, g => g.put('prop/screw-starboard', WING.x, -WING.y, WING.z));
  s.part({id: 'hull/screw-port', name: 'Port screw', ...wing}, g => g.put('prop/screw-port', WING.x, WING.y, WING.z));
  s.part({id: 'hull/screw-centre', name: 'Centre screw', ...wing, evidence: `${book}. Three blades also in the photograph of February 1912 of a screw on the barge beside her`, note: 'Researchers do not agree: older books give four blades, as Olympic had in 1911. No picture shows Titanic’s in place. Number and size are the maker’s, the outline follows Olympic.'}, g => g.put('prop/screw-centre', CENTRE.x, 0, CENTRE.z));
}
// The four things that turn, as they stand at rest, each about its own axis:
// ship/props/screw-*.mjs and rudder.mjs. Kept here with their sizes.
export const drawTurning = {
  'screw-starboard': (g, far) => g.at(spun(.30), () => wingScrew(g, far)),
  'screw-port': (g, far) => g.at(place(0, 0, 0, 0, {mirror: true}), () => g.at(spun(-.14), () => wingScrew(g, far))),
  'screw-centre': (g, far) => g.at(spun(.42), () => centreScrew(g, CENTRE.blades, far)),
  rudder: (g, far, piece) => g.at(place(-AXIS, 0, 0), () => drawRudder(g, piece, far)),
};

// --- bossings --------------------------------------------------------------
const END = 10.20, SINK = 36.6;
const shaft = x => [mix(5.944, 5.011, (x - 9.21) / 82.62), mix(3.76, 3.685, (x - 9.21) / 82.62)];
const BR = x => mix(.737, .80, smooth(END, 20, x));
// A smooth line through readings, without waves between them (Fritsch and Carlson).
function table(rows) {
  const d = rows.slice(1).map((r, i) => (r[1] - rows[i][1]) / (r[0] - rows[i][0])), m = rows.map((_, i) => !i ? d[0] : i === d.length ? d.at(-1) : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { let i = rows.findIndex(r => r[0] > x); if (i < 0) return rows.at(-1)[1]; if (!i) return rows[0][1]; const [a, b] = [rows[i - 1], rows[i]], h = b[0] - a[0], t = (x - a[0]) / h, u = 1 - t; return a[1] * (1 + 2 * t) * u * u + b[1] * t * t * (3 - 2 * t) + h * t * u * (m[i - 1] * u - m[i] * t); };
}
// The after tip of the web: x 10.7, z 6.55 (st0039, by its camera; Fig. 20 has the same
// form). H1513 had been read 1.4 farther aft and .4 lower, on a rounded lip.
const KNOB = 10.7;
// Upper root, x 11.7 to 30: the upper edge of the bright round in st0113, 27 places, spread .02
// (crew/tools/bossing-root.py and .mjs). It lay up to .39 lower here, by the body plan and H1513,
// and a wedge of dark plate stood open between it and the lap of M that runs close over it.
export const upperRoot = table([[10.6, 6.66], [11.2, 6.72], [11.7, 6.71], [12.9, 6.61], [14.2, 6.49], [15.5, 6.38], [17.45, 6.20], [19.4, 6.03], [21.5, 5.83], [23.6, 5.63], [25.9, 5.37], [28.4, 5.07], [30.1, 4.84], [33, 4.49], [SINK, 4.2]]);
const lowerRoot = table([[10.6, 5.75], [11.2, 5.30], [12, 4.80], [15, 4.00], [19, 3.35], [24, 2.98], [29, 2.95], [33, 3.05], [SINK, 3.3]]);
const shellAt = (x, z) => [-half(x, z), z];
// Where a line from a point touches the barrel, on its upper or lower side.
function touch(T, x, up) { const [y, z] = shaft(x), c = [-y, z], r = BR(x), d = [T[0] - c[0], T[1] - c[1]], l = Math.hypot(...d), a = Math.atan2(d[1], d[0]), b = Math.acos(clamp(r / l, -1, 1)), q = up ? a + b : a - b; return [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)]; }
// The top swells out of the shell in a broad soft round that takes the light all along (H1707,
// H1708, st0113, st0039; shell-quarter#10, white-stern#23): nearly level for `SHOULDER` from the side,
// then over into the flat of the web. A straight web with a flick up at its root stood here, a sharp edge
// to look at. The round, about 25 dots of H1707 where the boss is 80 to the metre, dies out forward.
const SHOULDER = x => .52 * (1 - .7 * smooth(18, 32, x));
const upper = (x, s) => {
  const T = shellAt(x, upperRoot(x) + .06), b = SHOULDER(x), E = [T[0] - b, T[1] - .03], P = touch(E, x, true), l = Math.hypot(E[0] - P[0], E[1] - P[1]), A = [mix(E[0], P[0], Math.min(.6, 1.1 * b / l)), mix(E[1], P[1], Math.min(.6, 1.1 * b / l))];
  if (s < .55) return [mix(P[0], A[0], s / .55), mix(P[1], A[1], s / .55)];
  const t = (s - .55) / .45, u = 1 - t; return [0, 1].map(k => u * u * A[k] + 2 * u * t * E[k] + t * t * T[k]);
};
const lowerFull = (x, s) => {
  const B = shellAt(x, lowerRoot(x)), M = shellAt(x, mix(lowerRoot(x), upperRoot(x), .45)), P = touch(M, x, false), d = [M[0] - P[0], M[1] - P[1]], c1 = [P[0] + d[0] * .55, P[1] + d[1] * .55], c2 = [mix(B[0], P[0], .10), B[1] + (M[1] - B[1]) * .75], u = 1 - s;
  return [0, 1].map(k => u * u * u * P[k] + 3 * u * u * s * c1[k] + 3 * u * s * s * c2[k] + s * s * s * B[k]);
};
// After edge of the web: one straight slant from the end of the boss to the tip.
const afterEdge = s => { const z = q => upper(KNOB, q)[1]; return mix(END + .10, KNOB, clamp((z(s) - z(0)) / (z(1) - z(0)), 0, 1)); };
function bossings(s) {
  s.part({id: 'hull/bossings', name: 'Shaft bossings', parent: 'hull/bottom', material: 'antifoul', evidence: `${SB}: 4 ft 10 in across, Fig. 20; body plan; upper root and knob read from ${O13}`, status: 'measured', note: 'The hollow of the underside is inferred between body plan and H1512.'}, g => { let laps = null; both(g, k => {
    // Its root goes .06 into the shell: the drawn plates lie up to .014 within the lines (measured
    // on the net, 24 December), and a gap showed there. At .13 it stood out inside the ship.
    const keep = ([x, y, z], root = 0) => [x, mix(Math.min(y, .03 - half(x, z)), .06 - half(x, z), root), z], S = [0, .12, .25, .4, .55, .7, .8, .88, .95, 1], sunk = q => smooth(.88, 1, q), stations = [0, .25, .6, 1.1, 1.8, 2.7, 3.8, 5.2, 7, 9, 11.2, 13.6, 16, 18.4, 20.8, 22.8, 24.6, SINK - END];
    const xa = (d, q) => END + d + (afterEdge(q) - END) * (1 - smooth(0, 3.8, d));
    const top = stations.map(d => S.map(q => { const x = xa(d, q); return keep([x, ...upper(x, q)], sunk(q)); }));
    const web = d => mix(.26, 1, smooth(0, 2.7, d)), low = stations.map((d, i) => S.map((q, j) => { const x = xa(d, q), L = lowerFull(x, q), T = top[i][j], thin = [T[1] + .5 * .26 * (1 - q), T[2] - .34 - .12 * q ** 4], t = web(d); return keep([x, mix(thin[0], L[0], t), mix(thin[1], L[1], t)], sunk(q)); }));
    const upward = () => [0, -.4, 1], down = () => [0, .2, -1];
    k.mat('antifoul'); skin(k, top, upward); skin(k, low, down);
    // Its plating laps on the side up to the foot of strake M, which runs close over it (st0113). Without this
    // a hand's breadth of the next plate showed between the two, black, for its corners stand inside the bossing.
    skin(k, range(11, 26, 20).map(x => { const a = upperRoot(x) + .03, b = Math.max(a + .03, mix(foot('M', x) - .012, a + .03, smooth(21, 26, x))); return [a, (a + b) / 2, b].map(z => [x, -half(x, z) - .016, z]); }), () => [0, -1, 0]);
    // The after edge is round.
    skin(k, [0, .12, .32, .5, .68, .88, 1].map(t => S.map((q, j) => { const a = top[0][j], b = low[0][j], w = .17 * Math.sqrt(1 - (2 * t - 1) ** 2); return keep([mix(a[0], b[0], t) - w, mix(a[1], b[1], t), mix(a[2], b[2], t)], sunk(q)); })), () => [-1, 0, 0]);
    // Barrel, with the rim at its end.
    const barrel = [0, .02, 1, 3, 6, 9.5, 13, 16.5, 20, 23, SINK - END].map((d, i) => { const x = END + d, [y, z] = shaft(x), r = BR(x) - (i ? 0 : .02); return range(0, TAU, 26).slice(0, -1).map(q => keep([x, -y + r * Math.cos(q), z + r * Math.sin(q)])); });
    skin(k, barrel, p => { const [y, z] = shaft(p[0]); return [0, p[1] + y, p[2] - z]; }, {closeU: true});
    // Laps of the plates: slantwise across the web and round the barrel.
    laps ??= far => q => {
      for (const d of [1.1, 3.8, 7, 11.2]) { const i = stations.indexOf(d), line = S.slice(0, -1).map((q, j) => add(top[i][j], [0, -.003, .004])).filter((_, j) => d < 2 || (j < 5) === (d === 3.8 || d === 11.2)); q.tube(far ? [line[0], line.at(-1)] : line, .011, far ? 3 : 4); }
      for (const x of [11.6, 14.2, 17.4]) { const [y, z] = shaft(x), r = BR(x) + .002; q.tube(range(95, 268, far ? 4 : 14).map(a => { const q = a * Math.PI / 180; return keep([x + .10 * Math.sin(2 * q), -y + r * Math.cos(q), z + r * Math.sin(q)]); }), .011, far ? 3 : 4); }
    };
  });
    paired(g, 'bossing-laps', [14.5, 5.9, 3.8], 'Laps of the plates on a bossing', 'antifoul', {plain: laps(false), far: laps(true)}, {far: 45});
  });
  // The end of the boss: rim, the gland set back in it, studs, and the sleeve.
  s.part({id: 'hull/bossing-ends', name: 'Ends of the shaft bossings', parent: 'hull/bossings', material: 'antifoul', evidence: `${SB}, Fig. 20`, status: 'measured'}, g => {
    const [y, z] = shaft(END), end = far => k => k.at(place(END, -y, z), () => {
      skin(k, (far ? [[.717, 0], [.655, 0], [.65, .16], [.40, .16]] : [[.717, 0], [.655, 0], [.65, .015], [.65, .16], [.40, .16]]).map(([r, x]) => range(0, TAU, far ? 13 : 26).slice(0, -1).map(q => [x, r * Math.cos(q), r * Math.sin(q)])), () => [-1, 0, 0], {closeU: true, creaseRow: [1, 2, 3]});
      if (far) { k.mat('store/bronze-propeller'); turned(k, [[.40, .16], [.40, -.10], [.02, -.10]], 9); return; }
      for (const a of range(0, TAU, 12).slice(0, -1)) k.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [.16, .53 * Math.cos(a), .53 * Math.sin(a)], flip: false}, () => k.turn([[.04, 0], [.04, .05], [.01, .055]], 6));
      k.mat('store/bronze-propeller'); turned(k, [[.40, .16], [.40, -.02], [.36, -.03], [.36, -.10], [.02, -.10]], 24);
    });
    paired(g, 'bossing-end', [END, y, z], 'End of a shaft bossing', 'antifoul', {plain: end(false), far: end(true)}, {far: 35});
  });
}

// --- bilge keels -----------------------------------------------------------
function keels(s) {
  s.part({id: 'hull/keels', name: 'Bilge keels', parent: 'hull/bottom', material: 'antifoul', evidence: 'The Shipbuilder 1911, and photographs in dock', status: 'measured', note: 'In three lengths, so that the hull can part at x 98.3 and 120.'}, g => {
    for (const k of plan.bilgeKeels) {
      const all = k.stations.map(t => ({x: t.plate[0][0], p: t.plate})).sort((a, b) => a.x - b.x), at = x => { const i = clamp(all.findIndex(q => q.x >= x), 1, all.length - 1), [a, b] = [all[i - 1], all[i]], t = clamp((x - a.x) / (b.x - a.x || 1)); return a.p.map((v, j) => v.map((c, n) => mix(c, b.p[j][n], t))); };
      const cuts = [all[0].x, 98.3, 120, all.at(-1).x];
      for (let i = 1; i < cuts.length; i++) { const rows = range(cuts[i - 1], cuts[i], Math.max(3, Math.round((cuts[i] - cuts[i - 1]) / 5))).map(at), mid = p => { const c = rows.reduce((b, r) => Math.abs(r[0][0] - p[0]) < Math.abs(b[0][0] - p[0]) ? r : b), m = mul(c.reduce(add, [0, 0, 0]), 1 / c.length); return [0, p[1] - m[1], p[2] - m[2]]; }; skin(g, rows, mid, {closeU: true}); fan(g, rows[0], [-1, 0, 0]); fan(g, rows.at(-1), [1, 0, 0]); }
    }
  });
}

// --- names -----------------------------------------------------------------
// The bow name in Stuart, by `stuart` of readings.mjs, each letter brought to the shell:
// middle of its foot along the ship; feet .90 under the paint line, all seven within
// .02; .41 high (.43 on the plate, blur taken off); .8 of the width of the stern's.
// The older places, .4 to .65 farther forward, came from an older camera. All lean .2
// forward: on flaring plates a letter that stands square to its own line does that.
const TALL = .41, NARROW = .8, UNDER = .90, BOW = [242.81, 243.45, 244.11, 244.89, 245.67, 246.41, 247.12];
const WIDE = {T: .8, I: .2, A: .84, N: .75, C: .8, L: .6, V: .8, E: .62, R: .7, P: .64, O: .9};
// The bar along the knuckle, st0395: bright, unbroken, from the end to where it dies out
// at x 20. It lies on the bend of the plating, knuckleAt in plan.mjs, corner by corner
// on that row of the net. How far it stands out is a guess.
// Feet of the two names at the middle line: st0395, brought to the shell by the joint
// camera; shares of the black between paint line and bar, .30 down and .13 up. The middles
// come out .27 and .38 to port, but so do the lights beside them (.27, .25): they stand
// in the middle, and the camera is that much out.
const FEET = {TITANIC: 22.29, LIVERPOOL: 21.06}, PITCH = {TITANIC: .745, LIVERPOOL: .462}; // drawn beside the plate both names were 4 to 5 % short
// The figures on the stem, 13 to 42 (all thirty can be read in st0061, and st0139 shows the same row as
// pale spots 20.3 dots apart, one foot): upright, their middle .17 behind the fore edge of the
// bar wherever it runs, so that the row follows the forefoot (shell-bow#10, h1712#20, shell-port#19).
export const DRAUGHT_FORE = {first: 13, last: 42, in: .17, tall: .1524};
export function draughtFore(s) {
  s.part({id: 'hull/draught-fore', name: 'Draught figures on the stem', parent: 'hull/stem', material: 'white', evidence: 'st0061 and st0074, Titanic: 13 to 42, one to each foot; st0139', status: 'photograph', note: 'Feet of the figures at whole feet over the keel, as on the stern post. In st0061 the whole row stands .4 lower on the stem than that; not explained.'}, g => {
    const {out, nose, deep} = STEM_BAR, O = [257.6, .1, 8];
    // The middle of a figure lies `in` behind the edge, square to it.
    const spot = n => { const z = n * .3048 + DRAUGHT_FORE.tall / 2; let d = z; for (let i = 0; i < 12; i++) { const a = foreEnd(d + .1) - foreEnd(d - .1), l = Math.hypot(a, .2); d = z - DRAUGHT_FORE.in * a / l; } const a = foreEnd(d + .1) - foreEnd(d - .1), l = Math.hypot(a, .2); return [foreEnd(d) - DRAUGHT_FORE.in * .2 / l, z]; };
    // On the bar as hull.mjs draws it: flat from its rounded edge to its after edge. The form of the
    // hull is hollow between the two, and the figures 13 to 19 were half sunk in the bar.
    const inward = z => { const a = foreEnd(z + .2) - foreEnd(Math.max(0, z - .2)), l = Math.hypot(a, .4); return [-.4 / l, a / l]; };
    const face = (x, z) => {
      const far = e => Math.hypot(foreEnd(e) - x, e - z); let e = z; for (let i = 0; i <= 40; i++) { const t = z - .35 * i / 40; if (far(t) < far(e)) e = t; }
      const [u, w] = inward(e), q = [foreEnd(e) + u * deep, e + w * deep], y = Math.max(nose, half(Math.min(q[0], foreEnd(q[1]) - .001), q[1]) + out), d = far(e);
      return (d > deep ? half(Math.min(x, foreEnd(z) - .001), z) + out : mix(nose, y, clamp((d - .03) / (deep - .03)))) + .004;
    };
    for (const k of [-1, 1]) {
      const all = draw => q => q.at(place(-O[0], -k * O[1], -O[2]), () => { for (let n = DRAUGHT_FORE.first; n <= DRAUGHT_FORE.last; n++) draw(q, n, ...spot(n)); });
      const on = (x, z) => { const m = outward(Math.min(x, foreEnd(z) - .16), z); return [[x, k * face(x, z), z], [m[0], -k * m[1], m[2]]]; };
      small(g, 'draught-fore-' + (k < 0 ? 'starboard' : 'port'), [O[0], k * O[1], O[2]], 'Draught figures', 'white', {
        plain: all((q, n, x, z) => { const t = String(n), w = t.length * .085; [...t].forEach((c, i) => stroke(q, c, (u, v) => on(x - k * (i * .095 + u * .125 - w / 2), z + (v - .5) * DRAUGHT_FORE.tall), .2)); }),
        far: all((q, n, x, z) => { const P = [[-.055, -.075], [.055, -.075], [.055, .075], [-.055, .075]].map(([a, b]) => on(x + a, z + b)); fan(q, P.map(p => p[0]), P[0][1]); }),
      }, {far: 32});
    }
  });
}

export function names(s, {colour}) {
  s.part({id: 'hull/knuckle-bar', name: 'Bar on the knuckle of the counter', parent: 'hull/black', material: 'black', evidence: 'st0395, st0113, H1558, st0158, H1568, all Titanic', status: 'photograph', note: 'Line and length are read, within .03 in five prints; .08 to .12 deep in the sharpest two. How far it stands out, .05, is by its shadow.'}, () => both(s, g => {
    // A half round, flat against the side: `half round` of .09, standing .05 out level all
    // round, so that its top takes the sky and its under side throws a line of shadow.
    const flatOut = (x, z) => { const X = Math.max(x, aftEnd(z) + .05), n = outward(X, z + .3), l = Math.hypot(n[0], n[1]); return [n[0] / l, n[1] / l]; };
    const line = shellNet.xs.filter(x => x < 20.5).map((x, i, L) => { const q = shellNet.at(x, knuckleAt(x)), n = q[1] > -.01 ? [-1, 0] : flatOut(q[0], q[2]), out = i > L.length - 2 ? .3 : 1; return [[-.03, .05], [.026, .044], [.052, 0], [.026, -.044], [-.05, -.05]].map(([o, u]) => [q[0] + n[0] * o * (o > 0 ? out : 1), Math.min(0, q[1] + n[1] * o * (o > 0 ? out : 1)), q[2] + u]); });
    // Brighter than the side in every print, at the launch as at Queenstown: black paint rubbed grey.
    g.mat('store/black-paint~5'); skin(g, line, p => [0, 0, p[2] - knuckleAt(p[0])], {});
  }));
  s.part({id: 'hull/names', name: 'Name and port of registry', parent: 'hull/black', material: 'gold', evidence: 'Bow: Stuart at 5000 pixels, each letter laid on the shell by the camera of the picture. Stern: Titanic at Queenstown, 11 April 1912 (st0395), and The Shipbuilder 1911, Fig. 35', status: 'photograph', note: 'The colour is told, not seen: the pictures are grey.'}, g => {
    const on = (x, z, k) => { const n = outward(x, z), o = .012 + Math.max(...[-.1, 0, .1].map(d => faceAt(x + d, z, -k))); return [[x + n[0] * o, k * (-half(x, z) + n[1] * o), z + n[2] * o], [n[0], k * n[1], n[2]]]; };
    [...'TITANIC'].forEach((c, i) => {
      const w = WIDE[c] * TALL * NARROW, foot = x => colour(x) - UNDER, port = BOW[0] + BOW.at(-1) - BOW[i];
      const lean = x => { const z = foot(x) + TALL / 2, a = (half(x + .1, z) - half(x - .1, z)) / .2, b = (half(x, z + .1) - half(x, z - .1)) / .2; return -a * b / (1 + a * a) * TALL; };
      const put = (x, v, mid, k) => on(x + v * lean(mid), foot(x) + v * TALL, k);
      // To starboard the bow lies to the right of whoever looks at it, to port to the left.
      blockLetter(g, c, (u, v) => put(BOW[i] - w / 2 + u * TALL * NARROW, v, BOW[i], 1), {weight: .19, narrow: NARROW}); // st0074: strokes .20 to .22 of the height, less the halo of the print
      blockLetter(g, c, (u, v) => put(port + w / 2 - u * TALL * NARROW, v, port, -1), {weight: .19, narrow: NARROW});
    });
    // Height from the same plate, 22.5 and 15.5 px at 75 to a metre of height: .30 and
    // .21. Strokes a sixth of it, there and in Fig. 35.
    for (const [text, h] of [['TITANIC', .30], ['LIVERPOOL', .21]]) {
      const z = FEET[text];
      const path = range(-1, 1, 240).map(t => { const x = aftEnd(z) + .004 + 3.4 * t * t; return [x, Math.sign(t) * half(x, z)]; }), far = [0];
      for (let i = 1; i < path.length; i++) far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      const mid = far.at(-1) / 2 - .08 /* that much to port, the lights beside them taken as fixed */, pitch = PITCH[text], n = text.length;
      [...text].forEach((c, m) => blockLetter(g, c, (u, v) => {
        const d = mid + (m - (n - 1) / 2) * pitch + (u - WIDE[c] / 2) * h, i = clamp(far.findIndex(q => q > d), 1, far.length - 1), t = (d - far[i - 1]) / (far[i] - far[i - 1]), y = -mix(path[i - 1][1], path[i][1], t), side = Math.sign(y) || 1;
        // The plating as it is drawn at this width and height, not the line it follows.
        const zz = z + v * h, w = Math.abs(y), lo = meets(0, -Math.max(w, .002), zz), N = outward(Math.max(lo, aftEnd(zz) + .16), zz), off = .018;
        return [[lo + N[0] * off, side * (w - N[1] * off), zz + N[2] * off], [N[0], -side * N[1], N[2]]];
      }, {weight: .12 /* cut fine: the net bends at z 22.41, right through TITANIC, and straight strokes went under there */})); // three dots against our five in st0395 (stern#19)
    }
  });
}

// --- side lights -----------------------------------------------------------
// One for each on the plan, behind the hole that plates.mjs cuts. Titanic's own plate,
// the Big Piece, has plain round holes: no ring and no eyebrow outside, the frame screwed
// on from within. Which pattern stands where: structure/lights.mjs and
// crew/runs/side-lights.json. Here only what the sea sees; the whole lights are props/side-light*.
export function ports(s, {colour}) {
  s.part({id: 'hull/ports', name: 'Side lights', parent: 'hull', material: 'black', evidence: 'Places: NARA and the profile, light by light. Holes and frames: the Big Piece of Titanic, H1501, H1502, H1559, H1569, st0406', status: 'measured', region: 'out-ports'}, () => {
    for (const p of plan.ports) {
      const z = p.z, side = p.y < 0 ? -1 : 1, paint = z > colour(p.x) ? 'white' : 'black', L = lightOf(p), cut = p.x > AFT + .3, forms = cut ? seaForms : uncut;
      // Only the plate door takes the colour of the side.
      const id = `port-${cut ? L.pattern : 'uncut'}-${(L.d ?? L.w).toFixed(3)}${L.pattern === 'flush' ? '-' + paint : ''}`;
      // Local -y looks out of the ship, and the objects of props/ look inboard along x.
      // Where the plating flares the light lies in its slope: a kind of its own for every
      // four degrees, two for the large ones, so that all can be set down.
      const x = p.x, y = side * half(x, z), n = outward(x, z); if (Math.abs(y) < .3) continue;
      const step = (L.d ?? 1) > .45 ? 2 : 4, lean = Math.round(Math.asin(n[2]) * 180 / Math.PI / step) * step, a = lean * Math.PI / 180, slope = {X: [0, Math.cos(a), -Math.sin(a)], Y: [-1, 0, 0], Z: [0, Math.sin(a), Math.cos(a)], o: [0, 0, 0], flip: false}, own = draw => g => g.at(slope, () => draw(g));
      // Hung by the inner face of the plate that the hole is cut in.
      const o = faceAt(x, z, side) - PLATE, f = forms(L, paint);
      small(s, id + (lean ? `-lean${-lean}` : ''), [x + n[0] * o, y - side * n[1] * o, z + n[2] * o], {window: 'Window in the plating', flush: 'Plate door in the side'}[L.pattern] ?? 'Side light', paint, {near: own(f.near), plain: own(f.plain), far: own(f.far)}, {near: 15, far: 60}, Math.atan2(side * -n[1], n[0]) + Math.PI / 2);
    }
  });
}
