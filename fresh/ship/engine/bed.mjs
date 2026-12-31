// The bed of a main engine: two box girders joined by a cross member under every main
// bearing, with the bearings, the pits of the cranks and what holds it down.
//
// Axes of the engine: u forward along the shaft, w outboard, z up from the keel line.
//
// Measured in the drawings of Olympic, The Shipbuilder 1911 (scans of 3500 px and more):
// Fig. 53, section, 114.5 px/m (the shaft of 27 in comes out at .686): flared sides, foot
// flange that stands out inboard only, inner walls at 1.68, openings in the ends of the
// girders, pads of the columns .29 above the shaft, the keep with square shoulders and a
// round crown. Plate VII, elevation, 89.1 px/m by the frames: ends, joints, bearings, top
// of the girders between the pedestals and the large curves up to them. Plan: two large
// nuts on each side of a keep. Fig. 54: those nuts, through the wheel. Section and elevation
// draw the keep alone, its shoulders .62 over the shaft, without studs or nuts.
// Inferred: thickness of the metal, small radii, bolts of flanges and joints, oil boxes and
// their pipes, trays and troughs. Outboard no flange is drawn, so its bolts are inside.
import {place} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {CYL, ZS} from '../main-engines.mjs';
import {PI, TAU, aim, alongX, drum} from '../rooms/machinery-kit.mjs';

// Middle of a main bearing from the middle of its cylinder, by kind of cylinder. The pins
// of HP and IP are .88 long and those of the LP .63, so all beyond stands further out.
export const OUT = {LP: 1.29, IP: 1.44, HP: 1.44};
export const BEARINGS = CYL.flatMap((c, cyl) => [-1, 1].map(q => ({cyl, q, u: c.u + q * OUT[c.type]})));
// Half lengths of a bearing along the shaft, and its radii.
export const BEARING = {cast: .33, keep: .37, brass: .435, r: .346, collar: .59};
// What the feet of the columns stand on, from the middle of a bearing.
export const PAD = {half: .37, w: [1.14, 2.77], z: 3.975, under: 3.885};
export const PADS = BEARINGS.flatMap(b => [-1, 1].map(s => ({...b, side: s, u0: b.u - PAD.half, u1: b.u + PAD.half, w0: s * PAD.w[0], w1: s * PAD.w[1], z: PAD.z})));
export const TANK = 1.905, SOLE = 1.955, FLOOR = 2.035, TOP = 3.28, WALL = 1.68;
export const JOINTS = [-5.117, -.824, .848, 5.089];
const FOOT = {1: 3.06, [-1]: 3.21}, mix = (a, b, t) => a + (b - a) * t, D = PI / 180;
const SKIN = .0015, A = BEARINGS[0].u - BEARING.cast - SKIN, B = BEARINGS.at(-1).u + BEARING.cast + SKIN;
export const ENDS = [A, B];

// Outside of a girder at a height: flared, and where it climbs to a pedestal one with its foot.
const CLIMB = [[TOP, 2.845], [3.295, 2.768], [3.335, 2.702], [3.39, 2.638], [4, 2.630]];
const outer = z => { if (z <= TOP) return mix(3.045, 2.845, (z - FLOOR) / (TOP - FLOOR)); const i = CLIMB.findIndex(p => p[0] >= z), [a, b] = [CLIMB[i - 1], CLIMB[i]]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])); };

// From the store. The oiled metals have their oil already: with more wear they look like stone.
const PAINT = 'store/engine-bed-paint', WEEP = 'store/engine-bed-weep', WET = 'store/engine-bed-wet', DIRTY = 'store/engine-bed-foot', BRIGHT = 'store/steel-oiled', BOLT = 'store/steel-nut', BRONZE = 'store/bronze-bearing';

