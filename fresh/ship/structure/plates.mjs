// The shell as she was built: a list of plates.
//
//   plates()                 every plate, both sides
//   edges(k, x)              strake k at x: what is seen of it, and where it really ends
//   faceAt(x, z, side)       how far the steel stands out from the hull's form there
//   onPlate(x, z, side, off) a point on it, and `off` metres before it
//   draw(g, side, paint, …)  draws them; hull.mjs has nothing else to show there
//
// A plate has a strake, a side, two ends, a thickness and a layer. The visible hull is
// these plates, and the same list is what is exported. No seam, step or hole is laid on:
// a seam is where one plate ends, a hole is cut.
//
// In and out: V T R P M and X stand one thickness outside, W U S Q N lie on the frames;
// Y is the outer of two and its foot covers the top of X. The outer face of an inner
// plate is the hull's form (`half`). Seams lap by .23 (crew/runs/shell.json, `laps`),
// butts by .28, or .69 under six rows, the forward plate outside with its free edge aft
// (from amidships forward in X the after plate, TURNED in sizes.mjs); in the doubled band
// the plates of Y meet edge to edge under a strap.
//
// The bottom (strakes A to L), decks and bulkheads are in flats.mjs; everything together,
// with frames and beams, in list.mjs, which also says what is MISSING.
import {readFileSync} from 'node:fs';
import {ringOf} from './lights.mjs';
import {mix, unit} from '../core.mjs';
import {half, outward, aftEnd, foreEnd, sheet} from '../sheets.mjs';
import {plan} from '../plan.mjs';
import {FRAMES} from '../steel.mjs';
import {foot, tall, topY, butts, strapped, OUTER, ORDER, ROWS, BREAKS} from '../plating.mjs';
import {head} from '../hull.mjs'; // each reads the other, so only inside functions

import {AFT, STEM, SEAM, LAP, ROWLAP, TURNED, EASE, MOORING, BORE} from './sizes.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), outer = k => OUTER.includes(k);
export const strakes = () => [...ORDER].filter(k => k >= 'M');
const below = k => ORDER[ORDER.indexOf(k) - 1], above = k => ORDER[ORDER.indexOf(k) + 1];

// Where a strake is seen, and where its plate really ends under its neighbours.
const known = new Map(); // asked several times for every corner of the net
export function edges(k, x) { const n = k + x; let e = known.get(n); if (!e) known.set(n, e = found(k, x)); return e; }
function found(k, x) {
  if (outer(k)) { const a = foot(k, x), b = a + tall(k, x); return {seen: [a, b], real: [a, k === 'X' ? b + SEAM : b]}; }
  const lo = foot(below(k), x) + tall(below(k), x), hi = k === 'Z' ? head(x) : foot(above(k), x);
  return {seen: [lo, Math.max(lo, hi)], real: [lo - SEAM, k === 'Z' ? hi : hi + SEAM]};
}
// How far the outer face of a strake stands from the hull's form, without its butts. At
// AFT, where the plates end for the present, they run out into the skin of the counter.
// Beyond the doubled band, abaft 31.95 and forward of 218.26, Z laps over the upper edge of Y,
// not Y over Z: H1559 and H1560 show a dark seam there, the shadow under the plate above.
// `over` is how far that has come about: all within half a metre of the end of the band.
export const over = x => { const [a, b] = ROWS.ends.Y.x; return clamp(Math.max(a - x, x - b) / .5, 0, 1); };
export const base = (p, x, z) => (p.strake === 'Z' ? over(x) * 2 * p.thick * clamp(1 - (z - topY(x) - .05) / .4, 0, 1) : !outer(p.strake) ? 0 : p.strake === 'Y' ? p.thick * (1 + clamp(1 - (z - foot('Y', x) - SEAM) / .3, 0, 1)) : p.thick) * clamp((x - AFT) / 1.5, 0, 1);
// Thickness of a plate, one from butt to butt: 1 in amidships, .7 and .6 toward the ends,
// in whole twentieths of an inch. Where it steps down is inferred (scantlings.json).
const SIZES = JSON.parse(readFileSync(new URL('../../crew/runs/scantlings.json', import.meta.url), 'utf8')).shell, taper = SIZES.thickness.stations;
export const twentieths = x => { const i = clamp(taper.findIndex(s => s.x >= x), 1, taper.length - 1), [a, b] = [taper[i - 1], taper[i]]; return Math.round(mix(a.t20, b.t20, clamp((x - a.x) / (b.x - a.x), 0, 1))); };

