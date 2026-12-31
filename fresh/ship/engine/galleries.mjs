// Galleries, gratings, stairs, step ladders, rails and pillars of the reciprocating engine room.
//
// Axes of the ship: x forward, y to port, z over the keel line. Both sides alike: y is given for port.
//
// MEASURED on Olympic, engine-room-elevation.jpg (The Shipbuilder 1911): .0112 m a pixel along from the
// three pillars, .01135 up from tank top (1.905) and heads of the columns (9.74).
//   guide gallery   walking face z 6.89; x 82.14 to 101.45, solid before the columns and the reversing
//                   engine, so inboard of both; its cut ends hatched as grating at x 82.14-83.22 and
//                   86.69-87.76: there it crosses the ship
//   step ladders    seven to an engine, face on, four treads and a stage .87 up, beside the columns: STEPS
//   flights         guide gallery to floor x 88.59 to 91.13; to the upper gallery x 87.44 to 85.04; from
//                   there to the cylinder tops x 84.22 to 82.58. All rise at 53 to 55 degrees
//   upper gallery   from x 82.97, on a fore and aft girder .38 deep; three beams of that depth across the
//                   ship, .35 abaft the pillars, with diamond plates at the crossings (plan: 1.4 by 1.9)
//   cylinder tops   platform z 12.53, x to 86.99
//   pillars         cut at the girder, a flange above it and one below; heads under the beams of D. They
//                   are drawn at x 87.642, 92.21 and 96.823 beside these galleries; PILLARS has them .11 to
//                   .15 farther forward, each under the deep beam of its frame (note 50): that stays
// The plan data (a drawing of the whole ship) runs flights from the starting platform at x 95.54 up to
// 91.42 at y 1.32 to 2.52. There stands Brown's engine. The elevation has them as above; the plan data stays.
// The shape at y .8 to 1.7 in the section is watertight door L with its plate raised, not a stair.
//
//   outboard        dashed, so beyond the engines: a flight from the guide gallery to the floor, x 93.46 to
//                   96.0, one up from x 86.66, a landing on brackets at bulkhead L, z 8.6, and thence up to F
//
// INFERRED: every distance across the ship, for no drawing of the room shows one: between Brown's
// engine, the arms of the weigh shaft (which come in to y 2.32) and the columns there is one way through.
// Bars, channels, brackets, sizes of bolts, rails; platform y; the way round Brown's engine (inboard).
//
// CHANGED against the elevation, and why:
// - The outboard flight to the floor stands 1.35 farther aft (x 92.11 to 94.65). With its foot at 96.0 one
//   steps off between the foot of a column (y 7.75) and the drain of a cylinder, which slants over the way.
// - The landing at L is one platform from the head of its stair (drawn x 84.3 to 85.5) to L (81.4 to 82.15).
//   The leg from there up to F is left out: it ends at the wall of the casing, where F has no door.
// - The upper gallery ends at x 101.12, a hand before the steam pipe that joins both engines (z 10.48).
//   Its girder is .05 lower than drawn, for our bars and bearers are that much deeper.
import {place, mix, add, sub, mul, unit, cross, len} from '../core.mjs';
import {CYL, XM, frame} from '../main-engines.mjs';
import {FLOORS} from '../plan.mjs';
import {PI, TAU, drum, top} from '../rooms/machinery-kit.mjs';
import {level, steps} from '../rooms/machinery-floors.mjs';
import {half, outer} from './columns.mjs';

export const LOW = 6.89, UPPER = 10.18, TOPS = 12.53, STAGE = 7.76, LANDING = 8.60, FLOOR = FLOORS.engine;
const LANE = [.60, 1.18], UP = [.36, .94];   // stairs from and to the guide gallery; to the cylinder tops
const IN = 1.30, OUT = 2.24, END = 101.45, FORE = 101.12; // FORE: end of the upper gallery
// The well of the stair in the upper gallery ends where a man on the stair has 1.9 m over him. Carried to
// its foot (87.44) it came up to the after pillar and shut the way past.
const WELL = 86.55;
// Outboard of the engines: the gallery, the lane of its stair to the floor and of the one to the landing.
const SIDE = [7.32, 8.10], DOWN = [7.54, 8.10], RISE = [7.32, 7.86];
const CH = {deep: .127, wide: .045, t: .008}, RAIL = {off: .024, high: .97, mid: .50, r: .0145, every: 1.4};
// Step ladders beside the columns: x from and to, the edge of the stage at the column, cylinder, side of it.
export const STEPS = [
  {x: [82.75, 83.21], to: 83.31, cyl: 0, s: -1}, {x: [84.95, 85.55], to: 84.79, cyl: 0, s: 1},
  {x: [87.30, 87.75], to: 87.84, cyl: 1, s: -1}, {x: [89.74, 90.30], to: 89.62, cyl: 1, s: 1},
  {x: [93.24, 93.64], to: 93.85, cyl: 2, s: -1}, {x: [95.84, 96.22], to: 95.72, cyl: 2, s: 1},
  {x: [100.42, 100.88], to: 100.34, cyl: 3, s: 1}];
