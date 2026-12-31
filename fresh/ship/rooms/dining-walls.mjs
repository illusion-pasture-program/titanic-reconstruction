// White Jacobean walls and ceilings of the saloon and reception room, D deck.
// Shapes and heights from The Shipbuilder 1911, Fig. 75 and Plate II.
//
// Everything is drawn in the frame of a wall: x along it, y into the room and
// z up from the floor. The frame leans with the sheer of the deck, so that a
// long wall follows the floor without steps.
import {place, mix} from '../core.mjs';
import {picture, face} from '../joinery.mjs';
import {deckZ} from '../plan.mjs';
import {flatOf, GROUND} from '../overhead.mjs';
import {covered} from '../plaster.mjs';

export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const Z = x => deckZ('D', x);
// H is the plaster, close under the beams of C deck. Olympic's saloon in the yard (Harland &
// Wolff H1544, camera solved with Titanic's own st0377) gives 2.886 +- .018 over the floor for it
// and 2.41 +- .02 for the foot of the girders; the steel ends at 2.846. A height of 3.05 fits the
// two pictures half as well. Until December 2026 it was drawn at 3.095, through the steel.
export const F = .05, H = flatOf('d-dining') + GROUND - .002, GIRDER = 2.42, FOOT = .17, DADO = .90;
export const LIGHT = {w: .64, lo: 1.07, hi: 2.54};
const W = 'jacobean';
const TAU = 2 * Math.PI;

export function frame(p, q) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  return {X: [e[0], e[1], (Z(q[0]) - Z(p[0])) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [p[0], p[1], Z(p[0])], flip: false};
}
export const inWall = (g, p, q, draw) => g.at(frame(p, q), () => draw(Math.hypot(q[0] - p[0], q[1] - p[1])));
// The same for overhead work: x forward from x0, y to port as on the ship.
export const along = (g, x0, x1, draw) => g.at({...frame([x0, 0], [x1, 0])}, () => draw(x1 - x0));

// Plain face of a wall with square openings {a, b, lo, hi}.
export function sheet(g, a, b, holes = [], {y = F, lo = 0, hi = H, mat = W, step = .34} = {}) {
  g.mat(mat);
  g.fill([[-b, lo], [-a, lo], [-a, hi], [-b, hi]], ([u, v]) => [-u, y, v], {step, holes: holes.map(h => [-h.b, h.lo, -h.a, h.hi]), rows: [.2, .4, hi - .35, hi - .15].filter(v => v > lo && v < hi), uv: ([u, v]) => [-u, v]});
}
const gaps = (L, holes, a = 0) => { const out = []; for (const h of [...holes].sort((p, q) => p.a - q.a)) { if (h.a - a > .03) out.push([a, h.a]); a = Math.max(a, h.b); } if (L - a > .03) out.push([a, L]); return out; };
export const runs = (L, holes, z) => gaps(L, holes.filter(h => h.lo < z && h.hi > z));

const RAISED = [[.022, 0], [.022, .010], [.010, .020], [-.004, .015], [-.014, .003], [-.014, 0], [.022, 0]];
export function panel(g, x0, z0, x1, z1, y = F, relief = false) {
  if (x1 - x0 < .1 || z1 - z0 < .1) return;
  g.mat(W);
  picture(g, x0, z0, x1, z1, y, RAISED);
  if (relief) { g.mat('jacobeanPanel'); face(g, x0 + .012, z0 + .012, x1 - .012, z1 - .012, y + .002, (s, t) => [s / (x1 - x0 - .024), t / (z1 - z0 - .024)]); g.mat(W); }
}