// --- shapes ------------------------------------------------------------------------
// Long sides of an outline are cut, so that the light on them can vary.
const cut = (l, step, closed = false) => l.flatMap((p, i) => { const q = l[(i + 1) % l.length]; if (i === l.length - 1 && !closed) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({length: n}, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
// An outline (anticlockwise seen from forward) moved by d to the right of its course: outward.
function shift(l, d, closed = true) {
  const n = l.length, way = (p, q) => { const a = q[0] - p[0], b = q[1] - p[1], k = Math.hypot(a, b) || 1; return [b / k, -a / k]; };
  return l.map((p, i) => { const s = closed || i ? way(l[(i + n - 1) % n], p) : null, t = closed || i < n - 1 ? way(p, l[(i + 1) % n]) : null, a = s ?? t, b = t ?? s, m = [a[0] + b[0], a[1] + b[1]], k = Math.max(.5, m[0] * b[0] + m[1] * b[1]); return [p[0] + m[0] / k * d, p[1] + m[1] / k * d]; });
}
const sharp = (l, closed = true, most = 32) => l.flatMap((p, i) => { const n = l.length; if (!closed && (!i || i === n - 1)) return []; const o = l[(i + n - 1) % n], q = l[(i + 1) % n], t = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > most * D ? [i] : []; });
// `joint`: height from which oil runs down over the metre below; `wet`: under it lies a film of oil.
const face = (g, ring, u, way, {holes = [], step = .4, joint, wet} = {}) => sheet(g, ring, {holes, lift: ([w, z]) => [u, w, z], normal: () => [way, 0, 0], step, stepY: step, uv: ([w, z], mat) => [w, mat === DIRTY ? z - PAD.under + .998 : joint ? z - joint + 1 : z], flip: way < 0,
  // The flat of a pedestal takes what goes round its corners.
  ...(joint ? {breaksY: [joint - .999, ...(wet ? [wet] : []), ...(joint > 3 ? [3.31] : [])], mat: (w, z) => z < (wet ?? -9) ? WET : joint > 3 && Math.abs(w) > 1.69 && z > 3.31 ? DIRTY : z > joint - .999 ? WEEP : PAINT} : {})});
// A casting of one section along the shaft, all its arrises round.
function block(g, ring, u0, u1, {e = .02, n = 2, step = .34, ends = [1, 1]} = {}) {
  const l = cut(ring, step, true), arc = Array.from({length: n + 1}, (_, k) => k / n * PI / 2), more = Math.max(1, Math.ceil((u1 - u0 - 2 * e) / .4));
  const at = [...arc.map(t => [u0 + e * (1 - Math.cos(t)), e * (1 - Math.sin(t))]), ...Array.from({length: more - 1}, (_, k) => [mix(u0 + e, u1 - e, (k + 1) / more), 0]), ...arc.toReversed().map(t => [u1 - e * (1 - Math.cos(t)), e * (1 - Math.sin(t))])];
  const corners = sharp(l); g.loft(at.map(([u, d]) => shift(l, -d).map(([w, z]) => [u, w, z])), {closeU: true, creaseCol: corners.includes(0) ? [...corners, l.length] : corners});
  if (ends[0]) face(g, shift(ring, -e), u0, -1); if (ends[1]) face(g, shift(ring, -e), u1, 1);
}
// Hollow of radius r in the corner of two faces; a and b point along them, away from the corner.
function hollow(g, p, q, a, b, r, {n = 4, step = .4} = {}) {
  const m = Math.max(1, Math.ceil(Math.hypot(...q.map((v, i) => v - p[i])) / step)), rows = Array.from({length: m + 1}, (_, i) => Array.from({length: n + 1}, (_, k) => { const t = k / n * PI / 2; return p.map((v, j) => mix(v, q[j], i / m) + r * (a[j] * (1 - Math.sin(t)) + b[j] * (1 - Math.cos(t)))); }));
  const x = (s, t) => [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], c = x(b.map((v, j) => v - a[j]), q.map((v, j) => v - p[j]));
  g.loft(rows, {flip: c.reduce((s, v, j) => s + v * (a[j] + b[j]), 0) < 0});
}
// A nut with its corners turned off, standing on z = 0; af across flats.
// Large ones show the arcs the turning leaves on the flats, small ones only the cone.
export function nut(g, af, h, {turn = 0, large = af > .1} = {}) {
  const c = af / Math.sqrt(3), low = (c - af / 2) * .62, n = large ? 12 : 6, ring = (r6, r12, z6, z12) => Array.from({length: n}, (_, i) => { const t = i * TAU / n + turn, k = large && i % 2; return [(k ? r12 : r6) * Math.cos(t), (k ? r12 : r6) * Math.sin(t), k ? z12 : z6]; });
  g.loft([ring(c, af / 2, 0, 0), ring(c, af / 2, h - low, h - .001), ring(af * .47, af * .47, h, h)], {closeU: true, creaseRow: [1, 2], creaseCol: Array.from({length: 7}, (_, i) => i * n / 6)}); lid(g, af * .47, h, n, turn);
}
// Flat round end, and turned work that stands on something and has such an end.
function lid(g, r, z, n, turn = 0) { const v = Array.from({length: n}, (_, i) => { const p = [r * Math.cos(turn + i * TAU / n), r * Math.sin(turn + i * TAU / n)]; return g.vertex([...p, z], [0, 0, 1], p); }); for (let i = 1; i < n - 1; i++) g.tri(v[0], v[i], v[i + 1]); }
const peg = (g, profile, n) => { g.turn(profile, n); lid(g, ...profile.at(-1), n); };
// Nut on the end of a bolt; `small`: no washer.
function bolt(g, af, {small = false, turn = 0} = {}) {
  const z = small ? 0 : af * .08; if (!small) peg(g, [[af * .64, 0], [af * .64, z]], 9);
  g.at(place(0, 0, z), () => { nut(g, af, af * .55, {turn}); peg(g, [[af * .29, af * .5], [af * .26, af * .8]], 6); });
}

// --- the girders ---------------------------------------------------------------------
// Section of a girder at one place along the shaft: from the floor of the pit up the inner
// wall, over the top and down the flared side to the flange.
// `r`: round of its outer top edge, tight where it runs into the side of a pedestal.
function section(h, q, d = 0, r = .07) {
  const s = (.07 - r) / .06, o = z => outer(z) - d, i = WALL + d, t = h - d, F = FOOT[q], low = Math.min(3.2, t - .07);
  const foot = q > 0 ? [[o(2.10), 2.10], [3.047, 2.06], [3.052, 2.045], [3.056, 2.037], [F - .003, 2.034], [F, 2.028], [F, 1.962], [F - .008, SOLE], [2.95, SOLE]] : [[o(2.12), 2.12], [3.040, 2.078], [3.060, 2.050], [3.090, 2.037], [F - .010, FLOOR], [F, 2.025], [F, 1.965], [F - .010, SOLE], [2.95, SOLE]];
  return [[1.60, FLOOR + .001], [1.645, 2.050], [1.670, 2.080], [i, 2.12], [i, 2.65], [i, t - .05], [i + .015, t - .015], [i + .05, t], [2.15, t], [o(t) - r, t], [o(t - r * .29) - r * .29, t - r * .29], [o(t - r), t - r], ...[[3.42, .8, .99], [3.335, .6, .76], [3.295, .4, .54], [TOP, .25, .45]].map(([z, f, k]) => Math.min(z, mix(low, t - r, mix(f, k, s)))).map(z => [o(z), z]), [o(low), low], [o(2.85), 2.85], [o(2.45), 2.45], ...foot].map(([w, z]) => [q * w, z]);
}
// How high the top is along the shaft. Beside a crank it climbs to the pedestals in a
// large curve, on their other side in a small one (Plate VII).
function tops() {
  // Through a pedestal it goes on at the full height of the large curve, and is its foot.
  const foot = TOP + .11, full = TOP + .34, out = [[A, foot, .015], [A + .006, foot, .004], [A + .015, foot]], c = BEARING.cast - .004, even = (a, b) => { const n = Math.max(1, Math.ceil((b - a) / .5)); for (let k = 1; k < n; k++) out.push([mix(a, b, k / n), TOP]); };
  BEARINGS.forEach((b, i) => {
    const next = BEARINGS[i + 1]; 
    // Beside the small curve it climbs behind the round corner of the pedestal, in one step:
    // a slant there would stand out through the hollow of the foot.
    const rise = [[.075, .11, .01], [.0755, .34, .07]];
    if (b.q < 0) out.push(...rise.map(([d, h, r]) => [b.u - c + d, TOP + h, 0, r]), [b.u + c - .03, full]); else out.push([b.u - c + .03, full], ...rise.toReversed().map(([d, h, r]) => [b.u + c - d, TOP + h, 0, r]));
    if (!next) return;
    const [x, z, n] = b.q < 0 ? [.40, .34, 6] : [.10, .11, 3], a = b.u + c, e = next.u - c, curve = Array.from({length: n + 1}, (_, k) => { const t = (1 - k / n) * PI / 2; return [x * (1 - Math.sin(t)), TOP + z * (1 - Math.cos(t)), 0, n > 3 ? .07 : mix(.07, .01, 1 - Math.cos(t))]; });
    for (const [d, ...rest] of curve) out.push([a + d, ...rest]); even(a + x, e - x); for (const [d, ...rest] of curve.toReversed()) out.push([e - d, ...rest]);
  });
  out.push([B - .015, foot], [B - .006, foot, .004], [B, foot, .015]); return out;
}
// Half of the bore in which the brasses lie, from one angle to another about the shaft.
function bored(from, to, at) { return Array.from({length: 11}, (_, i) => { const t = mix(from, to, i / 10) * D; return [.47 * Math.cos(t), i % 10 ? .47 * Math.sin(t) : at]; }); }
const seat = at => bored(0, -180, at).map(([w, z]) => [w, ZS + z]), both = l => [...l, ...seat(-.018), ...l.map(([w, z]) => [-w, z]).reverse()];
const CHEEK = [[2.585, 3.345], [2.585, 3.71], [1.345, 3.71], [1.345, ZS - .018]]; // flat of the side of a pedestal
// Rows of a pedestal: height, inner and outer end, half length along the shaft.
const PEDESTAL = [[3.30, 1.21, 2.655, .33], [3.45, 1.21, 2.655, .33], [3.683, 1.21, 2.652, .33], [3.70, 1.24, 2.655, .33], [3.73, 1.27, 2.66, .33], [3.78, 1.28, 2.68, .331], [3.83, 1.255, 2.71, .338], [3.865, 1.21, 2.74, .350], [PAD.under + .001, 1.17, 2.757, .360]];
// Ring of a rectangle with round corners, anticlockwise from above.
const rounded = (a, w0, w1, r, z, u) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([p, q], k) => { const c = [u + p * (a - r), q > 0 ? w1 - r : w0 + r]; return Array.from({length: 3}, (_, i) => { const t = (k + i / 2) * PI / 2; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), z]; }); }).flatMap((p, i, l) => { const q = l[(i + 1) % l.length], long = Math.abs(q[1] - p[1]) > .8 ? 4 : Math.abs(q[0] - p[0]) > .3 ? 2 : 1; return Array.from({length: long}, (_, k) => p.map((v, j) => mix(v, q[j], k / long))); });