// Openings, each a ring of [x, z] in side view.
const oval = (x, z, w, h, n, e = 1) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI, f = v => Math.sign(v) * Math.abs(v) ** e; return [x + w * f(Math.cos(t)), z + h * f(Math.sin(t))]; });
const within = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > z !== R[j][1] > z && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
// A gangway door: straight sides, the upper corners rounded by .1, the lower ones all but sharp
// (st0406, Titanic; Olympic to port the same). `k` metres larger all round. It was an oval drawn
// out square, whose corners ran round for .3.
export const doorRing = (d, k = 0) => { const a = d.w / 2 + k, h = d.h / 2 + k, bow = (x, z, r, t0) => [0, 1, 2, 3, 4].map(i => { const t = t0 + i * Math.PI / 8; return [d.x + x + r * Math.cos(t), d.z + z + r * Math.sin(t)]; }), r = Math.max(.02, .1 + k), q = Math.max(.01, .03 + k); return [...bow(a - r, h - r, r, 0), ...bow(r - a, h - r, r, Math.PI / 2), ...bow(q - a, q - h, q, Math.PI), ...bow(a - q, q - h, q, 1.5 * Math.PI)]; };
const boxed = (id, ring) => { const X = ring.map(p => p[0]), Z = ring.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z); return {id, x: (a + b) / 2, z: (c + d) / 2, w: (b - a) / 2, h: (d - c) / 2, ring}; };
const openings = side => [
  ...plan.ports.filter(p => Math.sign(p.y) === side).map(p => boxed(p.id, ringOf(p))), // round, as in the Big Piece: structure/lights.mjs
  ...plan.gangways.doors.filter(d => d.side === side).map(d => boxed(d.id, doorRing(d))),
  boxed('hawse', plan.bow.hawse),
  ...MOORING.map(([x, z], i) => boxed('mooring-' + i, oval(x, z, BORE + .004, BORE + .004, 20))),
];

// The edge that shows at a lapped end stands at a frame, whose row is the last of the lap's
// own, and the lap fills the space on its far side; so a light can stand close beside the edge.
// The owner's detail of a photograph shows it, and the 91 edges read on Titanic gather there
// by themselves (.08 abaft a frame, .31 where chance gives .18). A strapped end stands midway
// between two frames. All keep clear of the openings. An end that a rule has placed goes at
// most three frames to the nearest such place, one from a photograph less than one space.
// The edge lies .05 past the row, a head's half breadth and its landing. The largest lights, .71
// wide in a space of .915, leave .10 to the frame, so .05 is left between hole and edge.
const EDGE = .05, mids = FRAMES.slice(1).map((f, i) => (f.x + FRAMES[i].x) / 2), inside = ([a, b], x) => x > a && x < b;
// Butts closed by six rows of heads that stand proud; elsewhere the rivets are flush.
export const sixRows = b => !strapped(b) && !!ROWS.ends[b.strake] && [b.strake, b.strake + ' forward'].some(k => ROWS.ends[k] && inside([ROWS.ends[k].x[0], ROWS.ends[k].x[1] - ({Y: 1.5, W: 1}[b.strake] ?? 0)], b.x));
// How broad the lap is, and which of the two plates lies outside.
const laid = b => ({...b, lap: sixRows(b) ? ROWLAP : LAP, turned: !strapped(b) && !!TURNED[b.strake] && inside(TURNED[b.strake], b.x)});
function settle(b, holes) {
  const places = strapped(b) ? mids : FRAMES.map(f => f.x + (laid({...b, x: f.x}).turned ? EDGE : -EDGE)), most = b.status === 'photograph' ? .9 : 2.8;
  const free = x => { const {lap, turned} = laid({...b, x}), [p, q] = turned ? [x - lap, x] : [x, x + lap], [lo, hi] = edges(b.strake, x).seen; return !holes.some(h => h.z + h.h > lo && h.z - h.h < hi && h.x + h.w > p - .04 && h.x - h.w < q + .04); };
  const x = places.filter(x => Math.abs(x - b.x) < most).sort((p, q) => Math.abs(p - b.x) - Math.abs(q - b.x)).find(free) ?? b.x; return laid({...b, x, moved: x - b.x});
}
// No yard put a plate of 3 m into the middle of a strake: where an end by rule falls
// within SHORT of its neighbour, it goes, unless the plate left would be over LONG.
const SHORT = 4.5, LONG = 13.5;
function spaced(L) {
  for (let again = true; again;) {
    again = false;
    for (let i = 1; i < L.length - 1; i++) {
      if (L[i].status === 'photograph') continue; const a = L[i].x - L[i - 1].x, b = L[i + 1].x - L[i].x;
      if (Math.min(a, b) < SHORT && a + b < LONG) { L.splice(i, 1); again = true; break; }
    }
  }
  return L;
}