const SKIRT = [[.012, 0], [.012, FOOT - .02], [.004, FOOT], [0, FOOT]];
const RAIL = [[0, .80], [.012, .81], [.022, .84], [.045, .855], [.052, .885], [.045, DADO], [0, DADO + .012]];
// The capitals end at 2.60, as on Fig. 75; the cornice fills what is left to the plaster.
const CROWN = [[0, 2.60], [.018, 2.60], [.022, 2.618], [.034, 2.628], [.034, 2.650], [.016, 2.660], [.016, 2.700], [.034, 2.708], [.045, 2.728], [.085, 2.745], [.095, 2.772], [.125, 2.788], [.140, 2.812], [.155, 2.818], [.155, H]];
const UPPER = [[0, 2.645], [.022, 2.645], [.036, 2.664], [.036, 2.680], [.060, 2.705], [.105, 2.728], [.112, 2.762], [.145, 2.788], [.150, H]];
// A moulding along runs of a wall. The room is on the right when going back.
export const course = (g, outline, list, y = F, mat = W) => { g.mat(mat); 
  // Points are shared along the run, so that the light on it stays even.
  for (const [a, b] of list) g.loft(range(a, b, Math.max(2, Math.round((b - a) / .4))).map(x => outline.map(([o, u]) => [x, y + o, u])), {creaseCol: range(0, outline.length - 1, outline.length - 1)});
};
export function lower(g, L, holes = [], {panels = true, y = F, pitch = .95} = {}) {
  const low = runs(L, holes, .5);
  course(g, SKIRT, low, y, 'jacobeanFoot'); course(g, RAIL, low, y);
  if (panels) for (const [a, b] of low) { const n = Math.max(1, Math.round((b - a) / pitch)); for (let i = 0; i < n; i++) panel(g, mix(a, b, i / n) + .09, FOOT + .10, mix(a, b, (i + 1) / n) - .09, .73, y); }
}
export const crown = (g, L, y = F, a = 0) => course(g, CROWN, [[a, L]], y);
// Carved frieze of the end walls, as over the doors in Plate II.
export function friezed(g, a, b, y = F) {
  course(g, [[0, 2.375], [.02, 2.38], [.026, 2.41], [.012, 2.425], [0, 2.425]], [[a, b]], y); course(g, UPPER, [[a, b]], y);
  g.mat('jacobeanFrieze'); const n = Math.max(1, Math.round((b - a) / .50));
  face(g, a, 2.42, b, 2.655, y + .008, (s, t) => [s / (b - a) * n, t / .235]);
}
// The same mouldings along a line on the plan, for walls that bend.
export const bent = (g, pts, which) => { g.mat(which === 'foot' ? 'jacobeanFoot' : W); 
  const outline = {foot: SKIRT, rail: RAIL, crown: CROWN}[which], n = pts.length, left = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const mitre = pts.map((p, i) => { const a = left(pts[Math.max(0, i - 1)], pts[Math.max(1, i)]), b = left(pts[Math.min(n - 2, i)], pts[Math.min(n - 1, i + 1)]), m = [a[0] + b[0], a[1] + b[1]], k = 2 / (m[0] ** 2 + m[1] ** 2); return [m[0] * k, m[1] * k]; });
  const line = [];
  for (let i = 0; i < n - 1; i++) { const k = Math.max(1, Math.round(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / .24)); for (let j = i ? 1 : 0; j <= k; j++) line.push([0, 1].flatMap(q => [mix(pts[i][q], pts[i + 1][q], j / k), mix(mitre[i][q], mitre[i + 1][q], j / k)])); }
  g.loft(line.map(([x, mx, y, my]) => outline.map(([o, u]) => [x + mx * o, y + my * o, Z(x) + u])), {creaseCol: range(0, outline.length - 1, outline.length - 1)});
};