// The branch of the gallery to the foot of each: at least .5 to walk on, wherever the ladder is narrower.
const BRANCH = [[82.66, 83.24], [84.92, 85.58], [87.22, 87.78], [89.71, 90.33], [93.21, 93.72], [95.81, 96.35], [100.405, 100.945]];
const FOOT = 3.20, HEADY = 3.74, STAGEOUT = 4.35;
// What comes up through a gallery: a hole, a plate over it and a sleeve. x, y, radius of the thing with
// its clearance, and half the side of the plate. Runs: crew/runs/bridge.json and machinery.json.
export const PASS = {
  guide: [1, -1].flatMap(q => [[99.15, q * 1.83, .040, .08], [101.0, q * 1.80, .048, .09]]), // telegraph wires; spindle of the stop valve
  upper: [[99.63, 1.83], [99.72, 1.05], [99.81, -1.05], [99.90, -1.83], [99.47, .40], [99.35, .80]].filter(p => Math.abs(p[1]) < 1.44).map(p => [...p, .040, .08]).concat([[100.67, 0, .200, .27]])}; // telegraphs, telephone, stokehold cable; fall of the feed tanks
const around = l => l.map(([x, y, , h]) => [x - h, y - h, x + h, y + h]);
const both = l => [1, -1].flatMap(q => l.map(r => q > 0 ? r : [r[0], -r[3], r[2], -r[1]]));

// --- what there is to stand on --------------------------------------------------------
// Rectangles [x0, y0, x1, y1]; `holes` are left out; no rail where an edge lies within `open`.
export function decks(pillars) {
  const round = p => [p.x - p.r - .03, -p.r - .03, p.x + p.r + .03, p.r + .03];
  return [
    {id: 'guide', z: LOW, run: 'y', holes: [...pillars.slice(0, 1).map(round), ...around(PASS.guide)],
      rects: [[82.14, -IN, 83.22, IN], [86.69, -IN, 88.55, IN], ...both([[82.14, IN, 92.80, OUT], [92.80, .72, 93.68, OUT], [93.68, .72, 94.98, 1.45], [94.98, .72, 95.60, OUT], [95.60, 1.20, 100.92, OUT], [100.92, 1.20, END, 1.96], ...BRANCH.map(([a, b]) => [a, OUT, b, FOOT + .06])])],
      open: both([[86.6, LANE[0] - .03, 86.8, LANE[1] + .03], [88.5, LANE[0], 88.6, LANE[1]], ...STEPS.map(l => [l.x[0], FOOT, l.x[1], FOOT + .1])])},
    {id: 'upper', z: UPPER, run: 'x', holes: [...pillars.map(round), ...around(PASS.upper), ...both([[85.04, LANE[0] - .03, WELL, 1.5]])],
      // Narrower aft, where the flanges of the exhaust come in to y 1.29 at x 82 and 1.39 at x 86.3.
      rects: [[82.97, -1.28, 85.04, 1.28], [85.04, -1.36, 88.0, 1.36], [88.0, -1.44, FORE, 1.44]], // and its rail clear of the view up the shaft at y 1.5 (note 36)
      // The landing of the casing's ladders stands with two legs in the port edge.
      open: [...both([[85.0, LANE[0] - .02, 85.1, LANE[1] + .02]]), [95.98, 1.4, 96.12, 1.6], [97.48, 1.4, 97.62, 1.6]]},
    {id: 'tops', z: TOPS, run: 'x', holes: both([[82.58, UP[0] - .03, 84.42, UP[1] + .03]]),
      rects: [[81.62, -1.70, 86.95, 1.70], ...both([[85.95, 1.70, 86.95, 3.30]])],
      open: both([[82.5, UP[0] - .02, 82.6, UP[1] + .02], [85.98, 3.2, 86.92, 3.4]])},
    // Outboard of the engines, and the landing its stair leads to at bulkhead L.
    ...[1, -1].flatMap(q => { const s = q > 0 ? 'port' : 'starboard', at = (x0, y0, x1, y1) => q > 0 ? [x0, y0, x1, y1] : [x0, -y1, x1, -y0]; return [
      {id: `outboard ${s}`, z: LOW, run: 'x', holes: [], rects: [at(86.66, SIDE[0], 92.11, SIDE[1])], open: [at(86.6, RISE[0] - .01, 86.7, RISE[1] + .01), at(92.05, DOWN[0] - .01, 92.2, DOWN[1] + .01)]},
      {id: `landing ${s}`, z: LANDING, run: 'x', holes: [], rects: [at(81.62, SIDE[0], 85.42, SIDE[1])], open: [at(85.35, RISE[0] - .01, 85.5, RISE[1] + .01)]}]; }),
    // The side toward the column needs no rail: it is a hand away. A chain hangs at the end, toward the slide.
    ...[1, -1].flatMap(q => STEPS.map((l, i) => { const x0 = Math.min(l.x[0], l.to), x1 = Math.max(l.x[1], l.to), flip = r => q > 0 ? r : [r[0], -r[3], r[2], -r[1]]; return {id: `stage ${i + 1} ${q > 0 ? 'port' : 'starboard'}`, z: STAGE, run: 'y', holes: [], rects: [flip([x0, HEADY, x1, STAGEOUT])], open: [flip([x0 - .1, STAGEOUT - .05, x1 + .1, STAGEOUT + .1]), flip([l.x[0] - .02, HEADY - .1, l.x[1] + .02, HEADY + .05]), flip([l.to - .05, HEADY - .1, l.to + .05, STAGEOUT + .1])]}; }))];
}
// Flights: foot and head on their middle line, and how wide.
export const FLIGHTS = [1, -1].flatMap(q => { const m = q * (LANE[0] + LANE[1]) / 2, w = LANE[1] - LANE[0]; return [
  {id: 'floor to guide gallery', foot: [91.10, m, FLOOR], head: [88.55, m, LOW], wide: w},
  {id: 'guide to upper gallery', foot: [87.44, m, LOW], head: [85.04, m, UPPER], wide: w},
  {id: 'upper gallery to cylinder tops', foot: [84.22, q * (UP[0] + UP[1]) / 2, UPPER], head: [82.58, q * (UP[0] + UP[1]) / 2, TOPS], wide: UP[1] - UP[0]},
  {id: 'floor to outboard gallery', foot: [94.65, q * (DOWN[0] + DOWN[1]) / 2, FLOOR], head: [92.11, q * (DOWN[0] + DOWN[1]) / 2, LOW], wide: DOWN[1] - DOWN[0]},
  {id: 'outboard gallery to the landing at L', foot: [86.66, q * (RISE[0] + RISE[1]) / 2, LOW], head: [85.42, q * (RISE[0] + RISE[1]) / 2, LANDING], wide: RISE[1] - RISE[0]},
  ...STEPS.map((l, i) => ({id: `step ladder ${i + 1}`, foot: [(l.x[0] + l.x[1]) / 2, q * FOOT, LOW], head: [(l.x[0] + l.x[1]) / 2, q * HEADY, STAGE], wide: l.x[1] - l.x[0], small: true}))]; });