function opening(q) { // of the end of a girder: Fig. 53
  const l = [[1.856, 2.195], [2.847, 2.195], [2.686, 3.226], [1.856, 3.226]], r = .11, out = [];
  l.forEach((p, i) => { const a = l[(i + 3) % 4], b = l[(i + 1) % 4], to = (s, k) => { const d = Math.hypot(s[0] - p[0], s[1] - p[1]); return [p[0] + (s[0] - p[0]) * k / d, p[1] + (s[1] - p[1]) * k / d]; }, s = to(a, r), t = to(b, r); for (let k = 0; k <= 5; k++) { const x = k / 5; out.push([0, 1].map(j => (1 - x) ** 2 * s[j] + 2 * x * (1 - x) * p[j] + x * x * t[j])); } });
  return q > 0 ? out : out.map(([w, z]) => [-w, z]).reverse();
}

function girders(g) {
  const all = tops(), k = BEARING.cast - .0015;
  // Foot of the pit wall under oil, runs of oil above it, the rest dry; 16: where the flat of the side begins.
  for (const q of [1, -1]) {
    const rows = all.map(([u, h, d, r]) => section(h, q, d, r).map(([w, z]) => [u, w, z]));
    for (const [a, b, mat] of [[0, 4, WET], [4, 5, WEEP], [5, 99, PAINT]]) { const part = rows.map(r => r.slice(a, b + 1)); g.mat(mat); g.loft(part, {flip: q > 0, creaseCol: [16 - a], ...(mat === WEEP ? {uv: (i, j) => [part[i][j][0], Math.min(.999, part[i][j][2] - 2.29)]} : {})}); }
  }
  for (const b of BEARINGS) {
    // Cross member, up to the middle of the shaft; its top corners lie in the pedestals.
    // One face goes over it and the pedestals, so that no seam shows where they meet.
    block(g, [[-1.70, 2.0], [1.70, 2.0], [1.70, 3.22], [1.42, 3.40], [1.42, ZS], ...seat(0), [-1.42, ZS], [-1.42, 3.40], [-1.70, 3.22]], b.u - k, b.u + k, {e: .018, ends: [0, 0]});
    for (const s of [-1, 1]) if (b !== (s < 0 ? BEARINGS[0] : BEARINGS.at(-1))) { face(g, both([[1.69, 2.0], [1.69, 3.34], ...CHEEK]), b.u + s * (BEARING.cast + SKIN), s, {step: .36, joint: 3.715, wet: 2.5}); }
    for (const q of [-1, 1]) {
      // Oil from the edge of the pad above, dirt of the floor plates below: once round is four repeats.
      const rows = PEDESTAL.map(([z, lo, hi, a]) => rounded(a, q > 0 ? lo : -hi, q > 0 ? hi : -lo, .055, z, b.u)), run = [0]; rows[1].forEach((p, i, l) => { const n = l[(i + 1) % l.length]; run.push(run.at(-1) + Math.hypot(n[0] - p[0], n[1] - p[1])); });
      g.mat(DIRTY); g.loft(rows, {closeU: true, uv: (i, j) => [run[j] * 4 / run.at(-1), rows[i][0][2] - PAD.under + .998]}); g.mat(PAINT);
      const [w0, w1] = q > 0 ? PAD.w : [-PAD.w[1], -PAD.w[0]], ring = (d, z) => rounded(PAD.half - d, w0 + d, w1 - d, .05, z, b.u);
      g.loft([ring(.03, PAD.under), ring(.008, PAD.under), ring(0, PAD.under + .008), ring(0, PAD.z - .006), ring(.006, PAD.z)], {closeU: true, creaseRow: [1]});
      // The planed pad: bare metal, what the foot of the column leaves in sight.
      g.mat(BRIGHT); g.fill(ring(.006, PAD.z).map(p => [p[0], p[1]]), ([x, y]) => [x, y, PAD.z], {step: .4}); g.mat(PAINT);
    }
    // Hollows at the foot of the cross member and up the corners of the pit.
    g.mat(WET); for (const s of [-1, 1]) { const u = b.u + s * k; if (u < A + .1 || u > B - .1) continue; hollow(g, [u, -1.62, FLOOR], [u, 1.62, FLOOR], [s, 0, 0], [0, 0, 1], .07); for (const q of [-1, 1]) for (const [z0, z1, mat] of [[FLOOR + .03, 2.6, WET], [2.6, TOP - .03, PAINT]]) { g.mat(mat); hollow(g, [u, q * WALL, z0], [u, q * WALL, z1], [s, 0, 0], [0, -q, 0], .07); } g.mat(WET); }
    g.mat(PAINT);
  }
  g.mat(WET); for (let i = 0; i + 1 < BEARINGS.length; i++) { const u0 = BEARINGS[i].u + k, u1 = BEARINGS[i + 1].u - k; g.quad([u0, -1.63, FLOOR], [u1 - u0, 0, 0], [0, 3.26, 0], {step: .34}); }
  g.mat(PAINT);
}
// The two ends, seen from the turning wheel and from bulkhead K, and what is seen through them.
function ends(g) {
  for (const [u, s] of [[A, -1], [B, 1]]) {
    const e = .015, half = [[3.03, FLOOR], [outer(2.6) - e, 2.6], [outer(3.21) - e, 3.21], [2.835, 3.26], [2.74, 3.30], [2.65, 3.342], ...CHEEK];
    const holes = [opening(1), opening(-1)]; face(g, both(half), u, s, {holes, step: .3, joint: 3.715});
    for (const h of holes) {
      // Lip of the opening, rounded, .06 deep.
      const rows = [[0, 0], [.004, -.010], [.016, -.016], [.045, -.016], [.06, -.010]].map(([d, m]) => shift(h, m).map(([w, z]) => [u - s * d, w, z])); g.loft(rows, {closeU: true, flip: s < 0});
      const q = Math.sign(h[0][0]), z0 = FLOOR + .01, z1 = 3.235, r = [[1.74, z0], [outer(z0) - .06, z0], [outer(z1) - .06, z1], [1.74, z1]].map(([w, z]) => [q * w, z]), ring = q > 0 ? r : r.toReversed();
      // Inside: walls, a web with the same opening, and more walls behind it.
      const round = cut(ring, .4, true), corners = [...sharp(round), round.length], tube = (a, b) => g.loft((s < 0 ? [a, (a + b) / 2, b] : [b, (a + b) / 2, a]).map(d => round.map(([w, z]) => [u - s * d, w, z])), {closeU: true, flip: true, creaseCol: corners});
      tube(.06, .64); tube(.68, 2.0); face(g, ring, u - s * .64, s, {holes: [h], step: .5}); face(g, ring, u - s * 2.0, s, {step: .5}); g.loft([.64, .68].map(d => h.map(([w, z]) => [u - s * d, w, z])), {closeU: true, flip: s < 0});
    }
    // Flange across the end, with a hollow over it.
    g.box([u, -FOOT[-1], SOLE], [u + s * .15, FOOT[1], FLOOR], {bevel: .008, step: .4}); hollow(g, [u, -3.0, FLOOR], [u, 3.0, FLOOR], [s, 0, 0], [0, 0, 1], .035, {n: 3});
    g.mat(BOLT); for (let i = 0; i < 15; i++) g.at(place(u + s * .098, -3.03 + i * 5.93 / 14, FLOOR), () => bolt(g, .075, {turn: i * 1.9})); g.mat(PAINT);
  }
}