// Fluted pilaster on a carved die and a panelled pedestal, Fig. 75.
export function pilaster(g, x, w = .22, {y = F, top = 2.60, proud = .055, crownTo = true, upper = CROWN} = {}) {
  const h = w / 2, b = {bevel: .005, skip: '-y'};
  g.mat(W);
  g.box([x - h - .03, y, 0], [x + h + .03, y + proud + .04, .22], b);
  g.box([x - h - .012, y, .22], [x + h + .012, y + proud + .018, .80], {skip: '-y', step: .2});
  picture(g, x - h + .035, .30, x + h - .035, .73, y + proud + .018, [[.012, 0], [.008, .008], [0, .005], [-.006, 0], [.012, 0]]);
  g.box([x - h - .04, y, .80], [x + h + .04, y + proud + .05, DADO + .01], b);
  g.box([x - h, y, DADO + .01], [x + h, y + proud + .006, 1.30], {skip: '-y', step: .14});
  g.mat('jacobeanFrieze'); face(g, x - h + .025, .95, x + h - .025, 1.27, y + proud + .009, (s, t) => [.02 + t / .32 * .46, .08 + s / (w - .05) * .84]); g.mat(W);
  g.box([x - h - .025, y, 1.30], [x + h + .025, y + proud + .03, 1.36], b);
  const n = Math.max(3, Math.round(w / .045)), f = (w - .02) / n, z0 = 1.36, z1 = top - .13;
  const sect = d => {
    const p = [[x + h, y], [x + h, y + proud]];
    for (let i = n - 1; i >= 0; i--) { const c = x - h + .01 + f * (i + .5); for (const q of range(0, Math.PI, 3)) p.push([c + f * .36 * Math.cos(q), y + proud - f * .42 * d * Math.sin(q)]); }
    p.push([x - h, y + proud], [x - h, y]); return p;
  };
  const rows = [[z0, 0], [z0 + .05, 0], [z0 + .075, 1], [mix(z0, z1, .5), 1], [z1 - .075, 1], [z1 - .05, 0], [z1, 0]], N = sect(0).length;
  g.loft(rows.map(([z, d]) => sect(d).map(p => [p[0], p[1], z])), {creaseCol: range(1, N - 2, N - 3), uv: (i, j) => [x + j * .01, rows[i][0]]});
  const path = o => [[x + h + o, y, 0], [x + h + o, y + proud + o, 0], [x - h - o, y + proud + o, 0], [x - h - o, y, 0]];
  g.mould([[0, z1], [.014, z1], [.014, z1 + .02], [.004, z1 + .03], [.004, z1 + .055], [.03, z1 + .085], [.036, z1 + .095], [.036, top], [0, top]], path(0));
  if (crownTo) g.mould(upper.filter(p => p[1] >= top - .01), path(.004));
}