// The outline of a deck: straight edges with the way out of it, and whether each end is an outer corner.
export function edges({rects, holes}) {
  const xs = [...new Set([...rects, ...holes].flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b), ys = [...new Set([...rects, ...holes].flatMap(r => [r[1], r[3]]))].sort((a, b) => a - b), e = .002;
  const within = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3], on = (x, y) => rects.some(r => within(r, x, y)) && !holes.some(r => within(r, x, y)), out = [];
  const walk = (lines, along, at) => { for (const c of lines) for (const o of [-1, 1]) { let run = null; const end = b => { if (run === null) return; const far = (t, s) => at(t + s * e, c + o * e) ? -1 : 1; out.push({c, a: run, b, o, ca: far(run, -1), cb: far(b, 1)}); run = null; }; for (let i = 1; i < along.length; i++) { const m = (along[i - 1] + along[i]) / 2; if (at(m, c - o * e) && !at(m, c + o * e)) run ??= along[i - 1]; else end(along[i - 1]); } end(along.at(-1)); } };
  walk(ys, xs, on); const n = out.length; walk(xs, ys, (y, x) => on(x, y));
  return out.map((q, i) => ({...q, way: i < n ? 'x' : 'y'}));
}
// Where along an edge a rail stands: what the openings leave.
export function railed(q, open) {
  let l = [[q.a, q.b, q.ca, q.cb]];
  for (const r of open) { const [p0, p1, c0, c1] = q.way === 'x' ? [r[0], r[2], r[1], r[3]] : [r[1], r[3], r[0], r[2]]; if (q.c < c0 || q.c > c1) continue; l = l.flatMap(([a, b, m, n]) => p1 <= a || p0 >= b ? [[a, b, m, n]] : [[a, p0, m, 0], [p1, b, 0, n]].filter(k => k[1] - k[0] > .10)); }
  return l.map(([a, b, m, n]) => [a + (m ? -m * RAIL.off : .02), b + (n ? n * RAIL.off : -.02)]);
}

// The rails of a flight, foot to head, `out` from the walk on either side: height and thickness.
const flightRails = f => { const way = sub(f.head, f.foot), run = unit([way[0], way[1], 0]), H = f.small ? .80 : .90, [a, b] = f.small ? [.12, .94] : [.045, .965]; return [-1, 1].flatMap(q => [[H, 1], [H * RAIL.mid / RAIL.high, .8]].map(([h, k]) => { const o = add(mul([-run[1], run[0], 0], q * (f.wide / 2 + .018)), [0, 0, h]); return {a: add(add(f.foot, mul(way, a)), o), b: add(add(f.foot, mul(way, b)), o), r: RAIL.r * k}; })); };
// All rails as lines, for the test.
export const RAILS = pillars => [...FLIGHTS.flatMap(flightRails), ...decks(pillars).flatMap(d => edges(d).flatMap(q => railed(q, d.open).filter(([a, b]) => b - a >= .12).flatMap(([a, b]) => [[RAIL.high, 1], [RAIL.mid, .8]].map(([h, k]) => { const p = t => q.way === 'x' ? [t, q.c + q.o * RAIL.off, d.z + h] : [q.c + q.o * RAIL.off, t, d.z + h]; return {a: p(a), b: p(b), r: RAIL.r * k}; }))))];