// --- joints of its five lengths, and what holds it to the tank top ----------------------
function joints(g) {
  const half = [[3.06, SOLE + .002], [outer(2.4), 2.4], [outer(2.85), 2.85], [outer(3.19), 3.19], [2.835, 3.25], [2.79, TOP], [2.3, TOP], [1.75, TOP], [1.70, 3.26], [WALL, 3.21], [WALL, 2.85], [WALL, 2.4], [WALL, FLOOR]], path = [...half, [.85, FLOOR], [0, FLOOR], [-.85, FLOOR], ...half.map(([w, z]) => [-w, z]).reverse()];
  const rib = [[0, -.085], [.082, -.085], [.09, -.077], [.09, -.006], [.083, 0], [.09, .006], [.09, .077], [.082, .085], [0, .085]], long = cut(path, .4), way = shift(long, 1, false);
  for (const j of JOINTS) {
    g.mat(PAINT); g.loft(rib.map(([d, u]) => long.map((p, i) => [j + u, mix(p[0], way[i][0], d), mix(p[1], way[i][1], d)])), {creaseRow: [1, 2, 3, 4, 5, 6, 7], creaseCol: sharp(long, false)});
    g.mat(BOLT); for (let i = 0; i + 1 < path.length; i++) {
      const [p, q] = [path[i], path[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .3) continue; const n = Math.max(1, Math.round(l / .33)), [nw, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, w = mix(p[0], q[0], t) + nw * .048, z = mix(p[1], q[1], t) + nz * .048; for (const s of [-1, 1]) g.at(aim([j + s * .085, w, z], [s, 0, 0]), () => s > 0 ? nut(g, .062, .036, {turn: i + k}) : bolt(g, .062, {small: true, turn: i * 2 + k})); }
    }
  }
  g.mat(PAINT);
}
function holding(g) {
  const near = (u, l, d) => l.some(v => Math.abs(v - u) < d), n = Math.round((B - A) / .38), at = Array.from({length: n}, (_, i) => mix(A, B, (i + .5) / n));
  at.forEach((u, i) => {
    g.mat(BOLT); if (!near(u, JOINTS, .13)) g.at(place(u, -3.155, FLOOR), () => bolt(g, .072, {turn: i * 1.3}));
    if (!near(u, JOINTS, .16) && !near(u, BEARINGS.map(b => b.u), BEARING.cast + .13)) for (const q of [-1, 1]) g.at(place(u, q * 1.50, FLOOR), () => bolt(g, .072, {turn: i * .7 + q}));
    // Cast-iron chocks between bed and tank top, one at every bolt.
    g.mat('machCast'); g.box([u - .09, -3.225, TANK + .002], [u + .09, -2.9, SOLE], {step: .4, skip: '+z-z'}); g.box([u - .09, 2.8, TANK + .002], [u + .09, 3.075, SOLE], {step: .4, skip: '+z-z'});
  });
  for (const [u, s] of [[A, -1], [B, 1]]) for (let i = 0; i < 15; i++) { const w = -3.03 + i * 5.93 / 14; g.box([u - s * .1, w - .09, TANK + .002], [u + s * .165, w + .09, SOLE], {step: .4, skip: '+z-z'}); }
  g.mat(PAINT);
}

// --- a main bearing ------------------------------------------------------------------------
const KEEP = (() => { // its outline, from the middle of the shaft: Fig. 53
  const side = [[1.0, .008], [.93, .014], [.85, .032], [.78, .068], [.73, .12], [.706, .18], [.70, .25], [.70, .545], [.738, .572], [.738, .622], [.366, .622]], crown = [];
  for (let t = 60; t <= 90; t += 5) crown.push([.716 * Math.cos(t * D), .716 * Math.sin(t * D)]);
  return [...side, ...crown, ...crown.slice(0, -1).map(([w, z]) => [-w, z]).reverse(), ...side.map(([w, z]) => [-w, z]).reverse(), ...bored(180, 0, .008)];
})();
function bearing(g, u) { // z from the middle of the shaft
  g.at(place(u, 0, ZS), () => {
    const {keep: k, brass: b, r, collar: R, cast} = BEARING;
    g.mat(PAINT); block(g, KEEP, -k, k, {e: .018, ends: [0, 0]}); for (const s of [-1, 1]) face(g, shift(KEEP, -.018), s * k, s, {joint: .73});
    // Liners between keep and bed, by which the bearing is taken up as it wears.
    g.mat(BRONZE); for (const q of [-1, 1]) g.box([-k - .006, q * .5, -.001], [k + .006, q * 1.02, .010], {step: 1});
    // The four studs, read in Fig. 54 with its fitted camera: a round collar .08 high, one nut
    // .29 across flats, .03 of the stud over it. What looks like a lock nut there is the nut
    // of the stud behind: as wide, but for .4 m of depth. Top at .907 over the shaft.
    for (const q of [-1, 1]) for (const v of [-1, 1]) g.at(place(v * .19, q * .548, .622), () => {
      g.mat(BOLT); g.turn([[.152, 0], [.152, .056], [.166, .064], [.166, .078], [.163, .082], [.13, .082]], 24); g.at(place(0, 0, .082), () => nut(g, .288, .171, {turn: .3 * q + .5 * v})); peg(g, [[.068, .25], [.068, .277], [.060, .285]], 18);
    });
    // Bottom and top brass with their collars; white metal round the journal.
    for (const s of [-1, 1]) g.at(place(0, 0, 0, s > 0 ? 0 : PI), () => g.at(alongX(0, 0, 0), () => {
      g.mat(BRONZE); g.turn([[R, cast - .02], [R, .398], [.494, .404], [.492, b - .010], [.482, b], [r + .030, b]], 36); g.mat('store/white-metal'); g.turn([[r + .030, b], [r + .005, b - .004], [r, cast + .04]], 36);
    }));
    // Under each end a trough that takes the oil off the collar.
    for (const s of [-1, 1]) {
      if (s < 0 ? u < A + .5 : u > B - .5) continue; // the outer ends stand over no pit
      const u1 = s * (b - .004), rows = [[.628, s * (cast - .03)], [.628, u1], [.600, u1]].map(([q, v]) => Array.from({length: 13}, (_, i) => { const t = (222 + i * 96 / 12) * D; return [v, q * Math.cos(t), q * Math.sin(t)]; }));
      g.mat(PAINT); g.loft(rows, {both: true, creaseRow: [1]});
      g.at(place(s * .385, 0, 0), () => drum(g, .030, -.685, -.622, 9)); // its spout: the oil drops into the pit
    }
    oilBox(g);
  });
}
// Oil box on the crown, with syphon pipes that go down into the keep on both sides.
function oilBox(g) {
  const z = .716; g.mat(PAINT); g.box([-.24, -.115, z - .03], [.24, .115, z + .022], {bevel: .010});
  g.mat(BRONZE); g.box([-.205, -.085, z + .02], [.205, .085, z + .15], {bevel: .008}); g.box([-.222, -.100, z + .02], [.222, .100, z + .032], {bevel: .003});
  for (const s of [-1, 1]) { // two lids, with their hinges
    g.mat(BRONZE); g.box([s * .004, -.094, z + .152], [s * .214, .094, z + .164], {bevel: .004}); g.at(place(s * .109, -.045, z + .164), () => peg(g, [[.007, 0], [.007, .012], [.016, .020], [.017, .030], [.010, .038]], 10));
    for (const v of [.055, .16]) g.at(alongX(s * v, .098, z + .154), () => drum(g, .009, -.022, .022, 7));
    for (const v of [.07, .165]) for (const q of [-1, 1]) {
      const w = q * .235, foot = Math.sqrt(.716 ** 2 - w * w) - .004; g.mat(BRONZE); g.at(place(s * v, w, foot - .006), () => { nut(g, .042, .030); peg(g, [[.013, .029], [.012, .045]], 7); }); g.at(aim([s * v, q * .085, z + .085], [0, q, 0]), () => nut(g, .034, .02));
      g.mat('machCopper'); // From union to union in the open, bent round to a radius of .04.
      g.tube([[s * v, q * .10, z + .085], ...[0, 1, 2, 3, 4].map(i => { const t = i / 4 * PI / 2; return [s * v, w - q * .04 * (1 - Math.sin(t)), z + .045 + .04 * Math.cos(t)]; }), [s * v, w, foot + .03]], .008, 7);
    }
    g.mat(BOLT); for (const q of [-1, 1]) g.at(place(s * .222, q * .100, z + .022), () => nut(g, .026, .016));
    // Eyes for lifting the keep.
    g.at(place(s * .305, 0, z - .006), () => { peg(g, [[.036, 0], [.036, .016]], 14); g.at(aim([0, 0, .062], [1, 0, 0]), () => g.loft(Array.from({length: 13}, (_, i) => { const t = i / 12 * TAU; return Array.from({length: 5}, (_, j) => { const a = j / 5 * TAU, m = .036 + .0125 * Math.cos(a); return [m * Math.cos(t), m * Math.sin(t), .0125 * Math.sin(a)]; }); }), {closeU: true, flip: true})); });
  }
}

// Under each crank a tray of sheet iron with the oil that has come off the rods.
function trays(g) {
  for (const c of CYL) {
    const a = OUT[c.type] - BEARING.cast - .10, w = 1.18, z = FLOOR + .002, H = .030, ring = (d, h) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([p, q], k) => Array.from({length: 4}, (_, i) => { const t = (k + i / 3) * PI / 2, r = .06; return [c.u + p * (a - r) + (r - d) * Math.cos(t), q * (w - r) + (r - d) * Math.sin(t), z + h]; }));
    g.mat('machPlate'); g.loft([ring(-.010, 0), ring(-.012, H - .004), ring(-.006, H), ring(0, H - .004), ring(.008, .004)], {closeU: true});
    g.mat('machGloss'); g.fill(ring(.006, 0).map(p => [p[0], p[1]]), ([x, y]) => [x, y, z + .016], {step: .3});
  }
}

export function drawBed(g) {
  g.step = .34; g.mat(PAINT); girders(g); ends(g); joints(g); holding(g); for (const b of BEARINGS) bearing(g, b.u); trays(g);
}