// --- arches -----------------------------------------------------------------
export const arcOf = (x, z, r, n = 14) => range(0, Math.PI, n).map(q => [x + r * Math.cos(q), z + r * Math.sin(q)]);
// What is left of a square opening round a round head.
export function spandrels(g, x, r, z, y, back = false) {
  const arc = arcOf(x, z, r, 12), top = z + r;
  for (const e of [-1, 1]) {
    const half = e > 0 ? arc.slice(0, 7) : arc.slice(6), poly = e > 0 ? [...half, [x + r, top]] : [[x - r, top], ...half];
    // Drawn as a fan from the corner, which every point of the arc can see.
    const c = [x + e * r, top], n = [0, back ? -1 : 1, 0], v = p => g.vertex([p[0], y, p[1]], n, [p[0], p[1]]), o = v(c), ring = half.map(v);
    void poly;
    for (let i = 1; i < ring.length; i++) back ? g.tri(o, ring[i], ring[i - 1]) : g.tri(o, ring[i - 1], ring[i]);
  }
}
// Architrave, imposts and keystone round an arch.
export function archivolt(g, x, r, z0, z, y, {w = .085, key = true, jambs = true} = {}) {
  g.mat(W);
  const outline = [[0, 0], [0, .022], [w * .35, .022], [w * .4, .034], [w * .8, .040], [w, .026], [w, 0]], n = 18;
  const at = (q, o, u) => [x + (r + o) * Math.cos(q), y + u, z + (r + o) * Math.sin(q)], foot = e => k => outline.map(([o, u]) => [x + e * (r + o), y + u, k]);
  const crease = {creaseCol: range(0, 6, 6), flip: true}, legs = range(0, .85, 3).map(t => mix(z0, z, t));
  g.loft([...(jambs ? legs.map(foot(1)) : []), ...range(0, Math.PI, n).map(q => outline.map(([o, u]) => at(q, o, u))), ...(jambs ? [...legs].reverse().map(foot(-1)) : [])], crease);
  if (jambs) for (const e of [-1, 1]) g.box([x + e * r - (e < 0 ? w + .02 : 0), y, z - .035], [x + e * r + (e > 0 ? w + .02 : 0), y + .055, z + .02], {bevel: .006, skip: '-y'});
  if (key) g.loft([[z + r - .015, .042, .055], [z + r + w + .035, .060, .085]].map(([v, h, d]) => [[x + h, y, v], [x + h, y + d, v], [x - h, y + d, v], [x - h, y, v]]), {creaseCol: [1, 2]});
}
// Fluted shell in the head of a niche.
export function shell(g, x, r, z, y, deep = .10, ribs = 13) {
  const N = ribs * 4, rows = range(.06, 1, 6).map(t => range(0, Math.PI, N).map((q, j) => {
    const lip = t > .98 ? .006 : 0, wave = .020 * t * Math.abs(Math.sin(j / 4 * Math.PI));
    return [x + (r - lip) * t * Math.cos(q), y - deep * Math.sqrt(Math.max(0, 1 - .92 * t * t)) + wave, z + (r - lip) * t * Math.sin(q)];
  }));
  g.mat(W);
  g.loft(rows, {creaseCol: range(4, N - 4, ribs - 2)});
  g.at(place(x, y - deep * .9, z), () => g.loft(range(0, 1, 4).map(t => range(0, Math.PI, 10).map(q => [.075 * Math.cos(t * 1.5) * Math.cos(q), .06 * Math.sin(t * 1.5) + .01, .075 * Math.cos(t * 1.5) * Math.sin(q)])), {flip: true}));
}
// Curled ornament for the corners over an arch.
function curls(g, x, r, z, y) {
  for (const e of [-1, 1]) for (const [u, v, k, spin] of [[.86, .80, .062, 1], [.94, .48, .036, -1], [.55, .95, .036, -1]]) g.tube(range(0, 1, 14).map(t => { const a = spin * e * t * 7.6 + 1, q = k * (1 - .8 * t); return [x + e * r * u + q * Math.cos(a), y + .006, z + r * v + q * Math.sin(a)]; }), .008, 5);
}

// Cupboard under a shell, with a serving shelf below it: Fig. 75.
export function niche(g, x, w) {
  const r = w / 2 - .09, z = 2.02, y = F, t = .09;
  // The opening itself is left out of the wall by the caller.
  g.mat(W); spandrels(g, x, r, z, y);
  for (const e of [-1, 1]) sheet(g, x + (e < 0 ? -w / 2 : r), x + (e < 0 ? -r : w / 2), [], {lo: DADO, hi: z + r});
  archivolt(g, x, r, DADO + .02, z, y, {w: .075});
  // Reveal and shell.
  g.mat(W);
  g.loft([...arcOf(x, z, r, 14)].map(p => [[p[0], y, p[1]], [p[0], y - .03, p[1]]]), {});
  shell(g, x, r, z, y - .02, .085);
  curls(g, x, r, z, y);
  g.mat(W);
  g.box([x - r, y - t, z - .05], [x + r, y - .005, z], {bevel: .006});
  // A pair of panelled doors.
  for (const e of [-1, 1]) {
    const a = e < 0 ? x - r : x + .004, b = e < 0 ? x - .004 : x + r;
    face(g, a, DADO, b, z - .05, y - .045);
    panel(g, a + .055, DADO + .09, b - .055, z - .12, y - .045);
    g.mat('brass'); g.at(place(x + e * .035, y - .03, 1.42), () => g.turn([[0, -.014], [.012, -.008], [.014, 0], [.012, .008], [0, .014]], 8)); g.mat(W);
  }
  for (const e of [-1, 1]) g.quad([x + e * r, y - .045, DADO], e < 0 ? [0, .045, 0] : [0, 0, z - DADO - .05], e < 0 ? [0, 0, z - DADO - .05] : [0, .045, 0]);
  // Shelf with rounded ends on a scrolled bracket.
  const s = w / 2 + .02, d = .27, ring = [[x + s, y], ...range(0, Math.PI / 2, 5).map(q => [x + s - .1 + .1 * Math.cos(q), y + d - .1 + .1 * Math.sin(q)]), ...range(Math.PI / 2, Math.PI, 5).map(q => [x - s + .1 + .1 * Math.cos(q), y + d - .1 + .1 * Math.sin(q)]), [x - s, y]];
  g.mould([[0, .855], [.012, .862], [.022, .885], [.022, .905], [.012, .915], [0, .915]], ring.map(p => [...p, 0]));
  g.fill(ring, ([u, v]) => [u, v, .915], {step: .4}); g.fill(ring, ([u, v]) => [u, v, .855], {step: .4, flip: true});
  const c = range(0, 1, 12).map(k => [y + .015 + .17 * (1 - k) ** 1.5 + .025 * Math.sin(k * 8) * (1 - k * .5), .855 - .50 * k]);
  g.loft(c.map(([o, v], i) => { const h = .07 - .03 * i / 12; return [[x - h, y, v], [x - h, o, v], [x + h, o, v], [x + h, y, v]]; }), {creaseCol: [1, 2]});
}