// --- shapes ---------------------------------------------------------------------------
// Box between two corners in any order.
const slab = (g, a, b, o = {}) => g.box(a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i])), {step: 1.1, ...o});
// Flat bar between two points: `u` half its depth, `v` half its thickness.
function flat(g, a, b, u, v, step = .5) {
  const n = Math.max(1, Math.ceil(len(sub(b, a)) / step)), sign = Math.sign(cross(u, v).reduce((s, c, i) => s + c * (b[i] - a[i]), 0)), ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], row = p => ring.map(([i, j]) => add(p, add(mul(u, i), mul(v, j))));
  g.loft(Array.from({length: n + 1}, (_, i) => row(a.map((c, k) => mix(c, b[k], i / n)))), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: sign < 0});
  for (const [p, s] of [[a, -1], [b, 1]]) { const w = unit(sub(b, a)), v4 = row(p).map(q => g.vertex(q, mul(w, s), [q[0] + q[1], q[2]])); s * sign > 0 ? (g.tri(v4[0], v4[1], v4[2]), g.tri(v4[0], v4[2], v4[3])) : (g.tri(v4[0], v4[2], v4[1]), g.tri(v4[0], v4[3], v4[2])); }
}
// Nut on its washer, along local z.
// While the galleries are drawn nuts are only noted; `bolts` sets them down in bays of 4 m, which leave
// the picture beyond some 15 m, where a nut is a pixel.
let noted = null;
const nut = (g, r = .013) => noted ? noted.push({stack: [...g.stack], r}) : hexagon(g, r);
function bolts(g, list) {
  const bays = new Map(); for (const n of list) { let p = [0, 0, 0]; for (let i = n.stack.length - 1; i >= 0; i--) { const m = n.stack[i]; p = [0, 1, 2].map(k => m.o[k] + m.X[k] * p[0] + m.Y[k] * p[1] + m.Z[k] * p[2]); } const key = [Math.floor(p[0] / 4), Math.round(p[1] / 5), Math.round(p[2] / 4)].join(); (bays.get(key) ?? bays.set(key, []).get(key)).push({...n, p}); }
  const by = {material: 'store/steel-nut', evidence: 'Size and number of the bolts inferred', status: 'inferred'};
  g.kind('machinery/gallery-bolts-far', {...by, label: 'Bolts of the galleries, far off'}, k => k.quad([0, 0, 0], [.002, 0, 0], [0, .002, 0]));
  for (const [key, l] of bays) { const c = l[0].p, name = `machinery/gallery-bolts/${key}`; g.kind(name, {...by, label: 'Bolts of the galleries'}, k => k.at(place(-c[0], -c[1], -c[2]), () => { for (const n of l) { const all = n.stack.reduceRight((draw, m) => () => k.at(m, draw), () => hexagon(k, n.r)); all(); } }));
    const rec = g.kinds.byId.get(`kind/${name}`), size = Math.hypot(...rec.hi.map((v, i) => v - rec.lo[i])); rec.forms ??= {far: {kind: 'machinery/gallery-bolts-far', px: +(size * 935.3 / 15).toFixed(1)}}; g.put(name, ...c); }
}
const hexagon = (g, r) => { g.turn([[r * 1.7, 0], [r * 1.05, .003], [r, .003 + r], [0, .003 + r * 1.4]], 6); };

const FRAME = 'store/iron-oily', BRIGHT = 'store/steel-worn'; // not machPlate: that has the rivets of a ship's side