let made;
export function plates() {
  if (made) return made; made = [];
  for (const side of [-1, 1]) {
    const word = side > 0 ? 'port' : 'starboard', holes = openings(side), all = butts(word);
    for (const k of strakes()) {
      const B = all.filter(b => b.strake === k && b.x > AFT + 1 && b.x < STEM - 2).map(b => settle(b, holes)).sort((a, b) => a.x - b.x);
      const ends = spaced([{x: AFT, status: 'inferred', cut: true}, ...B, {x: STEM, status: 'measured', stem: true}]);
      for (let i = 1; i < ends.length; i++) {
        const a = ends[i - 1], b = ends[i], lapped = !b.stem && !strapped(b), t20 = twentieths((a.x + b.x) / 2);
        const p = {id: `shell/${k}/${word}/${i}`, strake: k, side, x: [a.turned && !strapped(a) ? a.x - a.lap : a.x, b.x + (lapped && !b.turned ? b.lap : 0)], aft: a, fore: b, layer: k === 'Y' ? 'outer of two' : k === 'Z' ? 'inner of two' : outer(k) ? 'outer' : 'inner', t20, thick: t20 * .00127, rides: i > 1 && !strapped(a) && !a.turned ? twentieths((ends[i - 2].x + a.x) / 2) * .00127 : 0, ridesFore: lapped && b.turned ? twentieths((b.x + ends[i + 1].x) / 2) * .00127 : 0, status: a.status === 'photograph' && b.status === 'photograph' ? 'photograph' : 'inferred'};
        p.holes = holes.filter(h => { const [lo, hi] = edges(k, clamp(h.x, AFT, STEM)).real; return h.x + h.w > p.x[0] && h.x - h.w < p.x[1] && h.z + h.h > lo && h.z - h.h < hi; });
        made.push(p);
      }
    }
  }
  return made;
}

// The after end of a plate rides over the one abaft of it, then comes down to the frames;
// where the butt is turned it is the fore end that rides, over the plate before it.
const rides = p => p.rides > 0;
// (`sheet` rounds to the millimetre: its first column may lie a hair abaft of the end.)
const bump = (p, x) => (!rides(p) || x < p.aft.x - .0008 ? 0 : p.rides * clamp(1 - (x - p.aft.x - p.aft.lap) / EASE, 0, 1)) + (!p.ridesFore || x > p.fore.x + .0008 ? 0 : p.ridesFore * clamp(1 - (p.fore.x - p.fore.lap - x) / EASE, 0, 1));
// Where along x a plate bends for its laps.
export const steps = p => [...(rides(p) ? [p.aft.x, p.aft.x + p.aft.lap, p.aft.x + p.aft.lap + EASE] : []), ...(p.ridesFore ? [p.fore.x - p.fore.lap - EASE, p.fore.x - p.fore.lap, p.fore.x] : [])];
// Under the edge of an outer strake the lap of an inner one is thinned away, or the outer
// plate would not lie down on it. Left at its full thickness it stood level with that edge, and
// the dark line of the seam broke off for the length of every lap.
export const SCARPH = .25;
const scarph = (p, x, z) => { if (outer(p.strake)) return 1; const [a, b] = edges(p.strake, x).seen; return clamp(((p.strake === 'Z' ? z - a : Math.min(z - a, b - z)) - .05) / (SCARPH - .05), 0, 1); };
export const face = (p, x, z) => { const o = bump(p, x); return base(p, x, z) + (o && o * scarph(p, x, z)); };
let row; const rows = () => { if (!row) { row = {}; for (const p of plates()) (row[p.side + p.strake] ??= []).push(p); } return row; };
export function plateAt(x, z, side) {
  if (x < AFT) return null;
  for (const k of strakes()) { const [a, b] = edges(k, x).seen; if (z >= a && z < b) return rows()[side + k].find(p => x >= p.aft.x && x < p.fore.x) ?? null; }
  return null;
}
export const faceAt = (x, z, side) => { const p = plateAt(x, z, side); return p ? face(p, x, z) : 0; };
// Places along x where the face of a strake bends: a strip laid on it bends there too.
export const bends = (k, side, a, b) => (rows()[side + k] ?? []).flatMap(p => [...(rides(p) ? [p.aft.x - .002] : []), ...steps(p), ...(p.ridesFore ? [p.fore.x - .002, p.fore.x + .002] : [])]).map(x => Math.ceil(x * 1000) / 1000).filter(x => x > a + .002 && x < b - .002);

const normal = (x, z) => outward(clamp(x, aftEnd(z) + .02, foreEnd(z) - .02), z);
const point = (x, z, o) => { const u = clamp(x, aftEnd(z), foreEnd(z)), n = normal(u, z); return [u + n[0] * o, -half(u, z) + n[1] * o, z + n[2] * o]; };
// The way the edge of a plate faces: square to its face, along the side. `x` and `z` are that
// way in side view. Tilted outward, as these normals once were, the edges mirrored the sun and
// stood nearly white in the black (st0406, the camera of `shell-side`).
export const edgeWay = (x, z, [a, b]) => { const h = .01 / Math.hypot(a, b), p = point(x - a * h, z - b * h, 0), q = point(x + a * h, z + b * h, 0), d = q.map((v, i) => v - p[i]); return Math.hypot(...d) > 1e-6 ? unit(d) : unit([a, 0, b]); };
export const onPlate = (x, z, side, off = 0) => point(x, z, faceAt(x, z, side) + off);