// Leaded light in a white casement, set in a square opening of width `o`.
export function leaded(g, x, {w = LIGHT.w, lo = LIGHT.lo, hi = LIGHT.hi, y = F, handle = 1} = {}) {
  const h = w / 2, d = .045, o = .05, b = {bevel: .005, skip: '-y'};
  g.mat(W);
  // Architrave, then the frame of the casement a little way back.
  picture(g, x - h - o, lo - o, x + h + o, hi + o, y, [[0, -.05], [0, .014], [.030, .022], [.046, .012], [.046, 0], [0, -.05]]);
  g.box([x - h - o, y - d - .02, lo - o], [x - h + .006, y - d + .014, hi + o], b); g.box([x + h - .006, y - d - .02, lo - o], [x + h + o, y - d + .014, hi + o], b);
  g.box([x - h, y - d - .02, lo - o], [x + h, y - d + .014, lo + .006], b); g.box([x - h, y - d - .02, hi - .006], [x + h, y - d + .014, hi + o], b);
  // The front of leaded glass is its weather side: its daylight is worked out for that.
  g.mat('diningGlass');
  g.quad([x - h, y - d - .004, lo], [w, 0, 0], [0, 0, hi - lo], {step: .16, uv: (s, t) => [1 - s / w, t / (hi - lo)]});
  g.mat('bronze');
  if (handle) g.at(place(x + handle * (h + .02), y - d + .014, 1.72), () => { g.tube([[0, 0, 0], [0, .022, 0], [0, .028, -.03], [handle * .012, .024, -.10]], .007, 6, {caps: true}); });
}
export const holeOf = (x, {w = LIGHT.w, lo = LIGHT.lo, hi = LIGHT.hi} = {}) => ({a: x - w / 2 - .05, b: x + w / 2 + .05, lo: lo - .05, hi: hi + .05});
// Light with a round head, for the reception room.
export function archedLight(g, x, r, lo, z, y = F) {
  g.mat(W); spandrels(g, x, r, z, y); archivolt(g, x, r, lo, z, y);
  g.loft([[x - r, lo], ...arcOf(x, z, r, 14).reverse(), [x + r, lo]].reverse().map(p => [[p[0], y, p[1]], [p[0], y - .06, p[1]]]), {creaseRow: [1, 15]});
  g.box([x - r - .11, y, lo - .05], [x + r + .11, y + .06, lo], {bevel: .006, skip: '-y'});
  g.mat('diningGlass');
  const ring = [[x + r, lo], ...arcOf(x, z, r, 14), [x - r, lo]];
  g.fill(ring, ([u, v]) => [u, y - .05, v], {step: .16, uv: ([u, v]) => [(u - x + r) / (2 * r), (v - lo) / (z + r - lo)]});
}