// Frame, toe plates and rails round a deck.
function surround(g, d) {
  const at = (q, t, o, z) => q.way === 'x' ? [t, q.c + q.o * o, z] : [q.c + q.o * o, t, z], set = new Set();
  for (const q of edges(d)) {
    const hole = q.b - q.a < .6 && d.holes.some(r => [r[q.way === 'x' ? 1 : 0], r[q.way === 'x' ? 3 : 2]].some(v => Math.abs(v - q.c) < 1e-6)) && d.id !== 'tops', T = [q.a - (q.ca > 0 ? CH.t : 0), q.b + (q.cb > 0 ? CH.t : 0)];
    g.mat(FRAME); if (hole) { slab(g, at(q, T[0], 0, d.z - .06), at(q, T[1], CH.t, d.z + .002)); continue; } // round a pillar or a pipe: a flat bar and no more
    // Channel, its flanges outward, mitred at the corners.
    const {deep: D, wide: W, t} = CH, H = .002, ring = [[0, -D], [W, -D], [W, t - D], [t, t - D], [t, H - t], [W, H - t], [W, H], [0, H]], n = Math.max(1, Math.ceil((q.b - q.a) / 1.6));
    g.loft(Array.from({length: n + 1}, (_, i) => ring.map(([o, h]) => at(q, mix(q.a - q.ca * o, q.b + q.cb * o, i / n), o, d.z + h))), {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8], flip: (q.way === 'x' ? q.o : -q.o) < 0});
    for (const [a, b] of railed(q, d.open)) {
      g.mat(FRAME); slab(g, at(q, a - .02, .001, d.z + .002), at(q, b + .02, .006, d.z + .078)); // toe plate
      if (b - a < .12) continue;
      const n = Math.max(1, Math.ceil((b - a) / RAIL.every)), P = Array.from({length: n + 1}, (_, i) => at(q, mix(a, b, i / n), RAIL.off, d.z + .002));
      for (const p of P) { const k = p.map(v => v.toFixed(2)).join(); if (!set.has(k)) { set.add(k); g.put('prop/engine-gallery-stanchion', ...p, q.way === 'x' ? 0 : PI / 2); } }
      for (let i = 0; i < n; i++) g.put('prop/engine-gallery-rail', ...mul(add(P[i], P[i + 1]), .5), q.way === 'x' ? 0 : PI / 2, {scale: [(b - a) / n, 1, 1]});
    }
  }
}
// The plate over the hole for a pipe or a wire, with a sleeve in it.
function collar(g, [x, y, r, h], z) {
  const n = h > .2 ? 32 : 16, R = r + .010, circle = (k, up) => Array.from({length: n + 1}, (_, i) => { const a = i / n * TAU + PI / 4; return [x + k * Math.cos(a), y + k * Math.sin(a), z + up]; }), square = up => Array.from({length: n + 1}, (_, i) => { const a = i / n * TAU + PI / 4, k = (h + .02) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [x + k * Math.cos(a), y + k * Math.sin(a), z + up]; });
  g.mat(FRAME); g.loft([square(.0025), square(.009), circle(R, .009)], {creaseRow: [1], both: true}); g.loft([circle(R, .0025), square(.0025)], {both: true});
  g.at(place(x, y, z), () => g.turn([[r, -.045], [R, -.045], [R, .055], [r, .055], [r, -.045]], n));
  for (const i of [-1, 1]) for (const j of [-1, 1]) g.at(place(x + i * h, y + j * h, z + .009), () => nut(g, .006));
}
// A flight: strings of flat bar, treads of chequered plate, a rail on each side.
function flight(g, f) {
  const way = sub(f.head, f.foot), run = unit([way[0], way[1], 0]), across = [-run[1], run[0], 0], n = Math.round(way[2] / .215), e = unit(way), face = unit(cross(across, e)), turn = Math.atan2(run[1], run[0]), w = f.wide - .02;
  const deep = f.small ? .070 : .092, cut = t => add(f.foot, mul(way, t));
  for (let i = 1; i < n; i++) g.put('prop/engine-gallery-tread', ...add(cut(i / n), mul(run, f.small ? -.086 : -.118)), turn, {scale: [f.small ? .72 : 1, w / .56, 1]});
  for (const q of [-1, 1]) {
    const o = mul(across, q * (f.wide / 2 - .005)); g.mat(FRAME); flat(g, add(cut(0), add(o, mul(e, deep * .75))), add(cut(1), add(o, mul(e, -deep * .75))), mul(face, deep), mul(across, .005));
    // Shoe at the foot, clip at the head.
    const inward = mul(across, -q * .045); for (const [p, h] of [[add(f.foot, [0, 0, .0]), .008], [add(f.head, [0, 0, -.07]), .008]]) slab(g, add(p, add(o, mul(run, -.05))), add(add(p, add(o, mul(run, .05))), add(inward, [0, 0, h])));
    const L = len(way), m = f.small ? 1 : Math.max(2, Math.round(L / 1.25)), out = mul(across, q * (f.wide / 2 + .018)), P = Array.from({length: m + 1}, (_, i) => add(cut(mix(f.small ? .12 : .045, f.small ? .94 : .965, i / m)), out)), H = f.small ? .80 : .90;
    for (const p of P) g.put('prop/engine-gallery-stanchion', ...p, turn + (q > 0 ? 0 : PI), {with: {side: 1}, scale: [1, 1, H / RAIL.high]});
    g.mat(BRIGHT); for (const h of [H, H * RAIL.mid / RAIL.high]) g.tube([add(P[0], add([0, 0, h], mul(e, -.05))), ...P.map(p => add(p, [0, 0, h])), add(P.at(-1), add([0, 0, h], mul(e, .05)))], RAIL.r * (h > .6 ? 1 : .8), 8, {caps: true});
  }
}
// Knee under the guide gallery, bolted to the inboard face of a column. In the frame of the engine.
function knee(g, u, reach, drop = .52, palm = .075) {
  const z = LOW - CH.deep - .001, low = z - drop, Y = q => -outer(q) - .004, ring = [[Y(low), low], [Y(z), z], [-reach, z], [-reach, z - .09], [Y(low + .16) - .16, low + .10]];
  g.mat(FRAME); for (const s of [-1, 1]) g.fill(ring.map(p => p), ([w, h]) => [u + s * .005, w, h], {step: .35, flip: s < 0});
  slab(g, [u - .040, -reach, z - .008], [u + .040, Y(z) - .002, z]); // table under the frame
  const low2 = ring.slice(2).concat([ring[0]]).slice(1); for (let i = 1; i < low2.length; i++) { const a = [u, ...low2[i - 1]], b = [u, ...low2[i]], n = unit(cross([1, 0, 0], sub(b, a))); flat(g, a, b, [.032, 0, 0], mul(n, .005)); }
  // Palm on the casting, six bolts.
  const a = [u, Y(low - .05), low - .05], b = [u, Y(z), z], up = unit(sub(b, a)), n = unit(cross([1, 0, 0], up)), off = n[1] < 0 ? n : mul(n, -1); flat(g, add(a, mul(off, .002)), add(b, mul(off, .002)), [palm, 0, 0], mul(off, .008));
  g.mat('store/steel-nut'); for (const t of [.10, .5, .90]) for (const s of [-1, 1]) { const p = add(add([u + s * (palm - .026), 0, 0], [0, mix(a[1], b[1], t), mix(a[2], b[2], t)]), mul(off, .010)); g.at({X: [1, 0, 0], Y: cross(off, [1, 0, 0]), Z: off, o: p, flip: false}, () => nut(g)); }
}