// Draws the plates of one side, always as starboard: `both` mirrors port. `bands` is the
// paint from below, [{mat, from(x), to(x)}]: one plate may carry two colours.
export function draw(to, side, mat, bands, xs) {
  // Nothing of no size: at the stem the plates draw in to one line.
  const at = new Map(), g = Object.create(to); g.vertex = (p, n, uv) => { const i = to.vertex(p, n, uv); at.set(i, p); return i; };
  const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) > 1e-4;
  g.tri = (a, b, c) => { const [p, q, r] = [a, b, c].map(i => at.get(i)); if (far(p, q) && far(q, r) && far(r, p) && ![p, q, r].every(v => v[0] > STEM - 9 && v[0] > foreEnd(v[2]) - 1e-4)) to.tri(a, b, c); };
  // The thickness of a plate along a line of its edge; it turns to `n` whichever way the line runs.
  const wall = (p, L, n, deep) => {
    if (L.length < 2) return; to.mat(edge); const V = [0, 1].map(d => L.map(([x, z]) => g.vertex(point(x, z, face(p, x, z) - d * deep(x, z)), n(x, z), [x, z + d * .03])));
    for (let i = 1; i < L.length; i++) {
      // Asked of both halves: where the thickness runs out to nothing one of them has no size.
      const [a, b, c, d] = [V[0][i - 1], V[1][i], V[0][i], V[1][i - 1]], [A, B, C, D] = [a, b, c, d].map(v => at.get(v)), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - D[k]), N = n(...L[i]);
      const turned = (u[1] * w[2] - u[2] * w[1]) * N[0] + (u[2] * w[0] - u[0] * w[2]) * N[1] + (u[0] * w[1] - u[1] * w[0]) * N[2] < 0;
      if (turned) { g.tri(a, c, b); g.tri(a, b, d); } else { g.tri(a, b, c); g.tri(a, d, b); }
    }
    to.mat(mat);
  };
  // In every near photograph of the side (st0061, st0074, st0406, H1560) a lap and a butt are one
  // whole black line, darker than the black paint: the caulked edge of the plate, an inch high,
  // stands in its own shadow and mirrors nothing. Painted like the side it took the sky or the sea
  // and was lost, or lay on the black as a pale hair. In the white it is shaded by the light alone.
  const edge = mat === 'white' ? mat : 'hullGap';
  // The shadow under a lap. Forward, where a dot of st0061 is .023 broad, the line is two dots,
  // .045: the inch of the edge and as much again on the plate below, which it shades in any light.
  // A butt is the end of a plate riding over the next, and hers are as dark as the laps: it has the
  // same strip on the plate before its edge, `way` -1 abaft of it or 1 before it (0: a lap, below).
  // Where a lap is thinned away the edge has no height and shades nothing: `size` is the part of
  // it that is left. At its full breadth there the strip looked out from behind the riding plate
  // as a black tick at the head and foot of every butt (st0406 has none).
  // The breadth from the step itself: a ledge of height h over an upright plate takes from it as much
  // of the light of the sky as a black strip of .77 h, and up to 1.5 h with the sun high; .022 is .87
  // of the inch of one plate. Measured as breadth of black, step and shade together, hers and ours:
  // foot of V .033 and .031 in st0406, foot of Y and X .027 to .044 in st0139 with ours .042 to .058,
  // .013 to .017 on Olympic (H1502). Only st0406 has more at the foot of X, .073, and there the
  // lowest row of heads runs into the line; a strip of .058 tried for it stood four times too dark
  // in H1502. So one breadth for all.
  // That is for an upright plate. A ledge can only take what comes from above, and where the side
  // turns down over the water, at counter and bow, most of the light comes from the sea: there the
  // laps nearly go out, the butts do not. st0113, Titanic, dots of black over the scale: 1.3 cm at x 15,
  // z 20.7 (facing down by .04), .8 at x 24 (.30), .5, .3 and .1 at x 13 to 17 (.62 to .69); her butts
  // there 2.2 to 2.7 cm. st0395 the same (owner's note 28). `lit` is that, laid through these five.
  // A butt has less. No sun stands above an upright step: it takes the diffuse light alone, .77 of the inch it
  // is high. Her ends face aft, so from ahead the plate hides most even of that: st0061, sharp and at rest, has
  // .3 to 1.1 cm of black at six butts, .5 in the middle, and 1.1 to 1.6 at the laps beside them. Ours had 1.8, as
  // black from ahead as a lap. (st0113 is no witness for their breadth: she was going down the slip in it, and
  // its steps are 3 dots soft up and down, about 6 along her way.)
  const SHADE = .022, BUTT = .013, lit = (x, z) => clamp(1 + 1.2 * normal(clamp(x, AFT, STEM), z)[2], .2, 1), shadow = (L, way = 0, size = () => 1, broad = SHADE) => {
    if (edge === mat || L.length < 2) return; to.mat(edge); const V = [0, 1].map(e => L.map(([x, z]) => { const d = e * broad * (way ? 1 : lit(x, z)) * clamp(size(x, z) * 2, 0, 1), p = x + way * (.001 + d), q = way ? z : z - .001 - d; return g.vertex(onPlate(p, q, side, .003), normal(clamp(p, AFT, STEM), q), [p, q]); }));
    const out = normal(clamp(L[0][0], AFT, STEM), L[0][1]);
    for (let i = 1; i < L.length; i++) {
      const [a, b, c, d] = [V[1][i - 1], V[1][i], V[0][i], V[0][i - 1]], [A, C, D, B] = [a, c, d, b].map(v => at.get(v)), u = C.map((v, k) => v - A[k]), w = D.map((v, k) => v - B[k]);
      const turned = (u[1] * w[2] - u[2] * w[1]) * out[0] + (u[2] * w[0] - u[0] * w[2]) * out[1] + (u[0] * w[1] - u[1] * w[0]) * out[2] < 0;
      if (turned) { g.tri(a, c, b); g.tri(a, d, c); } else { g.tri(a, b, c); g.tri(a, c, d); }
    }
    to.mat(mat);
  };
  to.mat(mat); g.material = to.material; const ends = ([a, b]) => [a - .5, a, b, b + .5]; // where Z comes to lie over Y
  for (const band of bands.filter(b => b.mat === mat)) for (const p of plates()) {
    if (p.side !== side) continue;
    // A plate goes on under its neighbour. A finger of that is drawn, for the two bend at
    // different places and daylight came through between; the rest nobody can see.
    const k = p.strake, under = [outer(k) ? 0 : .01, k === 'X' || !outer(k) && k !== 'Z' ? .01 : 0], a = p.aft.x, b = p.fore.x, E = x => { const [u, v] = edges(k, x).seen; return [u - under[0], v + under[1]]; };
    const X = [...new Set([a, ...steps(p), ...(p.aft.cut ? [AFT + 1.5] : p.aft.turned ? [a + .05] : []), ...xs.filter(x => x > a + .1 && x < b - .1), ...(k > 'V' ? [...BREAKS, ...ends(ROWS.ends.Y.x)].filter(x => x > a + .012 && x < b - .012) : []), ...(p.fore.stem || strapped(p.fore) || p.fore.turned ? [] : [b - .05]), b])].sort((q, r) => q - r);
    // Where the plate's edge crosses the edge of the paint, a column of its own: else a band
    // that begins between two columns is drawn out from one to the other (the yellow line ran
    // down the cut corner of Y at x 61).
    if (k > 'V') for (const f of [band.from, band.to]) for (const n of [0, 1]) for (let i = X.length - 1; i > 0; i--) {
      const over = x => f(x) - E(x)[n]; let [p, q] = [X[i - 1], X[i]]; const s = over(p); if (s < 0 === over(q) < 0) continue;
      for (let m = 0; m < 24; m++) { const t = (p + q) / 2; if (over(t) < 0 === s < 0) p = t; else q = t; } const x = Math.round(p * 1000) / 1000; if (x - X[i - 1] > .01 && X[i] - x > .01) X.splice(i, 0, x);
    }
    const low = x => clamp(band.from(x), ...E(x)), high = x => clamp(band.to(x), ...E(x)), on = X.map(x => high(x) - low(x) > .004);
    // Stretches of the plate that carry this paint.
    for (let i = 0; i < X.length - 1; i++) {
      if (!on[i] && !on[i + 1]) continue; let j = i + 1; while (j < X.length - 1 && on[j]) j++;
      const S = X.slice(i, j + 1); i = j - 1;
      const hs = p.holes.filter(h => h.x + h.w > S[0] && h.x - h.w < S.at(-1)), m = S[S.length >> 1], flare = Math.abs(normal(m, (low(m) + high(m)) / 2)[2]) > .06;
      const high_ = k === 'Z' && m < 30 ? .25 : flare || k < 'T' || m < 45 || m > 190 ? .45 : 1.2; // height of a row of the net
      // A plate of Y is bent where it comes down off the top of X: a face for each part.
      let levels = [low,...(k === 'Y' ? [...[SEAM, SEAM + .3].map(d => x => foot('Y', x) + d), ...(m > 195 ? [() => 22] : [] /* the flare of the bow takes a bend there, and a flat cell over it stood before the heads of the top rows */)].map(f => x => clamp(f(x), low(x), high(x))) : k === 'Z' && S.some(x => over(x) > 0) ? [x => clamp(topY(x) + .45, low(x), high(x))] : []), high];
      // Under a neighbour's edge it is dark, and light is baked by the corner: a narrow row
      // keeps that shade in the corner, where it draws the seam. A lap is thinned there: a second.
      const mid = x => (low(x) + high(x)) / 2, laps = !outer(k) && steps(p).some(x => x >= S[0] && x <= S.at(-1)), near = laps ? [.06, .01 + SCARPH] : [.06];
      if (under[0]) levels.splice(1, 0, ...near.map(d => x => Math.min(mid(x), Math.max(low(x), E(x)[0] + d)))); if (under[1]) levels.splice(-1, 0, ...[...near].reverse().map(d => x => Math.max(mid(x), Math.min(high(x), E(x)[1] - d))));
      if (k === 'Y' && S.some(x => over(x) > 0)) levels.splice(-1, 0, x => Math.max(mid(x), Math.min(high(x), E(x)[1] - .06))); // so too the top of Y where Z covers it
      // Under the sill of a door a row of its own, .07 down: the corner of the door is dark, and so
      // is the lap below, and a cell from one to the other drew an upright line down the side.
      for (const z of [...new Set(hs.filter(h => h.w > .4 && h.h > .6).map(h => Math.round((h.z - h.h - .07) * 100) / 100))].sort((p, q) => p - q)) {
        const q = levels.findIndex(f => S.every(x => f(x) > z + .1)); if (q > 0 && S.every(x => levels[q - 1](x) < z - .1)) levels.splice(q, 0, () => z);
      }
      // The rows of the net are chosen once for the whole stretch, so that every column has the
      // same. Laid level column by column, a row stopped where a sloping edge or a hole came to
      // it, the next column had it still, and on the curved side a line of daylight stood between
      // the two (x 61.6, 3 mm; beside the lights of E at 220, 7 mm). So they lie level only
      // where all columns have room and no hole is in the way; the rest run with the edges.
      const between = [], span = f => { const Z = S.map(f); return [Math.min(...Z), Math.max(...Z)]; };
      // How many rows the bend of the side asks for between two lines: a flat one may lie .01 off.
      const parted = (u, v) => { const bow = Math.max(0, ...S.map(x => { const p = u(x), q = v(x); if (q - p < .1 || x > foreEnd(p) - 1) return 0; const [A, B, C] = [p, (p + q) / 2, q].map(z => point(x, z, 0)); return Math.hypot(...B.map((w, i) => w - (A[i] + C[i]) / 2)); })); const most = p.aft.cut && S[0] === a ? .003 : .008; return bow > most * 1.4 ? Math.ceil(Math.sqrt(bow / most)) : 1; }; // finer where the plates meet the skin of the counter
      for (let q = 1; q < levels.length; q++) {
        const [u, v] = [levels[q - 1], levels[q]], [u0, u1] = span(u), [v0, v1] = span(v), n = Math.max(Math.ceil(Math.max(...S.map(x => v(x) - u(x))) / high_), parted(u, v)), mine = hs.filter(h => h.z + h.h > u0 && h.z - h.h < v1);
        if (n < 2) continue; if (!mine.length) { between.push([q, Array.from({length: n - 1}, (_, i) => x => mix(u(x), v(x), (i + 1) / n))]); continue; }
        const lo = Math.min(...mine.map(h => h.z - h.h)) - .1, hi = Math.max(...mine.map(h => h.z + h.h)) + .1, L = [];
        // Each is held between the edges of its own column: the top of Z drops at the poop's break.
        const has = z => S.some(x => z - u(x) > .05 && v(x) - z > .05), held = f => x => clamp(f(x), u(x), v(x));
        if (has(lo)) { const m = Math.max(1, Math.round((lo - u0) / high_), parted(u, x => Math.min(lo, v(x)))); for (let i = 1; i <= m; i++) L.push(held(x => mix(u(x), Math.max(u(x), lo), i / m))); }
        // Where the side bends across the lights themselves (the poop), one flat row over their
        // whole height lay .05 inside the hull: there it is divided through them.
        const parts = parted(x => Math.max(lo, u(x)), x => Math.min(hi, v(x)));
        const below = L.length > 0, above = has(hi);
        if (parts > 1) for (let i = below ? 1 : 0; i < parts + (above ? 0 : 1); i++) { const z = mix(lo, hi, i / parts); L.push(held(() => z)); }
        if (above) { const m = Math.max(1, Math.round((v1 - hi) / high_), parted(x => Math.max(hi, u(x)), v)); for (let i = 0; i < m; i++) L.push(held(x => mix(Math.min(hi, v(x)), v(x), i / m))); }
        between.push([q, L]);
      }
      for (const [q, L] of between.reverse()) levels.splice(q, 0, ...L);
      for (let q = 1; q < levels.length; q++) {
        const [u, v] = [levels[q - 1], levels[q]]; if (S.every(x => v(x) - u(x) < 1e-4)) continue;
        const flat = f => x => { const i = Math.max(1, S.findIndex(t => t >= x - 1e-6)), [p, q] = [S[i - 1], S[i]]; return mix(f(p), f(q), clamp((x - p) / (q - p), 0, 1)); }, foot_ = flat(u), head_ = flat(v);
        // Each hole has a square of its own round it. Cut straight into the plate, every
        // corner of its rim ran a column over the whole height (390,000 triangles), and the
        // shade baked in the rim ran out along them as a smudge.
        const how = {lift: ([x, z]) => point(x, z, face(p, x, z)), normal, uv: ([x, z]) => [x, z], step: 1e4}, cut = [], squares = [], squared = [];
        // A hole that lies across an edge of the row gets a corner where the two cross. Without it
        // the cell there ran past the edge to the next corner of the ring, and beside it a slit of
        // 2 mm stood open up the side: the light ticks by the lights at x 220.
        const crossed = ring => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], at = [foot_, head_].flatMap(f => { const s = a[1] - f(a[0]), t = b[1] - f(b[0]); return s < 0 !== t < 0 ? [s / (s - t)] : []; }).filter(t => t > .001 && t < .999).sort((p, q) => p - q); return [a, ...at.map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t)])]; });
        // Only the holes this row meets: any other still gave it columns, and those of a door's
        // corners drew an upright line from the sill down to the next lap.
        const [least] = span(u), [, most] = span(v);
        for (const h of hs) {
          if (h.z + h.h < least - .005 || h.z - h.h > most + .005) continue;
          // `sheet` makes one of two columns that lie closer than 2.5 mm: so both nets have to
          // use the same one, or daylight comes through between a square and its plate.
          const snap = x => [...S, ...squares.flatMap(r => [r[0], r[1]]), ...hs.flatMap(o => o.ring.map(r => r[0]))].find(t => Math.abs(t - x) < .004) ?? Math.round(x * 1000) / 1000;
          const q = [snap(h.x - h.w - .07), snap(h.x + h.w + .07), h.z - h.h - .07, h.z + h.h + .07], room = [q[0], q[1]].every(x => x > S[0] + .005 && x < S.at(-1) - .005 && u(x) < q[2] - .005 && v(x) > q[3] + .005) && !squares.some(r => q[0] < r[1] + .005 && q[1] > r[0] - .005 && q[2] < r[3] + .005 && q[3] > r[2] - .005);
          // Where the side turns sharply, under the counter and in the flare of the bow, a flat
          // square would stand off the bent plate: there the hole is cut straight into it.
          const mid = (q[2] + q[3]) / 2, A = [q[2], mid, q[3]].map(z => point(h.x, z, 0)), sag = Math.hypot(...A[1].map((v, i) => v - (A[0][i] + A[2][i]) / 2));
          if (!room || sag > .003) { cut.push(crossed(h.ring)); continue; } squares.push(q); squared.push(h.ring); cut.push([[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]]);
        }
        // Square and plate have different corners along the edge they share, and on a curved
        // side fine lines of daylight, or of shade, stood between them (#2287). So both keep
        // to one straight line there: upright between the rows of the plate's net, along the
        // ship between its columns.
        const at = how.lift, chord = (t, K, f) => { const i = Math.max(1, K.findIndex(k => k >= t - 1e-6)), [a, b] = [K[i - 1], K[i]], P = f(a), Q = f(b), s = clamp((t - a) / (b - a), 0, 1); return P.map((v, n) => mix(v, Q[n], s)); };
        // Along its two edges the row keeps to the straight pieces its neighbour has there.
        const rim = (x, z) => { for (const f of [foot_, head_]) if (Math.abs(z - f(x)) < 6e-4) return chord(x, S, t => at([t, f(t)])); return null; };
        const upright = (x, z) => { const [a, b] = [foot_(x), head_(x)]; return b - a < .05 ? at([x, z]) : chord(clamp(z, a, b), [a, b], t => rim(x, t)); };
        const h_ = r => (r[0] + r[1]) / 2; // middle of a square
        const sides = cut.filter(r => !squares.some(q => r[0][0] === q[0] && r[0][1] === q[2])).flatMap(r => { const X = r.map(p => p[0]); return [[Math.min(...X), -1], [Math.max(...X), 1]]; });
        how.lift = ([x, z]) => {
          const e = rim(x, z); if (e) { if (q < 2 || Math.abs(z - foot_(x)) > 6e-4) return e; const d = edgeWay(x, z, [0, -1]); return e.map((v, i) => v + .003 * d[i]); } // 3 mm over the row below
          // The outermost points of a hole cut straight in, on the bow and under the counter: the
          // cell beside them runs straight from row to row, and there stood the light ticks (x 220).
          // `sheet` may have moved the column by 2.5 mm; and the point reaches 3 mm over that cell.
          const s = sides.find(s => Math.abs(x - s[0]) < .003); if (s) { const p = upright(x, z), d = edgeWay(x, z, [s[1], 0]); return p.map((v, i) => v + .003 * d[i]); }
          for (const r of squares) {
            if ((Math.abs(x - r[0]) < 6e-4 || Math.abs(x - r[1]) < 6e-4) && z > foot_(x) && z < head_(x)) { const p = upright(x, z), d = edgeWay(x, z, [x < h_(r) ? -1 : 1, 0]); return p.map((v, i) => v + .003 * d[i]); }
            if (x > r[0] && x < r[1] && (Math.abs(z - r[2]) < 1e-6 || Math.abs(z - r[3]) < 1e-6)) return chord(x, [r[0], ...S.filter(s => s > r[0] + .003 && s < r[1] - .003), r[1]], t => t === r[0] || t === r[1] ? upright(t, z) : at([t, z]));
          }
          return at([x, z]);
        };
        // The two share the line but not the points on it, and the raster left a pinhole here and
        // there: a row of light ticks beside the lights at x 220. So the square reaches 3 mm over.
        const over = r => ([x, z]) => { const p = how.lift([x, z]), a = Math.abs(x - r[0]) < 6e-4 ? -1 : Math.abs(x - r[1]) < 6e-4 ? 1 : 0, b = Math.abs(z - r[2]) < 1e-6 ? -1 : Math.abs(z - r[3]) < 1e-6 ? 1 : 0; if (!a && !b) return p; const d = edgeWay(x, z, [a, b]); return p.map((v, i) => v + .003 * d[i]); };
        // At AFT the skin of the counter goes on with rows of its own, and in the hollow under the
        // knuckle daylight stood between the two: the plates reach .04 over it.
        if (p.aft.cut && S[0] === a) { const plain = how.lift; how.lift = ([x, z]) => { const q = plain([x, z]); if (x > a + .001) return q; const d = edgeWay(x, z, [-1, 0]); return q.map((v, i) => v + .04 * d[i]); }; }
        for (const [n, r] of squares.entries()) sheet(g, [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]], {...how, lift: over(r), holes: [squared[n]], stepY: 1e4});
        sheet(g, [...S.map(x => [x, u(x)]), ...[...S].reverse().map(x => [x, v(x)])], {...how, holes: cut, stepY: 1e4, breaks: S});
      }
      // Free edges, where this paint reaches them. An outer plate stands before its
      // neighbours, so the edge goes back to the frames' face.
      const along = (n, s) => (x, z) => { const [p, q] = [x - .02, x + .02].map(t => E(clamp(t, a, b))[n]), r = (q - p) / .04; return edgeWay(x, z, [-r * s, s]); }, down = along(0, -1), up = along(1, 1);
      // Nor does an edge cross a hole: one ran right over the gangway doors of D.
      const open = (L, n) => {
        const at = x => E(x)[n], K = L.map(q => q[0]); if (K.length < 2) return [];
        // Its two ends are kept apart: taken from the list as it grew, the second door of a plate
        // was measured against the first and the lap ran on across it.
        const [first, last] = [K[0], K.at(-1)];
        for (const h of hs) for (let q = 0; q < h.ring.length; q++) { const [a, b] = [h.ring[q], h.ring[(q + 1) % h.ring.length]], s = a[1] - at(a[0]), t = b[1] - at(b[0]); if (s < 0 !== t < 0) { const x = mix(a[0], b[0], s / (s - t)); if (x > first && x < last) K.push(x); } }
        K.sort((q, r) => q - r); const runs = []; let run = [];
        for (let i = 1; i < K.length; i++) { const x = (K[i - 1] + K[i]) / 2, z = at(x); if (hs.some(h => within(h.ring, x, z))) { if (run.length) runs.push(run); run = []; } else { if (!run.length) run.push(K[i - 1]); run.push(K[i]); } }
        if (run.length) runs.push(run); return runs.map(r => r.map(x => [x, at(x)]));
      };
      if (outer(k)) {
        for (const L of open(S.filter(x => low(x) <= E(x)[0] + 1e-6).map(x => [x, 0]), 0)) { wall(p, L, down, (x, z) => face(p, x, z)); shadow(L); }
        // Where Z lies over it, Y has no upper edge to be seen.
        if (k !== 'X') for (const L of open(S.filter(x => high(x) >= E(x)[1] - 1e-6 && (k !== 'Y' || over(x) < 1)).map(x => [x, 0]), 1)) wall(p, L, up, (x, z) => face(p, x, z));
      }
      if (k === 'Z') for (const L of open(S.filter(x => low(x) <= E(x)[0] + 1e-6 && over(x) > 0).map(x => [x, 0]), 0)) { wall(p, L, down, (x, z) => face(p, x, z)); shadow(L); }
      // An end is bent at the very heights where `sheet` bends the plate, and reaches a little
      // into the one behind it: with three points only, dashes of light showed in the flare.
      const end = x => [...new Set(levels.map(f => f(x)))].sort((q, r) => q - r).map(z => [x, z]);
      if (S[0] === a && rides(p)) { wall(p, end(a), (x, z) => edgeWay(x, z, [-1, 0]), (x, z) => p.rides * 1.3 * scarph(p, x, z)); shadow(end(a), -1, (x, z) => scarph(p, x, z), BUTT); }
      const e = S.at(-1); if (e === b && p.ridesFore) { wall(p, end(e), (x, z) => edgeWay(x, z, [1, 0]), (x, z) => p.ridesFore * 1.3 * scarph(p, x, z)); shadow(end(e), 1, (x, z) => scarph(p, x, z), BUTT); }
      // The thickness of the plate in each hole.
      for (const h of hs) for (let q = 0; q < h.ring.length; q++) { const L = [h.ring[q], h.ring[(q + 1) % h.ring.length]]; if (L.every(([x, z]) => x >= S[0] - 1e-6 && x <= S.at(-1) + 1e-6 && z >= low(x) - 1e-6 && z <= high(x) + 1e-6)) wall(p, L, (x, z) => unit([(h.x - x) / h.w, -.05, (h.z - z) / h.h]), () => p.thick * 1.6); }
    }
  }
}