// Walls with a row of arches, open to the next room or blind.
export function arcade(g, list, {r = .43, z0 = DADO + .04, z = 1.76, y = F, open = true, back = false} = {}) {
  for (const x of list) {
    g.mat(W); spandrels(g, x, r, z, y);
    archivolt(g, x, r, z0, z, y);
    const ring = [[x - r, z0], ...arcOf(x, z, r, 14).reverse(), [x + r, z0]].reverse();
    g.mat(W);
    g.loft(ring.map(p => [[p[0], y, p[1]], [p[0], y - (open ? F : .035), p[1]]]), {creaseRow: [1, ring.length - 2]});
    // Under a blind arch the sill reaches back to the panel.
    g.box([x - r - .10, y - (open ? .01 : .045), Math.min(z0 - .045, DADO - .01)], [x + r + .10, y + .05, z0], {bevel: .006, skip: '-y'});
    if (!open) {
      const f = [[x + r, z0], ...arcOf(x, z, r, 14), [x - r, z0]];
      g.fill(f.map(p => [-p[0], p[1]]), ([u, v]) => [-u, y - .035, v], {step: .3});
      if (back) { shell(g, x, r, z, y - .002, .032, 11); g.box([x - r, y - .035, z - .03], [x + r, y - .005, z + .005], {bevel: .004}); }
      panel(g, x - r + .11, z0 + .10, x + r - .11, z - (back ? .12 : -.12), y - .035);
    }
  }
}
export const archHole = (x, {r = .43, z0 = DADO + .04, z = 1.76} = {}) => ({a: x - r, b: x + r, lo: z0, hi: z + r});

// Surround of a doorway in the frame of a wall.
export function surround(g, a, b, h, y = F, w = .12) {
  g.mat(W);
  g.mould([[0, -.05], [0, .024], [w * .3, .024], [w * .34, .034], [w * .8, .040], [w, .052], [w, 0], [w, -.05], [0, -.05]], [[a, y, 0], [a, y, h], [b, y, h], [b, y, 0]], {up: [0, 1, 0], step: .6});
}
// A whole plain wall: pilasters at the ends and between panels.
export function wall(g, L, {holes = [], ext = [0, 0], pitch = 1.0, relief = true, carved = false, posts = true, trim = true, y = F} = {}) {
  sheet(g, -ext[0], L + ext[1], holes, {y});
  lower(g, L, holes, {y, pitch});
  for (const h of holes) if (h.lo < .1 && !h.bare) surround(g, h.a, h.b, h.hi, y);
  const top = carved ? 2.375 : 2.60;
  for (const [a, b] of runs(L, holes.map(h => h.lo < .1 ? {...h, a: h.a - .13, b: h.b + .13} : h), 1.6)) {
    const w = b - a; if (w < .22) continue;
    if (w < .5 || !posts) { if (w > .3) panel(g, a + .08, DADO + .1, b - .08, top - .1, y, relief && w > .5); else if (posts) pilaster(g, (a + b) / 2, Math.min(.2, w - .06), {y, top, upper: carved ? UPPER : CROWN}); continue; }
    pilaster(g, a + .14, .2, {y, top, upper: carved ? UPPER : CROWN}); pilaster(g, b - .14, .2, {y, top, upper: carved ? UPPER : CROWN});
    const n = Math.max(1, Math.round((w - .56) / pitch));
    for (let i = 0; i < n; i++) panel(g, mix(a + .28, b - .28, i / n) + .06, DADO + .10, mix(a + .28, b - .28, (i + 1) / n) - .06, top - .10, y, relief);
  }
  for (const h of holes) if (h.hi < top - .28) panel(g, h.a + .04, h.hi + .16, h.b - .04, top - .06, y);
  // Over a taller opening only a strip of wall shows between surround and crown. The points of the
  // sheet lie buried in both, where it is dark, so the strip is a fascia with points of its own.
  else if (h.lo < .1 && h.hi + .14 < top) { g.mat(W); const z0 = h.hi + .125, z1 = top - .005; g.box([h.a - .10, y - .02, z0], [h.b + .10, y + .012, z1], {bevel: .004, skip: '-y', step: .4}); }
  if (trim) { if (carved) friezed(g, -ext[0], L + ext[1], y); else course(g, CROWN, [[-ext[0], L + ext[1]]], y); }
}