// --- pillars --------------------------------------------------------------------------
const flange = (g, r, z, up, n = 10) => { // a collar on the pillar at z, its hub upward or downward
  const s = up ? 1 : -1, P = [[r + .15, 0], [r + .15, .026], [r + .145, .030], [r + .05, .034], [r + .022, .055], [r + .008, .11], [r, .125]].map(([q, h]) => [q, z + s * h]);
  g.turn(up ? P : P.toReversed(), 32); g.at(place(0, 0, z + s * .031, 0, up ? {} : {tilt: PI}), () => { for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU; g.at(place((r + .098) * Math.cos(t), (r + .098) * Math.sin(t), 0), () => nut(g, .016)); } });
};
function pillar(g, c, tank, HEAD) {
  const zd = top('D', c.x), w = 6.86, x = c.frame, r = c.r, G = GIRDER.top, B = G - GIRDER.deep; g.mat('machWhite');
  // The deep beam of D over it.
  g.box([x - .001, -w, HEAD + .014], [x + .013, w, zd], {step: .8, skip: '+z'}); g.box([x - .085, -w, HEAD], [x + .097, w, HEAD + .014], {step: .8}); if (x > 95.4) g.box([x - .085, -3.05, zd - .014], [x + .097, 3.05, zd], {step: .8});
  for (const y of [-.24, .24, -2.1, 2.1, -4.2, 4.2]) for (const s of [-1, 1]) g.box([x + (s < 0 ? -.075 : .013), y - .006, HEAD + .014], [x + (s < 0 ? -.001 : .087), y + .006, zd - .27], {step: .5});
  g.at(place(c.x, 0, 0), () => {
    g.mat('machCast'); const pipe = (a, b) => { const n = Math.ceil((b - a) / .9); g.turn(Array.from({length: n + 1}, (_, i) => [r, mix(a, b, i / n)]), 32); };
    pipe(tank, B - .02); flange(g, r, B - .013, false); pipe(G + .02, HEAD - .02); flange(g, r, G + .013, true); flange(g, r, HEAD, false, 8);
    g.turn([[r + .16, FLOOR], [r + .16, FLOOR + .04], [r + .15, FLOOR + .05], [r + .03, FLOOR + .07], [r + .008, FLOOR + .12], [r, FLOOR + .14]], 32);
  });
}
// The girder under the upper gallery, its beams across and the diamond plates that join them.
export const GIRDER = {top: UPPER - .112, deep: .38, wide: .22, from: 82.98, to: 100.39}; // to the pipe at x 100.67
function girder(g, pillars) {
  const {top: T, deep: D, wide: W, from: A, to: B} = GIRDER, t = .014; g.mat(FRAME);
  slab(g, [A, -.006, T - D + t], [B, .006, T - t]); for (const z of [T - t, T - D]) slab(g, [A, -W / 2, z], [B, W / 2, z + t]);
  for (const c of pillars) {
    const x = c.x - .35, y = 1.42; for (const q of [-1, 1]) { slab(g, [x - .006, q * .006, T - D + t], [x + .006, q * y, T - t]); for (const z of [T - t, T - D]) slab(g, [x - .11, q * W / 2, z], [x + .11, q * y, z + t]); }
    // Diamond plates, .012 thick, on and under the flanges.
    const m = c.x - .17, d = [[m - .72, -.11], [x - .11, -.95], [x + .11, -.95], [m + .72, -.11], [m + .72, .11], [x + .11, .95], [x - .11, .95], [m - .72, .11]];
    for (const z of [T, T - D - .012]) { for (const [h, down] of [[z, true], [z + .012, false]]) g.fill(d, ([p, q]) => [p, q, h], {step: .5, flip: down}); g.loft([[...d, d[0]].map(p => [...p, z]), [...d, d[0]].map(p => [...p, z + .012])], {both: true}); }
    g.mat('store/steel-nut'); for (const [p, q] of d) for (const k of [.90, .72]) g.at(place(m + (p - m) * k, q * k, T - D - .012, 0, {tilt: PI}), () => nut(g, .011)); g.mat(FRAME);
    // Stiffeners between the flanges, under and over the pillar.
    for (const q of [-1, 1]) for (const v of [-.12, .12]) slab(g, [c.x + v - .006, q * .006, T - D + t], [c.x + v + .006, q * W / 2, T - t]);
  }
}

// --- all of it ------------------------------------------------------------------------
export function galleries(g, {pillars, head, tank, lamps}) {
  const all = decks(pillars); noted = [];
  for (const d of all) {
    for (const r of d.rects) level(g, r, d.z, d.holes, {run: d.run});
    surround(g, d); for (const p of PASS[d.id] ?? []) collar(g, p, d.z);
  }
  // Forward of the girder two bearers run on under the upper gallery, from a cross bar on its flange.
  g.mat(FRAME); for (const q of [-1, 1]) { slab(g, [98.9, q * .62 - .004, GIRDER.top - .09], [FORE - .05, q * .62 + .004, GIRDER.top - .008]); slab(g, [98.9, q * .62 - .035, GIRDER.top - .008], [FORE - .05, q * .62 + .035, GIRDER.top]); }
  for (const x of [98.95, 100.30]) slab(g, [x - .05, -.68, GIRDER.top - .098], [x + .05, .68, GIRDER.top - .09]);
  for (const f of FLIGHTS) flight(g, f); // the step ladders are no ladders for the walker: at their heads he cannot stand upright
  girder(g, pillars); for (const c of pillars) pillar(g, c, tank(c.x), head);
  for (const q of [-1, 1]) {
    // Brackets on the columns. The after one of the HP stands behind Brown's engine: left out.
    g.at(frame(q), () => { for (const c of CYL) for (const s of [-1, 1]) if (!(c.type === 'HP' && s < 0)) { const u = c.u + s * (c.type === 'LP' ? .58 : .66); knee(g, u, 5.011 - .0113 * u - IN + .01); }
      // The outboard gallery hangs on the other face of the second column, over its arch and between
      // the oil pipes that climb it: so these brackets are shorter and narrower.
      for (const s of [-1, 1]) { const u = CYL[1].u + s * .36; g.at(place(u, 0, 0, PI), () => knee(g, 0, SIDE[1] - .01 - 5.011 + .0113 * u, .26, .055)); } });
    // The landing at L: brackets on the wall of the casing over G, their gussets outside the rail.
    for (const x of [81.75, 83.55, 85.25]) { const z = LANDING - CH.deep - .001, y0 = SIDE[0] + .02, y1 = 8.438; g.mat(FRAME); slab(g, [x - .04, q * y0, z - .008], [x + .04, q * y1, z]); slab(g, [x - .005, q * y0, z - .10], [x + .005, q * y1, z - .008]);
      slab(g, [x - .08, q * (y1 - .010), z - .115], [x + .08, q * y1, z + .62]); const T = [[y1 - .010, z], [y1 - .010, z + .58], [y1 - .05, z + .58], [y1 - .24, z + .03], [y1 - .24, z]]; for (const k of [-1, 1]) g.fill(T, ([y, h]) => [x + k * .005, q * y, h], {step: .4, flip: k * q > 0}); g.loft([-1, 1].map(k => [...T, T[0]].map(([y, h]) => [x + k * .005, q * y, h])), {both: true});
      g.mat('store/steel-nut'); for (const h of [.10, .33, .56]) for (const k of [-1, 1]) g.at({X: [1, 0, 0], Y: [0, 0, q], Z: [0, -q, 0], o: [x + k * .05, q * (y1 - .010), z + h], flip: false}, () => nut(g)); }
    for (const [i, l] of STEPS.entries()) {
      const c = CYL[l.cyl], type = c.type === 'LP' ? 'LP' : 'HP', x = XM + c.u;
      // Short arms from the stage and from the branch below it to the side of the column, with palms.
      for (const [z, edge, Y] of [[STAGE, l.to, [3.80, 3.98]], [LOW, BRANCH[i][l.s < 0 ? 1 : 0], [3.12]]]) for (const y of Y) {
        const face = x + .0113 * (y - 5.011) + l.s * (half[type](z - .06) + .002); g.mat(FRAME); if (l.s * (edge - face) < .02) continue;
        slab(g, [edge, q * y - .035, z - .085], [face, q * y + .035, z - .077]); slab(g, [edge, q * y - .004, z - .125], [face, q * y + .004, z - .085]); slab(g, [face, q * y - .05, z - .14], [face + l.s * .010, q * y + .05, z - .03]);
      }
      const a = Math.min(l.x[0], l.to), b = Math.max(l.x[1], l.to); g.put('prop/engine-gallery-chain', (a + b) / 2, q * (STAGEOUT + .02), STAGE, 0, {scale: [(b - a - .02) / .6, 1, 1]});
      for (const p of [a + .01, b - .01]) g.put('prop/engine-gallery-stanchion', p, q * (STAGEOUT + .02), STAGE + .002, 0);
    }
    // Platform at the cylinder tops: legs on the upper gallery, chains at the ends toward the cylinders.
    g.mat(FRAME); for (const [x, y] of [[84.80, .52], [86.85, .52]]) g.at(place(x, q * y, 0), () => { drum(g, .035, UPPER + .012, TOPS - CH.deep + .002, 14); for (const z of [UPPER, TOPS - CH.deep - .010]) g.box([-.07, -.07, z], [.07, .07, z + .012], {}); });
    // The beam over them ends at the opening of the stair.
    slab(g, [84.43, q * .52 - .035, TOPS - CH.deep], [86.94, q * .52 + .035, TOPS - CH.deep + .008]); slab(g, [84.43, q * .52 - .004, TOPS - CH.deep + .008], [86.94, q * .52 + .004, TOPS - .112]);
  }
  const list = noted; noted = null; bolts(g, list);
  // A plate bolted under the bars for each lamp that hangs there.
  g.mat(FRAME); for (const [x, y] of lamps) for (const q of [-1, 1]) g.box([x - .06, q * y - .06, UPPER - .052], [x + .06, q * y + .06, UPPER - .0455], {});
}
// Down through the watertight doors, two or three treads each: heights and lengths from the plates.
export function doorSteps(g) {
  steps(g, [[102.44, 102.84, 3.162], [102.85, 103.25, 2.896], [103.26, 103.65, 2.629]], -3.10, -2.04, FLOORS.stokehold); steps(g, [[81.08, 81.355, 3.226], [80.77, 81.07, 3.022]], -2.00, -.98, FLOORS.turbineForward);
}