// --- ceilings ----------------------------------------------------------------
const RIB = [[.036, 0], [.031, .023], [.014, .017], [-.014, .017], [-.031, .023], [-.036, 0]];
// Open ribs need points between their ends, which lie buried in other ribs.
export const rib = (g, pts, closed = false, z = H) => g.mould(RIB, pts.map(p => [...p, z]), {closed, up: [0, 0, -1], step: closed ? .7 : .18});
const oval = (x, y, a, b, n = 22) => range(0, TAU, n).slice(0, n).map(q => [x + a * Math.cos(q), y + b * Math.sin(q)]);
export const wreath = (g, x, y, r) => {
  g.mat('jacobeanCeiling');
  g.mould([[.015, 0], [.008, .015], [-.008, .015], [-.015, 0]], oval(x, y, r, r, 18).map(p => [...p, H]), {closed: true, up: [0, 0, -1], step: .7});
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .2; g.tube(range(0, 1, 5).map(t => { const q = a + .30 * t, k = r + .045 * Math.sin(t * 3.1) + .012; return [x + k * Math.cos(q), y + k * Math.sin(q), H - .008]; }), .009, 4); }
};
// Curve from a girder up to the ceiling. `e` is the side of the girder it stands on. Its ribs
// stand in plaster.mjs. Of the curves tried, this one alone lays the loops of H1544 and st0377
// out evenly about their own middle line.
export const COVE = {out: .12, wide: .60, z: 2.62};
export const onCove = (y, e) => covered({y, e, ...COVE, H});
const covePoint = (y, e, t) => [y + e * (COVE.out + COVE.wide * (1 - Math.cos(t * Math.PI / 2))), COVE.z + (H - COVE.z) * Math.sin(t * Math.PI / 2)];
export function cove(g, L, y, e) {
  g.mat('jacobeanCeiling');
  const n = Math.max(1, Math.round(L / .4));
  g.loft(range(0, 1, 8).map(t => { const [u, z] = covePoint(y, e, t); return range(0, L, n).map(x => [x, u, z]); }), {flip: e > 0});
}
// `crown`: the side on which it meets a flat ceiling with a cornice and has no cove, as over
// the recessed bays in H1545.
export function girder(g, L, y, {sides = [-1, 1], crown: flat = 0} = {}) {
  g.mat(W);
  const half = [[.070, 0], [.095, .012], [.100, .049], [.115, .061], [.115, .135], [.140, .155], [.150, .180], [.132, .198], [COVE.out - .01, .201]];
  const cornice = [...half.slice(0, 4), [.115, .215], [.132, .225], [.140, .245], [.180, .270], [.190, .305], [.235, .335], [.250, .375], [.268, .385], [.268, H - GIRDER]];
  const s = e => (e === flat ? cornice : half).map(([o, u]) => [e * o, GIRDER + u]);
  overhead(g, L, y, [...(sides.includes(-1) ? s(-1).reverse() : [[-.07, GIRDER]]), ...(sides.includes(1) ? s(1) : [[.07, GIRDER]])]);
}
// A cased beam over the room: outline [across, up] from starboard, down, round
// and up to port. Points are shared along it for even light.
export function overhead(g, L, y, outline) {
  g.mat(W);
  g.loft(range(0, L, Math.max(2, Math.round(L / .45))).map(x => outline.map(([o, u]) => [x, y + o, u])), {creaseCol: range(0, outline.length - 1, outline.length - 1)});
}