// --- things that repeat, for props/engine-gallery-*.mjs ----------------------------------
// Ball stanchion: foot, tapered stem, two balls through which the rails pass. `side`: bolted to a string.
export function stanchion(g, {form, side}) {
  const n = {near: 16, plain: 5, far: 4}[form], H = RAIL.high, M = RAIL.mid; g.mat(BRIGHT);
  if (form === 'far') { g.tube([[0, 0, side ? -.05 : 0], [0, 0, H + .02]], .013, 4); return; }
  const k = form === 'near' ? 8 : 2, ball = (z, r, s) => Array.from({length: k + 1}, (_, i) => { const a = -1.12 + 2.24 * i / k; return [Math.max(s, r * Math.cos(a)), z + r * Math.sin(a)]; });
  const cap = Array.from({length: k + 1}, (_, i) => { const a = -1.12 + (PI / 2 + 1.12) * i / k; return [Math.max(0, .029 * Math.cos(a)), H + .029 * Math.sin(a)]; });
  const foot = side ? [[0, -.075], [.010, -.072], [.013, -.06], [.013, .02]] : form === 'plain' ? [[.032, 0], [.030, .010], [.016, .022]] : [[.032, 0], [.032, .007], [.028, .010], [.019, .013], [.016, .030]];
  g.turn([...foot, ...(form === 'near' ? [[.0135, .06]] : []), ...ball(M, .025, .0125), ...cap], n);
  if (side && form === 'near') { g.mat('store/steel-nut'); for (const z of [-.05, 0]) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, -.020, z], flip: false}, () => g.turn([[.011, 0], [.011, .04], [0, .042]], 6)); }
  else if (form === 'near') { g.mat('store/steel-nut'); for (const s of [-1, 1]) g.at(place(s * .0235, 0, .008), () => g.turn([[.006, 0], [.006, .006], [0, .0065]], 6)); }
}
// The two rails between two stanchions, 1 long along x.
export function rails(g, {form}) { const n = {near: 12, plain: 6, far: 3}[form]; g.mat(BRIGHT); for (const [h, k] of [[RAIL.high, 1], [RAIL.mid, .8]]) g.tube([[-.5, 0, h], [.5, 0, h]], RAIL.r * k, n); }
// Tread .56 wide: nose at x = 0, walking face at z = 0, x toward the head of the stair.
export function tread(g, {form}) {
  const L = .245, W = .28; g.mat('store/tread-bright'); g.box([.022, -W, -.008], [L, W, 0], {step: .3, skip: form === 'far' ? '-z' : '-x-z'});
  g.mat(FRAME); g.quad([.022, W, -.008], [L - .022, 0, 0], [0, -2 * W, 0]);
  // The nose is bent down; boots keep its round edge bright.
  g.mat(BRIGHT); if (form === 'far') { g.box([0, -W, -.04], [.022, W, 0], {step: 1}); return; }
  const m = form === 'near' ? 5 : 2, arc = Array.from({length: m + 1}, (_, i) => { const a = PI / 2 + PI / 2 * i / m; return [.012 + .012 * Math.cos(a), -.012 + .012 * Math.sin(a)]; }), P = [[.022, 0], ...arc, [0, -.045], [.008, -.045], [.008, -.008]];
  g.loft([-W, 0, W].map(y => P.map(([x, z]) => [x, y, z])), {creaseCol: [m + 2, m + 3], both: true});
  g.mat(FRAME); for (const s of [-1, 1]) { if (form === 'near') g.box([.03, Math.min(s * W, s * (W - .04)), -.014], [L - .02, Math.max(s * W, s * (W - .04)), -.008], {step: .4}); g.box([.03, Math.min(s * W, s * (W - .006)), -.050], [L - .02, Math.max(s * W, s * (W - .006)), -.014], {step: .4}); if (form === 'near') for (const x of [.07, .19]) g.at(place(x, s * (W - .022), 0), () => g.turn([[.007, 0], [.005, .003], [0, .004]], 8)); }
}
// Chain .6 long between two eyes at the height of the rail.
export function chain(g, {form}) {
  const L = .6, S = .11, H = RAIL.high, at = t => [L * (t - .5), 0, H - S * 4 * t * (1 - t)]; g.mat(BRIGHT);
  if (form !== 'near') { const m = form === 'far' ? 5 : 12; g.tube(Array.from({length: m + 1}, (_, i) => at(i / m)), .006, 4); return; }
  const n = 21, r = .0032;
  for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), e = unit(sub(b, a)), s = i % 2 ? [0, 1, 0] : unit(cross([0, 1, 0], e)), c = mul(add(a, b), .5), h = .019, w = .0085, k = 10; g.tube(Array.from({length: k + 1}, (_, j) => { const t = j / k * TAU, u = Math.cos(t), v = Math.sin(t); return add(c, add(mul(e, h * Math.sign(u) * Math.abs(u) ** .7), mul(s, w * v))); }), r, 5); }
}
