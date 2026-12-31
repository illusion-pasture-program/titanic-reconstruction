// The valve gear of a main engine, drawn: eccentrics with straps and rods, double-bar links
// with their blocks, drag rods, valve rods with guide and yoke, the weigh shaft with arms and
// bearings, and Brown's steam and hydraulic reversing engine. How it moves: ../main-engines.mjs
// (GEAR, BROWN, valveWorks, reverseWorks). This file holds form only.
//
// Axes: u forward along the shaft, w outboard (inboard is below 0), z up from the middle of the
// shaft. All is drawn for the port engine; the starboard one is its mirror.
//
// Measured, engine-room-elevation.jpg (89.2 px/m) and Fig. 53 (118.8 px/m): thickness of the weigh
// shaft (.26, .32 in its bearings, .345 in the middle), ends, coupling, five bearings of .43 by
// .69, boss, blade, head and pin of the arms, the slot in the head at 34 degrees to the arm; of
// the reversing engine all outer sizes. Not drawn there, so inferred after usual practice of
// about 1905 to 1914: eccentrics, straps, rods, links, blocks, guides.
import {place, mix, sub, mul, unit, cross, len} from '../core.mjs';
import {PI, TAU, aim, alongX, drum, bar} from '../rooms/machinery-kit.mjs';
import {BROWN, CHEST, CYL, GEAR, ZS, hand, valveAt} from '../main-engines.mjs';
import {VALVE_W} from './cylinders.mjs';
import {outer} from './columns.mjs';

const MAT = {bright: 'store/steel-oiled', forged: 'store/steel-dressed', rough: 'store/steel-rough', strap: 'store/steel-rough', cast: 'store/engine-enamel', brass: 'store/bronze-bearing', white: 'store/white-metal', pipe: 'store/copper-dull', sheet: 'store/planished-sheet', dark: 'store/engine-enamel'};
// Bearings of the weigh shaft from the middle of the chest, half their length, and where, from
// the middle of the bearing, a rib of the girder behind them stands (engine/columns.mjs).
export const HUNG = [{u: .29, b: .17, rib: -.036}, {u: -.305, b: .21, rib: .272}, {u: .33, b: .21, rib: -.250}, {u: -.268, b: .17, rib: .060}];
const RIB = -1.657, WALL = -1.618, PAD = -1.79; // inboard: ribs and wall of the girder between the columns, face of the pad on the HP column
const LEVEL = {near: 2, plain: 1, far: 0};
const SLOT = 34 * PI / 180;

// --- small tools ---------------------------------------------------------------------------
// A frame in the plane across the shaft: local z along Z, x along the shaft.
const across = (o, Z) => ({X: [1, 0, 0], Y: cross(Z, [1, 0, 0]), Z, o, flip: false});
const segs = (L, r) => L === 2 ? Math.min(48, Math.round(r > .07 ? 15 + r * 50 : 9 + r * 90)) : L === 1 ? Math.min(24, Math.round(6 + r * 24)) : Math.min(8, Math.round(4 + r * 7));
const arc = (y, z, r, a, b, n) => Array.from({length: n + 1}, (_, i) => { const t = mix(a, b, i / n); return [y + r * Math.cos(t), z + r * Math.sin(t)]; });
// Corners rounded off, inner ones too. A corner may bring its own radius as a third number.
function round(ring, r, n = 3) {
  const N = ring.length;
  return ring.flatMap((p, i) => {
    const k = p[2] ?? r; if (!k || !n) return [[p[0], p[1]]];
    const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), A = [(a[0] - p[0]) / da, (a[1] - p[1]) / da], B = [(b[0] - p[0]) / db, (b[1] - p[1]) / db];
    const cos = A[0] * B[0] + A[1] * B[1], half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2; if (half > 1.5) return [[p[0], p[1]]];
    const d = Math.min(k / Math.tan(half), da * .48, db * .48), P = [p[0] + A[0] * d, p[1] + A[1] * d], Q = [p[0] + B[0] * d, p[1] + B[1] * d];
    return Array.from({length: n + 1}, (_, j) => { const t = j / n; return [0, 1].map(c => (1 - t) ** 2 * P[c] + 2 * t * (1 - t) * p[c] + t * t * Q[c]); });
  });
}
const inset = (ring, e) => ring.map((p, i) => {
  const N = ring.length, a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], n = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }, A = n(a, p), B = n(p, b), k = Math.max(.35, 1 + A[0] * B[0] + A[1] * B[1]);
  return [p[0] + e * (A[0] + B[0]) / k, p[1] + e * (A[1] + B[1]) / k];
});
// A plate of any outline [[y, z], ...], anticlockwise seen from +x, from x0 to x1, its edges
// taken off by `e`. Faces and edge may be of different metal: planed faces, cast edge.
function slab(g, ring, x0, x1, {e = .008, L = 2, faces = null, step = .6} = {}) {
  const N = ring.length, sharp = []; ring.forEach((p, i) => { const a = ring[(i + N - 1) % N], b = ring[(i + 1) % N], t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > .55) sharp.push(i); }); if (sharp.includes(0)) sharp.push(N);
  const bev = L === 2 ? e : 0, inner = bev ? inset(ring, bev) : ring, row = (x, r) => r.map(([y, z]) => [x, y, z]), n = Math.max(1, Math.ceil((x1 - x0) / step)), mid = Array.from({length: n + 1}, (_, i) => row(mix(x0 + bev, x1 - bev, i / n), ring));
  g.loft(bev ? [row(x0, inner), ...mid, row(x1, inner)] : mid, {closeU: true, creaseCol: sharp, creaseRow: bev && L === 2 && bev > .012 ? [1, n + 1] : []});
  const was = g.material; if (faces) g.mat(faces);
  g.fill(inner, ([y, z]) => [x1, y, z], {step: L ? step : 9}); g.fill(inner, ([y, z]) => [x0, y, z], {step: L ? step : 9, flip: true}); g.material = was;
}
// Round things that lie along the shaft: pins, eyes, bosses.
const pin = (g, L, x0, x1, r, {y = 0, z = 0, e = .006} = {}) => g.at(alongX((x0 + x1) / 2, y, z), () => drum(g, r, -Math.abs(x1 - x0) / 2, Math.abs(x1 - x0) / 2, segs(L, r), {edge: L === 2 ? Math.min(e, r * .3) : 0}));
// The face of a brass bush, standing 3 mm proud of an eye, on the side `q` looks to.
const bush = (g, L, x, q, r, y = 0, z = 0) => { if (L < 2) return; const was = g.material; g.mat(MAT.brass); g.at(aim([x, y, z], [q, 0, 0]), () => g.turn([[r, 0], [r - .001, .003], [0, .003]], segs(L, r))); g.material = was; };
const lathe = (g, L, prof, r = Math.max(...prof.map(p => p[0]))) => g.turn(prof, segs(L, r));
// A nut on a stud, on its washer, standing on local z = 0.
function nut(g, L, r, h = r * 1.5, {stud = true, washer = false} = {}) {
  if (!L || L < 2 && r < .034) return; if (washer && L === 2) { g.turn([[r * 1.25, 0], [r * 1.25, r * .16], [0, r * .16]], 11); }
  const o = washer && L === 2 ? r * .16 : 0; g.turn(L === 2 ? [[r, o], [r, h * .84], [r * .88, h], [0, h]] : [[r, 0], [r, h], [0, h]], 6);
  if (stud && L === 2) g.turn([[r * .56, h], [r * .56, h + r * .42], [0, h + r * .55]], 7);
}
const nutAt = (g, L, o, dir, r, h, k) => L && g.at(aim(o, dir), () => nut(g, L, r, h, k));
// An oil cup with its lid: brass, .05 high.
const cup = (g, L, o, dir = [0, 0, 1], k = 1) => { if (L < 2) return; const was = g.material; g.mat(MAT.brass); g.at(aim(o, dir), () => g.turn([[.010 * k, 0], [.010 * k, .012 * k], [.022 * k, .018 * k], [.022 * k, .046 * k], [.024 * k, .047 * k], [.024 * k, .054 * k], [0, .061 * k]], 11)); g.material = was; };
// Forged shank of an oblong section with its corners taken off: [height, half y, half x].
function shank(g, L, list) {
  const k = L === 2 ? .30 : .2, sec =([z, y, x]) => { const c = Math.min(x, y) * k; return [[x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c], [-x + c, -y], [x - c, -y]].map(([a, b]) => [a, b, z]); };
  if (!L) { g.loft(list.filter((_, i) => i % 2 === 0 || i === list.length - 1).map(([z, y, x]) => [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); return; }
  g.loft(list.map(sec), {closeU: true, creaseCol: L === 2 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : []});
}

// --- one chest -------------------------------------------------------------------------------
const SHEAVE = .585, STRAP = .588, OUT = .675, LUG = .78, BAR = [.10, .165], DEEP = .10, HALF = .69, JAW = [.175, .245], DRAG = .385;

export function drawValve(g, p) {
  const {side, chest, form} = p.with, L = LEVEL[form] ?? 1, h = hand(side), M = place(0, 0, 0, 0, {mirror: h < 0}), c = CHEST[chest], v = valveAt({chest}), type = CYL[c.of].type;
  const part = (name, draw) => p.move(name, () => g.at(M, () => { g.step = .5; draw(); }));
  part('shaft', () => v.ends.forEach((e, i) => sheave(g, L, i ? GEAR.plane : -GEAR.plane, e)));
  [['rod-ahead', v.ends[0], v.A, -GEAR.plane], ['rod-astern', v.ends[1], v.B, GEAR.plane]].forEach(([name, e, eye, u]) => part(name, () => { const Z = unit(sub(eye, e)); g.at(across([0, e[1], e[2]], Z), () => eccentricRod(g, L, u, len(sub(eye, e)))); }));
  part('link', () => g.at(across(v.C, [0, -Math.sin(v.f), Math.cos(v.f)]), () => link(g, L, v)));
  part('die', () => g.at(across(v.die, unit(sub(v.die, v.heart))), () => die(g, L)));
  part('spindle', () => spindle(g, L, v.die[2], Math.abs(VALVE_W[type][0])));
  part('weigh', () => { const o = [0, ...GEAR.weigh]; g.at(across(o, unit(sub(v.tip, o))), () => arm(g, L, -Math.sign(HUNG[chest].u) * .09)); });
  part('drag', () => { for (const q of [-1, 1]) dragRod(g, L, [q * DRAG, v.tip[1], v.tip[2]], [q * DRAG, v.C[1], v.C[2]]); });
  g.at(M, () => { g.step = .5; guide(g, L); bearing(g, L, HUNG[chest]); });
}

// Two halves on the shaft, bolted together and keyed; the thin half planed, the thick one bored out.
function sheave(g, L, u, e) {
  const W = .075, N = segs(L, SHEAVE), t0 = Math.atan2(e[2], e[1]), ring = (y, z, r) => arc(y, z, r, t0, t0 + TAU, N).slice(0, -1), O = ring(e[1], e[2], SHEAVE), S = ring(0, 0, .345), row = (x, r) => r.map(([y, z]) => [x, y, z]);
  g.mat(MAT.bright); g.loft([row(u - W, O), row(u + W, O)], {closeU: true});
  for (const q of [-1, 1]) g.loft([row(u + q * W, S), row(u + q * W, O)], {closeU: true, flip: q > 0});
  if (!L) return;
  const d = [Math.cos(t0), Math.sin(t0)], n = [-d[1], d[0]], on = (a, b) => [e[1] * 0 + d[0] * a + n[0] * b, d[1] * a + n[1] * b];
  g.mat(MAT.forged); // boss round the shaft on the outer side, with its key
  const q = Math.sign(u), x = u + q * W; g.at(alongX(0, 0, 0), () => g.turn(q > 0 ? [[.345, x + .03], [.345, x], [.415, x], [.415, x + .020], [.405, x + .03], [.345, x + .03]].slice(1) : [[.345, x - .03], [.405, x - .03], [.415, x - .020], [.415, x], [.345, x]], segs(L, .4)));
  g.mat(MAT.bright); { const [y, z] = on(-.345, 0); g.at({X: [1, 0, 0], Y: [0, ...n], Z: [0, ...d], o: [x + q * .012, y, z], flip: false}, () => g.box([-.022, -.035, -.032], [.022, .035, .012], {bevel: .004})); }
  // Bolts that hold the halves, in pockets of the thick one; the joint between them.
  for (const b of [-1, 1]) { const [y, z] = on(.36, b * .27); for (const k of [-1, 1]) g.at({X: [1, 0, 0], Y: [0, ...n], Z: [0, ...d], o: [u + k * W, y, z], flip: false}, () => { g.mat(MAT.rough); g.box([k > 0 ? -.004 : -.0015, -.058, -.075], [k > 0 ? .0015 : .004, .058, .075], {}); g.mat(MAT.bright); g.at(place(0, 0, -.06), () => nut(g, L, .036, .05)); }); }
  if (L === 2) { g.mat(MAT.rough); for (const b of [-1, 1]) for (const k of [-1, 1]) { const [y0, z0] = on(.0, b * .42), [y1, z1] = on(.0, b * .555); bar(g, [u + k * W, y0, z0], [u + k * W, y1, z1], .0022, 4); } }
}

// Strap of cast steel in halves, lined with white metal, and the forged rod with its fork.
// Local: the eccentric at the origin, z along the rod, x from the middle of the chest.
function eccentricRod(g, L, u, l) {
  const W = .085, n = L === 2 ? 10 : L === 1 ? 5 : 2, a0 = Math.asin(.135 / OUT), lug = s => [[STRAP * Math.cos(.004), .003], [LUG, .003, .014], [LUG, .092, .03], [LUG - .03, .125, .02], [OUT * Math.cos(a0) + .012, .125, .02]], top = Math.acos(.34 / OUT);
  const upper = round([...lug(1), ...arc(0, 0, OUT, a0 + .06, top, n).map(q => [...q, 0]), [.315, .752, .02], [-.315, .752, .02], ...arc(0, 0, OUT, PI - top, PI - a0 - .06, n).map(q => [...q, 0]), ...lug(1).map(([y, z, r]) => [-y, z, r]).reverse(), ...arc(0, 0, STRAP, PI - .02, .02, 2 * n).map(q => [...q, 0])], 0, L === 2 ? 3 : 1);
  const lower = round([...arc(0, 0, STRAP, -.02, -PI + .02, 2 * n).map(q => [...q, 0]), ...lug(1).map(([y, z, r]) => [-y, -z, r]), ...arc(0, 0, OUT, PI + a0 + .06, 1.5 * PI - .16, n).map(q => [...q, 0]), [-.095, -.705, .02], [.095, -.705, .02], ...arc(0, 0, OUT, 1.5 * PI + .16, TAU - a0 - .06, n).map(q => [...q, 0]), ...lug(1).map(([y, z, r]) => [y, -z, r]).reverse()], 0, L === 2 ? 3 : 1);
  g.mat(MAT.strap); if (L) for (const r of [upper, lower]) slab(g, r, u - W, u + W, {L, e: .010}); else { g.at(alongX(0, 0, 0), () => g.turn([[STRAP, u - W], [.705, u - W], [.705, u + W], [STRAP, u + W]], 14)); g.box([u - W, -.31, .60], [u + W, .31, .76], {}); }
  if (L) {
    // A rib round each half, from lug to lug.
    const rib = (a, b) => slab(g, [...arc(0, 0, OUT + .034, a, b, n), ...arc(0, 0, OUT - .01, b, a, n)], u - .020, u + .020, {L, e: .006});
    rib(a0 + .11, top - .03); rib(PI - top + .03, PI - a0 - .11); rib(PI + a0 + .11, 1.5 * PI - .17); rib(1.5 * PI + .17, TAU - a0 - .11);
    for (const s of [-1, 1]) { g.mat(MAT.bright); for (const k of [-1, 1]) g.at(place(u, s * .728, k * .125, 0, {tilt: k > 0 ? 0 : PI}), () => nut(g, L, .046, .062, {washer: true})); if (L === 2) { g.mat(MAT.brass); g.box([u - W + .006, s * .60, -.003], [u + W - .006, s * (LUG - .008), .003], {}); } }
    // Edge of the white metal on both faces.
    g.mat(MAT.white); for (const k of [-1, 1]) { g.at(alongX(0, 0, 0), () => { const x = u + k * (W + .0012), a = [STRAP + .016, x], b = [STRAP, x]; g.turn(k > 0 ? [a, b] : [b, a], segs(L, OUT)); }); }
    // Oil box on the strap, fed from above by the wiper on the column; its pipe to the lining.
    g.mat(MAT.brass); g.box([u - .04, .345, .60], [u + .04, .43, .70], {bevel: .008}); g.box([u - .046, .339, .70], [u + .046, .436, .712], {bevel: .004}); if (L === 2) { g.mat(MAT.pipe); g.tube([[u, .43, .65], [u, .49, .64], [u, .52, .58], [u, .50, .50]], .008, 7); g.mat(MAT.brass); g.at(aim([u, .497, .488], [0, .24, .97]), () => g.turn([[.016, 0], [.016, .036], [.012, .040], [.0085, .042]], 6)); } // a union where it goes in
  }
  // Foot of the rod on the strap.
  g.mat(MAT.bright); g.box([u - .078, -.305, .754], [u + .078, .305, .826], {bevel: L > 1 ?.010 : 0});
  if (L) for (const s of [-1, 1]) { g.at(place(u, s * .235, .826), () => nut(g, L, .050, .072, {washer: true})); g.at(place(u, s * .235, .64, 0, {tilt: PI}), () => nut(g, L, .050, .055)); }
  g.mat(MAT.forged); const b0 = l - .60, b1 = l - .325; g.at(place(u, 0, 0), () => shank(g, L, [[.82, .185, .072], [.87, .150, .064], [.95, .122, .056], [1.10, .110, .050], [2.0, .100, .047], [2.8, .090, .045], [b0 - .20, .086, .045], [b0 - .02, .068, .046], [b0 + .03, .067, .046]]));
  // The fork takes the pins of both bars. The rod stands to one side of its middle.
  g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => {
    const d = -u, O = JAW[1], I = JAW[0]; slab(g, round([[d - .047, b0], [d + .047, b0], [d + .047, b0 + .06, .12], [O, b0 + .20, .13], [O, l - .02], [I, l - .02], [I, b1 + .02, .09], [-I, b1 + .02, .09], [-I, l - .02], [-O, l - .02], [-O, b0 + .20, .13], [d - .047, b0 + .06, .12]], 0, L === 2 ? 5 : L * 2), -.066, .066, {L, e: .012});
  });
  if (L) for (const q of [-1, 1]) { g.mat(MAT.bright); pin(g, L, q * JAW[0], q * JAW[1], .112, {z: l, e: .008}); if (L) { bush(g, L, q * JAW[1], q, .072, 0, l); cup(g, L, [q * .21, 0, l + .108]); } }
}

// Two bars, held apart by a distance piece at each end. The eccentric rods hold the pins on
// the outside of the bars near the ends, the drag rods those of the middle.
function link(g, L, v) {
  const R = Math.hypot(GEAR.z, GEAR.eye), m = L === 2 ? 14 : 7, on = (y, o) => { const t = y / R; return [(R + o) * Math.sin(t), (R + o) * Math.cos(t) - R]; }, line = (o, a, b) => Array.from({length: m + 1}, (_, i) => on(mix(a, b, i / m), o));
  const ring = round([...line(-DEEP, -HALF, HALF).map((q, i) => [...q, i && i < m ? 0 : .05]), ...line(DEEP, HALF, -HALF).map((q, i) => [...q, i && i < m ? 0 : .05])], 0, L === 2 ? 4 : 2), rel = P => { const d = sub(P, v.C); return d[1] * Math.cos(v.f) + d[2] * Math.sin(v.f); };
  g.mat(MAT.bright); for (const q of [-1, 1]) {
    slab(g, ring, Math.min(q * BAR[0], q * BAR[1]), Math.max(q * BAR[0], q * BAR[1]), {L, e: .007});
    for (const P of [v.A, v.B]) { const y = rel(P); g.at(aim([q * .163, y, 0], [q, 0, 0]), () => lathe(g, L, L === 2 ? [[.088, 0], [.088, .007], [.085, .009], [.052, .009], [.052, .087], [.078, .087], [.078, .099], [.075, .101], [0, .101]] : [[.052, 0], [.052, .087], [.075, .087], [.075, .101], [0, .101]])); if (L) { g.at(aim([q * .264, y, 0], [q, 0, 0]), () => nut(g, L, .040, .022, {stud: false})); } }
    g.at(aim([q * .16, 0, 0], [q, 0, 0]), () => lathe(g, L, L ? [[.098, 0], [.098, .012], [.094, .018], [.090, .10], [.082, .165], [.062, .168], [.062, .281], [.092, .281], [.092, .300], [.084, .308], [0, .310]] : [[.095, 0], [.09, .16], [.062, .168], [.062, .30], [0, .30]]));
  }
  for (const s of [-1, 1]) { const [y, z] = on(s * .655, 0); g.mat(MAT.forged); pin(g, L, -BAR[0], BAR[0], .030, {y, z}); if (L) for (const q of [-1, 1]) { g.mat(MAT.bright); nutAt(g, L, [q * BAR[1], y, z], [q, 0, 0], .030, .034); } }
}

// The block: a shoe on each bar, over and under it, on the pin of the valve rod.
function die(g, L) {
  for (const q of [-1, 1]) {
    const box = (a, b, y, z0, z1, e) => g.box([q * a, -y, z0], [q * b, y, z1], {bevel: L > 1 ?e : 0});
    g.mat(MAT.bright); box(.063, .0965, .094, -.155, .155, .006); g.mat(MAT.brass); for (const s of [-1, 1]) box(.0960, .162, .094, s * .1035, s * .155, .005);
    if (L) { g.mat(MAT.bright); for (const y of [-.055, .055]) for (const s of [-1, 1]) g.at(place(q * .131, y, s * .155, 0, {tilt: s > 0 ? 0 : PI}), () => nut(g, L, .016, .016, {stud: false})); }
  }
}

function spindle(g, L, z, W) {
  const from = z - GEAR.z, y = 5.485 + from, chest = 10.22 - ZS + from; // the yoke; at 9.17 in the ship in the middle of its travel
  g.mat(MAT.bright); pin(g, L, -.060, .060, .098, {z}); pin(g, L, -.095, .095, .050, {z, e: .003}); if (L === 2) { g.mat(MAT.brass); pin(g, L, -.0615, .0615, .066, {z, e: .001}); g.mat(MAT.bright); }
  shank(g, L, [[.05, .070, .058], [.12, .070, .058], [.17, .066, .058], [.215, .055, .055]].map(([a, b, c]) => [z + a, b, c]));
  g.at(place(0, 0, 0), () => lathe(g, L, [[.060, z + .20], [.074, z + .215], [.074, z + .245], [.060, z + .26], ...(W ? [[.060, y - .13], [.052, y - .12], [.052, y], [0, y]] : [[.060, 5.7 + from], [.052, 5.74 + from], [.052, chest], [0, chest]])], .06));
  if (!W) return;
  // Yoke: deep in the middle, a boss at each end with nuts over and under.
  g.mat(MAT.forged); slab(g, round([[-W, -.062], [-.16, -.115, .1], [.16, -.115, .1], [W, -.062], [W, .062], [.16, .115, .1], [-.16, .115, .1], [-W, .062]], 0, L === 2 ? 4 : 1).map(([a, b]) => [a, y + b]), -.062, .062, {L, e: .012, faces: MAT.bright});
  g.mat(MAT.bright); for (const w of [-W, W]) g.at(place(0, w, y), () => { lathe(g, L, L ? [[.050, -.085], [.068, -.080], [.070, -.075], [.070, .075], [.068, .080], [.050, .085]] : [[.07, -.08], [.07, .08]], .07); drum(g, .048, -.10, chest - y, segs(L, .048), {step: .5}); if (L) { g.at(place(0, 0, .083), () => nut(g, L, .066, .058, {stud: false})); g.at(place(0, 0, .143), () => nut(g, L, .066, .030, {stud: false})); g.at(place(0, 0, -.083, 0, {tilt: PI}), () => nut(g, L, .066, .058)); } });
  g.at(place(0, 0, y + .112), () => { if (L) { nut(g, L, .084, .085, {washer: true}); } });
}

// Arm of the weigh shaft, z along it. Its head has a slot, across the drag rods when the gear is
// astern and nearly along them ahead: there a screw sets the cut-off of this cylinder alone.
function arm(g, L, ub) {
  const l = GEAR.arm; g.mat(MAT.forged);
  g.at(alongX(ub, 0, 0), () => lathe(g, L, L ? [[.162, -.130], [.245, -.130], [.262, -.113], [.262, .113], [.245, .130], [.162, .130]] : [[.162, -.13], [.262, -.13], [.262, .13], [.162, .13]]));
  slab(g, round([[-.175, .12], [.175, .12], [.128, .42, .3], [.098, .80], [-.098, .80], [-.128, .42, .3]], .01, L === 2 ? 5 : 1), -.047, .047, {L, e: .012, faces: MAT.bright});
  if (L === 2) { g.mat(MAT.bright); for (const q of [-1, 1]) g.box([ub + q * .128, -.032, -.205], [ub + q * .150, .032, -.150], {bevel: .004}); /* key */ g.mat(MAT.forged); for (const q of [-1, 1]) slab(g, round([[-.075, .24], [.075, .24], [.03, .40, .05], [-.03, .40, .05]], 0, 2), Math.min(q * .044, q * .085), Math.max(q * .044, q * .085), {L, e: .012}); }
  g.at({X: [1, 0, 0], Y: [0, Math.cos(SLOT), Math.sin(SLOT)], Z: [0, -Math.sin(SLOT), Math.cos(SLOT)], o: [0, 0, l], flip: false}, () => {
    const e = L ? .012 : 0; g.mat(MAT.bright);
    if (L) for (const q of [-1, 1]) { g.box([-.100, q * .067, -.246], [.100, q * .126, .246], {bevel: e}); g.box([-.098, -.075, q * .160], [.098, .075, q * .245], {bevel: .006}); } else g.box([-.1, -.126, -.246], [.1, .126, .246]);
    if (L) {
      g.mat(MAT.brass); g.box([-.094, -.066, -.088], [.094, .066, .088], {bevel: .004});
      g.mat(MAT.bright); for (const q of [-1, 1]) { g.at(place(0, 0, q * .08, 0, {tilt: q > 0 ? 0 : PI}), () => { drum(g, .021, 0, q > 0 ? .285 : .22, L === 2 ? 12 : 7); g.at(place(0, 0, .165), () => nut(g, L, .040, .034, {stud: false})); if (q > 0) g.at(place(0, 0, .203), () => nut(g, L, .040, .022, {stud: false})); }); }
      if (L === 2) { g.mat(MAT.brass); g.box([.1, .080, -.15], [.1025, .112, .15], {}); g.mat(MAT.rough); for (let i = -6; i <= 6; i++) g.box([.1025, .088, i * .022 - .001], [.1031, i % 3 ? .100 : .108, i * .022 + .001], {}); }
    }
  });
  g.mat(MAT.bright); for (const q of [-1, 1]) g.at(aim([q * .09, 0, l], [q, 0, 0]), () => lathe(g, L, L ? [[.118, 0], [.118, .034], [.112, .040], [.098, .043], [.088, .13], [.078, .238], [.062, .242], [.062, .351], [.092, .351], [.092, .370], [.084, .378], [0, .380]] : [[.10, 0], [.08, .23], [.062, .24], [.062, .37], [0, .37]]));
}

function dragRod(g, L, a, b) {
  const l = len(sub(b, a)); g.at(across(a, unit(sub(b, a))), () => {
    g.mat(MAT.bright); lathe(g, L, L ? [[.036, .09], [.042, .13], [.034, .19], [.040, l / 2], [.034, l - .19], [.042, l - .13], [.036, l - .09]] : [[.037, .09], [.037, l - .09]], .04);
    if (L) for (const z of [0, l]) { g.mat(MAT.bright); pin(g, L, -.050, .050, .102, {z, e: .008}); for (const k of [-1, 1]) bush(g, L, k * .050, k, .080, 0, z); }
  });
  cup(g, L, [a[0], a[1], a[2] + .098]); cup(g, L, [b[0], b[1], b[2] + .098]);
}

// Guide of the valve rod: a casting hung from the floor of the chest, its two legs before and
// behind the yoke, with a long bush in its foot.
function guide(g, L) {
  const z = GEAR.guide, top = 9.92 - ZS, n = L === 2 ? 5 : 2; g.mat(MAT.cast);
  g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => slab(g, round([[-.17, z - .12, .05], [.17, z - .12, .05], [.340, z + .33, .14], [.340, top - .02], [.245, top - .02], [.245, z + .37, .12], [.13, z + .17, .06], [-.13, z + .17, .06], [-.245, z + .37, .12], [-.245, top - .02], [-.340, top - .02], [-.340, z + .33, .14]], .012, n), -.040, .040, {L, e: .010}));
  for (const q of [-1, 1]) {
    // Flange of the leg and its foot under the chest.
    const run = [[.335, z + .31], [.335, z + .55], [.335, top - .22], [.335, top - .03]], half = [.075, .095, .105, .15]; g.loft(run.map(([u, zz], i) => [[q * u, -half[i], zz], [q * (u + .032), -half[i], zz], [q * (u + .032), half[i], zz], [q * u, half[i], zz]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: q < 0}); g.fill([[-half[0], 0], [half[0], 0], [half[0], .032], [-half[0], .032]], ([w, a]) => [q * (.335 + a), w, z + .31], {flip: q < 0, step: 1});
    g.box([q * .225, -.17, top - .038], [q * .435, .17, top], {bevel: L > 1 ?.008 : 0}); if (L) { g.mat(MAT.bright); for (const w of [-.125, .125]) for (const u of [.268, .402]) g.at(place(q * u, w, top - .038, 0, {tilt: PI}), () => nut(g, L, .026, .034, {washer: true})); g.mat(MAT.cast); }
  }
  g.at(place(0, 0, z), () => {
    lathe(g, L, L ? [[.066, -.175], [.118, -.175], [.126, -.167], [.126, .165], [.150, .172], [.150, .200], [.064, .200]] : [[.064, -.17], [.126, -.17], [.126, .2], [.064, .2]]);
    if (!L) return; g.mat(MAT.brass); lathe(g, L, [[.0625, -.190], [.084, -.190], [.088, -.186], [.088, -.174]]); lathe(g, L, [[.150, .200], [.150, .222], [.092, .226], [.092, .244], [.0625, .248]]);
    g.mat(MAT.bright); for (const s of [-1, 1]) g.at(place(0, s * .120, .222), () => nut(g, L, .021, .026)); cup(g, L, [0, .126, .05], [0, .7, .7], 1.3); cup(g, L, [0, -.126, .05], [0, -.7, .7], 1.3);
  });
}

// Bearing of the weigh shaft: body, cap below it held by four bolts, brasses with collars.
function bearing(g, L, {u, b, rib}) {
  const [w, z] = GEAR.weigh, r = .165, n = L === 2 ? 12 : L === 1 ? 6 : 3;
  g.at(place(u, w, z), () => {
    g.mat(MAT.cast); const reach = RIB - w;
    slab(g, round([...arc(0, 0, r, PI, 0, n).map(q => [...q, 0]), [reach, .004, .01], [reach, .33, .02], [-.12, .33, .10], [-.275, .20, .10], [-.275, .004, .01]].map(([y, a, k]) => [y, Math.max(a, .004), k]), 0, L === 2 ? 5 : 2), -b, b, {L, e: .014});
    slab(g, round([...arc(0, 0, r, TAU, PI, n).map(q => [...q, 0]), [-.275, -.004, .01], [-.275, -.115, .025], [-.183, -.115, .035], [-.140, -.36, .06], [.140, -.36, .06], [.183, -.115, .035], [.262, -.115, .025], [.262, -.004, .01]].map(([y, a, k]) => [y, Math.min(a, -.004), k]), 0, L === 2 ? 5 : 2), -b, b, {L, e: .014});
    if (L) {
      g.mat(MAT.brass); g.at(alongX(0, 0, 0), () => { for (const q of [-1, 1]) g.turn(q > 0 ? [[.202, b - .004], [.202, b + .012], [.198, b + .016], [.1645, b + .016]] : [[.1645, -b - .016], [.198, -b - .016], [.202, -b - .012], [.202, -b + .004]], segs(L, .2)); });
      g.mat(MAT.bright); for (const s of [-1, 1]) for (const q of [-1, 1]) { g.at(place(q * b * .55, s * .228, -.115, 0, {tilt: PI}), () => nut(g, L, .030, .046, {washer: true})); }
      if (L === 2) { g.mat(MAT.brass); for (const s of [-1, 1]) g.box([-b + .02, s * .175, -.0045], [b - .02, s * .255, .0045], {}); }
      cup(g, L, [0, -.20, .262], [0, -.55, .83], 1.5);
    }
    // Foot: on the girder between the columns a plate that widens upward, as drawn, with two ribs.
    // It bears on the ribs of the girder; two fillers beside the rib reach its wall.
    g.mat(MAT.cast); {
      const z0 = 9.155 - ZS - z, z1 = 9.62 - ZS - z, edge = .30, gap = .045, strips = [[-edge, Math.min(edge, rib - gap)], [Math.max(-edge, rib + gap), edge]];
      for (const [a, c] of strips) if (c - a > .06) g.box([a, reach - .004, z1 - .20], [c, WALL - w, z1 - .015], {bevel: L === 2 ? .004 : 0});
      const plate = round([[-b, .06], [b, .06], [b, z0 + .02, .05], [.355, z1 - .10, .05], [.355, z1, .03], [-.355, z1, .03], [-.355, z1 - .10, .05], [-b, z0 + .02, .05]], 0, L === 2 ? 4 : 1);
      g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => slab(g, plate, reach - .055, reach, {L, e: .008}));
      if (L) { for (const q of [-1, 1]) slab(g, round([[-.10, .30], [reach - .03, .30], [reach - .03, z1 - .05], [reach - .10, z1 - .05, .02], [.05, .42, .12], [-.10, .335]], 0, L === 2 ? 5 : 2), q * b * .62 - .018, q * b * .62 + .018, {L, e: .006}); g.mat(MAT.bright); for (const [x, zz] of [[-.30, z1 - .06], [0, z1 - .06], [.30, z1 - .06], [-.235, z1 - .22], [.235, z1 - .22], [0, z1 - .22]]) nutAt(g, L, [x, reach - .055, zz], [0, -1, 0], .034, .046, {washer: true}); }
    }
  });
}
// The one on the column has no room for a bracket: its seat is bolted flat to the pad and its cap
// comes off inboard.
function block(g, L, u, b) {
  const [w, z] = GEAR.weigh, r = .165, n = L === 2 ? 12 : L === 1 ? 6 : 3, k = L === 2 ? 5 : 2, back = PAD - w, soft = q => [...q, 0];
  g.at(place(u, w, z), () => {
    g.mat(MAT.cast);
    slab(g, round([[back, -.345, .02], [back, .345, .02], [back - .062, .345, .02], [back - .062, .262, .03], [.004, .262, .02], ...arc(0, 0, r, PI / 2 - .024, -PI / 2 + .024, n).map(soft), [.004, -.262, .02], [back - .062, -.262, .03], [back - .062, -.345, .02]], 0, k), -b, b, {L, e: .012});
    slab(g, round([[-.004, .262, .02], [-.105, .262, .03], [-.105, .205, .03], [-.242, .11, .07], [-.242, -.11, .07], [-.105, -.205, .03], [-.105, -.262, .03], [-.004, -.262, .02], ...arc(0, 0, r, -PI / 2 - .024, -1.5 * PI + .024, n).map(soft)], 0, k), -b, b, {L, e: .012});
    if (!L) return;
    g.mat(MAT.brass); g.at(alongX(0, 0, 0), () => { for (const q of [-1, 1]) g.turn(q > 0 ? [[.202, b - .004], [.202, b + .012], [.198, b + .016], [.1645, b + .016]] : [[.1645, -b - .016], [.198, -b - .016], [.202, -b - .012], [.202, -b + .004]], segs(L, .2)); });
    if (L === 2) for (const s of [-1, 1]) g.box([-b + .02, -.0045, s * .175], [b - .02, .0045, s * .250], {});
    g.mat(MAT.bright); for (const q of [-1, 1]) for (const s of [-1, 1]) { nutAt(g, L, [q * b * .6, -.105, s * .234], [0, -1, 0], .032, .046, {washer: true}); nutAt(g, L, [q * b * .6, back - .062, s * .305], [0, -1, 0], .030, .042); }
    cup(g, L, [0, .02, .258], [0, 0, 1], 1.5);
  });
}

// --- the weigh shaft and Brown's engine --------------------------------------------------------
// Local: the origin on the middle line of the shaft at BROWN.u.
export function drawReverse(g, p) {
  const h = hand(p.with.side), M = place(0, 0, 0, 0, {mirror: h < 0}), L = LEVEL[p.with.form] ?? 1, W = p.works, [e, q] = W.links[0].pins.map(([a, b, c]) => [a, h * b, c]), o = [0, ...GEAR.weigh], S = BROWN.side;
  const part = (name, draw) => p.move(name, () => g.at(M, () => { g.step = .5; draw(); }));
  part('weigh', () => { weighShaft(g, L); g.at(across(o, unit(sub(e, o))), () => throwArm(g, L)); });
  part('rod', () => { for (const k of [-1, 1]) sideRod(g, L, [k * S, q[1], q[2]], [k * S, e[1], e[2]]); });
  part('ram', () => ram(g, L, q));
  g.at(M, () => { g.step = .5; block(g, L, 2.90 - BROWN.u, .21); g.at(place(0, BROWN.w, 0), () => standing(g, L)); });
}

function weighShaft(g, L) {
  const [w, z] = GEAR.weigh, way = [[-5.86, 0], [-5.86, .150], [-5.85, .160], [-5.15, .160], [-4.98, .130], [-4.2, .130], [-3.4, .130], [-2.6, .130], [-1.72, .130], [-1.52, .160], [-.62, .160], [-.60, .172], [-.10, .172], [-.035, .190], [-.035, .335], [.058, .335], [.060, .330], [.062, .335], [.155, .335], [.155, .190], [.22, .172], [.58, .172], [.60, .160], [1.5, .160], [2.2, .160], [3.18, .160], [3.38, .130], [4.2, .130], [4.95, .130], [5.10, .160], [5.89, .160], [5.90, .150], [5.90, 0]];
  g.mat(MAT.bright); g.at(alongX(-BROWN.u, w, z), () => g.turn(way.map(([u, r]) => [r, u]), segs(L, L === 2 ? .3 : .17)));
  if (!L) return; for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * TAU, y = w + .262 * Math.cos(t), zz = z + .262 * Math.sin(t); nutAt(g, L, [.155 - BROWN.u, y, zz], [1, 0, 0], .038, .050); nutAt(g, L, [-.035 - BROWN.u, y, zz], [-1, 0, 0], .038, .042, {stud: false}); }
}

function throwArm(g, L) {
  const l = BROWN.arm; g.mat(MAT.forged); g.at(alongX(0, 0, 0), () => lathe(g, L, [[.162, -.150], [.212, -.150], [.230, -.132], [.230, .132], [.212, .150], [.162, .150]])); // no more: the raking face of the column stands .242 from the middle of the shaft
  slab(g, round([[-.205, .10], [.205, .10],[.135, .60, .5], [.125, .86], [-.125, .86], [-.135, .60, .5]], .01, L === 2 ? 5 : 1), -.075, .075, {L, e: .014, faces: MAT.bright}); g.mat(MAT.bright); pin(g, L, -.125, .125, .142, {z: l, e: .014});
  if (L) { g.box([-.172, -.036, .150], [-.148, .036, .200], {bevel: .004}); g.box([.148, -.036, .150], [.172, .036, .200], {bevel: .004}); }
  journals(g, L, l, .120);
}
// A pin through, with a journal at both ends for the side rods.
const journals = (g, L, z, from) => { g.mat(MAT.bright); for (const k of [-1, 1]) g.at(aim([k * from, 0, z], [k, 0, 0]), () => lathe(g, L, [[.100, 0], [.092, .310 - from - .02], [.092, .310 - from], [.066, .312 - from], [.066, .436 - from], [.090, .438 - from], [.090, .456 - from], [.04, .462 - from], [0, .462 - from]])); };

// Round rod with a square foot, brasses, cap and two bolts at either end.
function sideRod(g, L, a, b) {
  const l = len(sub(b, a)), Z = unit(sub(b, a)); g.at(across(a, Z), () => { g.mat(MAT.bright); lathe(g, L, L ? [[.10, .150], [.092, .165], [.060, .24], [.050, .33], [.054, l / 2], [.050, l - .33], [.060, l - .24], [.092, l - .165], [.10, l - .150]] : [[.053, .15], [.053, l - .15]], .06); });
  for (const [o, d] of [[a, mul(Z, -1)], [b, Z]]) g.at(across(o, d), () => { // z away from the rod
    const box = (y, z0, z1, x = .055, e = .007) => g.box([-x, -y, z0], [x, y, z1], {bevel: L > 1 ?e : 0});
    g.mat(MAT.bright); box(.118, -.155, -.098); box(.118, .098, .148); g.mat(MAT.brass); box(.106, -.097, -.002, .058, .005); box(.106, .002, .097, .058, .005); if (!L) return;
    g.mat(MAT.bright); for (const y of [-.084, .084]) { g.at(place(0, y, .148), () => nut(g, L, .028, .040)); g.at(place(0, y, -.155, 0, {tilt: PI}), () => nut(g, L, .028, .022, {stud: false})); }
  });
}

function ram(g, L, [, y, z]) {
  g.at(place(0, y, z), () => {
    g.mat(MAT.forged); g.box([-.215, -.128, -.150], [.215, .128, .150], {bevel: L > 1 ?.022 : 0}); for (const s of [-1, 1]) { g.mat(MAT.forged); g.box([-.190, s * .12, -.115], [.190, s * .246, .115], {bevel: L > 1 ?.012 : 0}); g.mat(MAT.brass); g.box([-.186, s * .245, -.111], [.186, s * .2665, .111], {}); }
    journals(g, L, 0, .205);
    g.mat(MAT.bright); lathe(g, L, [[.055, .14], [.055, .9], [.055, 1.38], [0, 1.38]], .055); lathe(g, L, [[0, -1.44], [.055, -1.44], [.055, -.7], [.055, -.14]], .055);
    if (L) for (const s of [-1, 1]) g.at(place(0, 0, s * .150, 0, {tilt: s > 0 ? 0 : PI}), () => { g.turn([[.096, 0], [.096, .055], [.084, .066], [.0552, .066]], 6); });
    // A flat bar on the end of the pin, with a foot that points forward below: drawn on Plate VII.
    // Inferred that it shows how far the gear is thrown.
    g.mat(MAT.bright); pin(g, L, .468, .496, .052, {e: .004}); g.box([.472, -.024, -1.42], [.492, .024, -.03], {bevel: L > 1 ?.003 : 0, step: .7}); g.box([.480, -.016, -1.415], [.600, .016, -1.385], {bevel: L > 1 ?.004 : 0});
  });
}

// Holds the steam cylinder to the raking inboard face of the HP column, which begins just before
// the middle line of the engine; so its foot stands a little forward.
function bracket(g, L) {
  const zm = 3.295, face = z => -outer(z + ZS) - BROWN.w, N = unit([0, -1, .1592]), k = L === 2 ? 4 : 1, u0 = -.03, u1 = .41; g.mat(MAT.cast);
  if (L) lathe(g, L, [[.212, 3.105], [.236, 3.110], [.240, 3.118], [.240, 3.472], [.236, 3.480], [.212, 3.485]]);
  for (const z of L ? [3.13, 3.46] : [3.13]) { const e = face(z) - .03; g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, z], flip: false}, () => slab(g, round([[-.17, .14], [.17, .14], [.17, .30, .20], [u1 - .03, .60, .20], [u1 - .03, e], [u0 + .03, e], [u0 + .03, .66, .15], [-.17, .36, .20]], 0, k), -.018, L ? .018 : .35, {L, e: .006})); }
  if (!L) return;
  for (const u of [.02, .20]) slab(g, [[.20, 3.14], [face(3.14) - .03, 3.14], [face(3.45) - .03, 3.45], [.20, 3.45]], u - .016, u + .016, {L, e: 0});
  g.at({X: [1, 0, 0], Y: cross(N, [1, 0, 0]), Z: N, o: [0, face(zm), zm], flip: false}, () => {
    g.box([u0, -.245, -.004], [u1, .245, .042], {bevel: .008}); g.mat(MAT.bright); for (const x of [u0 + .055, (u0 + u1) / 2, u1 - .055]) for (const s of [-1, 1]) g.at(place(x, s * .212, .042), () => nut(g, L, .026, .036, {washer: true}));
  });
}

// What stands still of it: hydraulic cylinder in its base, frame, steam cylinder and valve chest.
function standing(g, L) {
  // It stands on the floor, z 3.43 in the ship, and a bowl of it goes .16 lower: both drawings. Its
  // aft outboard corner is cut back for the foot of the column there, which it would touch by 4 cm.
  const foot = 3.405 - ZS, y0 = -.50, y1 = .36, n = L === 2 ? 10 : L === 1 ? 6 : 3, CUT = .13, plan = {X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, side = e => round([[-.4125 - e, y0 + .02 - e], [.4125 + e, y0 + .02 - e], [.4125 + e, y1 - .02 + e], [-.372, y1 - .02 + e], [-.372, CUT, .01], [-.4125 - e, CUT]], .03, L === 2 ? 4 : 1);
  g.mat(MAT.dark); g.at(plan, () => { slab(g, side(0), foot, .90, {L, e: 0}); if (L) slab(g, side(.020), foot, foot + .065, {L, e: .008}); }); g.box([-.4325, y0, .875], [.4325, y1, .932], {bevel: L > 1 ?.012 : 0});
  g.loft([[-.27, .33, -.40, .075], [-.27, .33, -.40, .075], [-.17, .22, -.32, .0]].map(([a, b, c, d], i) => [[a, c], [b, c], [b, d], [a, d]].map(([u, y]) => [u, y, [foot + .01, 3.33 - ZS, 3.265 - ZS][i]])), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true}); if (L) g.fill([[-.17, -.32], [.22, -.32], [.22, 0], [-.17, 0]], ([u, y]) => [u, y, 3.265 - ZS], {flip: true, step: 1});
  if (L === 2) { // raised borders on its four sides
    const z0 = foot + .06, z1 = .87;
    for (const s of [-1, 1]) { const a = s > 0 ? -.355 : -.39, m = a + .08; for (const [p, q, c, d] of [[a, m, z0, z1], [.31, .39, z0, z1], [m - .01, .32, .78, z1], [m - .01, .32, z0, z0 + .10]]) g.box([p, s < 0 ? y0 : y1 - .022, c], [q, s < 0 ? y0 + .022 : y1, d], {bevel: .008}); }
    for (const s of [-1, 1]) { const b = s > 0 ? y1 - .03 : CUT - .012, m = b - .08; for (const [p, q, c, d] of [[y0 + .03, y0 + .11, z0, z1], [m, b, z0, z1], [y0 + .1, m + .01, .78, z1], [y0 + .1, m + .01, z0, z0 + .10]]) g.box([s * .410, p, c], [s * .4305, q, d], {bevel: .008}); }
  }
  // Door of the hydraulic cylinder, inboard.
  if (L) { g.at(aim([0, y0 + .021, .33], [0, -1, 0]), () => { lathe(g, L, [[.245, 0], [.245, .022], [.235, .030], [.12, .034], [.11, .046], [0, .046]]); g.mat(MAT.bright); const m = L === 2 ? 12 : 8; for (let i = 0; i < m; i++) { const t = i / m * TAU; g.at(place(.212 * Math.cos(t), .212 * Math.sin(t), .030), () => nut(g, L, .017, .020)); } }); }
  // Stuffing box of the hydraulic cylinder.
  g.mat(MAT.cast); lathe(g, L, [[.215, .932], [.215, .972], [.205, .980], [.140, .985], [.135, 1.10], [.165, 1.11], [.165, 1.135]]); g.mat(MAT.brass); lathe(g, L, [[.165, 1.135], [.165, 1.160], [.095, 1.165], [.090, 1.185], [.0575, 1.188]]);
  if (L) { g.mat(MAT.bright); for (let i = 0; i < 4; i++) { const t = (i + .5) / 4 * TAU; g.at(place(.132 * Math.cos(t), .132 * Math.sin(t), 1.160), () => nut(g, L, .018, .024)); } const m = 8; for (let i = 0; i < m; i++) { const t = i / m * TAU; g.at(place(.183 * Math.cos(t), .183 * Math.sin(t), .976), () => nut(g, L, .017, .022)); } }
  // Frame: an arch over the crosshead, open to the side rods, its inner faces the slides.
  g.mat(MAT.dark); const arch = (O, I, top, r) => round([[-O, .932], [-I, .932], ...arc(0, 2.62, I, PI, 0, n), [I, .932], [O, .932], [O, 2.72, .12], [r, top, .03], [-r, top, .03], [-O, 2.72, .12]].map(q => q.length === 2 ? [...q, 0] : q), 0, L === 2 ? 4 : 1).reverse();
  const ccw = r => { let s = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s > 0 ? r : [...r].reverse(); };
  slab(g, ccw(arch(.330, .268, 2.965, .26)), -.262, .262, {L, e: .008}); if (L) for (const s of [-1, 1]) slab(g, ccw(arch(.358, .268, 2.915, .24)), Math.min(s * .262, s * .310), Math.max(s * .262, s * .310), {L, e: .012});
  if (L) for (const s of [-1, 1]) { g.box([-.30, s * .325, .932], [.30, s > 0 ? .357 : -.43, .975], {bevel: .008}); if (s < 0) { g.mat(MAT.bright); for (const u of [-.21, 0, .21]) g.at(place(u, -.395, .975), () => nut(g, L, .024, .032, {washer: true})); g.mat(MAT.dark); } }
  // Steam cylinder: gland below, sheet over its lagging, cover.
  g.mat(MAT.cast); lathe(g, L, [[.062, 2.715], [.088, 2.715], [.092, 2.725], [.092, 2.755], [.125, 2.760], [.125, 2.785], [.10, 2.79], [.10, 2.90]]);
  lathe(g, L, [[.20, 2.965], [.255, 2.965], [.255, 3.012], [.248, 3.020], [.200, 3.022]]); g.mat(MAT.sheet); lathe(g, L, [[.200, 3.022], [.212, 3.030], [.214, 3.5], [.214, 3.8], [.212, 4.225], [.200, 4.233]]); g.mat(MAT.cast); lathe(g, L, [[.200, 4.230], [.255, 4.232], [.255, 4.280], [.250, 4.2825], [.255, 4.285], [.255, 4.333], [.246, 4.343], [.200, 4.347], [.170, 4.366], [.11, 4.392], [.05, 4.402], [0, 4.404]]);
  if (L) {
    g.mat(MAT.brass); for (const z of [3.10, 3.66, 4.15]) lathe(g, L, [[.213, z - .018], [.2175, z - .017], [.2175, z + .017], [.213, z + .018]]);
    g.mat(MAT.bright); const m = L === 2 ? 14 : 10; for (let i = 0; i < m; i++) { const t = (i + .5) / m * TAU, c = Math.cos(t), s = Math.sin(t); g.at(place(.226 * c, .226 * s, 4.342), () => nut(g, L, .018, .024)); if (Math.abs(s) < .9 || s > 0) g.at(place(.228 * c, .228 * s, 3.014), () => nut(g, L, .018, .022, {stud: false})); }
  }
  // Valve chest on its inboard side, with cover, stuffing box and flanges for steam and exhaust.
  g.mat(MAT.cast); g.box([-.215, -.455, 3.000], [.215, -.10, 3.690], {bevel: L > 1 ?.035 : 0}); g.box([-.235, -.490, 2.985], [.235, -.452, 3.705], {bevel: L > 1 ?.012 : 0});
  if (L) {
    g.box([-.17, -.500, 3.06], [.17, -.488, 3.63], {bevel: .010}); g.mat(MAT.bright); for (const x of [-.205, .205]) for (let i = 0; i < 6; i++) nutAt(g, L, [x, -.490, mix(3.02, 3.67, i / 5)], [0, -1, 0], .016, .020); for (const x of [-.10, 0, .10]) for (const z of [3.02, 3.67]) nutAt(g, L, [x, -.490, z], [0, -1, 0], .016, .020);
    for (const s of [-1, 1]) g.at(aim([s * .213, -.29, 3.36 + s * .13], [s, 0, 0]), () => { g.mat(MAT.cast); lathe(g, L, [[.070, 0], [.062, .02], [.060, .035], [.105, .040], [.105, .062], [.100, .0635], [.105, .065], [.105, .085], [0, .087]]); g.mat(MAT.bright); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; g.at(place(.084 * Math.cos(t), .084 * Math.sin(t), .086), () => nut(g, L, .013, .016)); } });
    // Valve rod, its lever and the bracket of the lever on the frame.
    g.mat(MAT.brass); g.at(place(0, -.405, 0), () => lathe(g, L, [[.016, 2.925], [.034, 2.925], [.034, 2.955], [.026, 2.958], [.026, 3.01]])); g.mat(MAT.bright); g.at(place(0, -.405, 0), () => drum(g, .014, 2.36, 2.93, L === 2 ? 12 : 7));
    g.box([-.030, -.435, 2.30], [.030, -.421, 2.40], {bevel: .004}); g.box([-.030, -.389, 2.30], [.030, -.375, 2.40], {bevel: .004}); g.box([-.030, -.435, 2.385], [.030, -.375, 2.405], {bevel: .004}); g.at(aim([0, -.450, 2.335], [0, 1, 0]), () => drum(g, .013, 0, .090, 10));
    g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, -.405, 2.335], flip: false}, () => slab(g, round([[-.30, -.014], [.23, -.030, .02], [.26, 0, .02], [.23, .030, .02], [-.30, .014]], .005, 2), -.011, .011, {L, e: .003}));
    g.at(aim([.29, -.405, 2.335], [1, 0, 0]), () => { drum(g, .012, 0, .05, 10); g.mat(MAT.brass); g.turn([[.012, .03], [.024, .036], [.027, .07], [.026, .11], [.018, .130], [0, .134]], L === 2 ? 16 : 9); });
    g.mat(MAT.dark); for (const y of [-.447, -.381]) g.box([-.255, y - .008, 2.28], [-.205, y + .008, 2.39], {bevel: .004}); g.box([-.27, -.375, 2.27], [-.19, -.350, 2.40], {bevel: .006}); g.box([-.262, -.455, 2.262], [-.198, -.352, 2.284], {bevel: .004}); g.mat(MAT.bright); g.at(aim([-.23, -.465, 2.335], [0, 1, 0]), () => drum(g, .012, 0, .095, 10));
    // Eye that keeps the bar of the gear upright, on an arm from the frame, z 1.17 as drawn.
    g.mat(MAT.dark); g.box([.306, -.352, 1.115], [.324, -.274, 1.225], {bevel: .005}); g.box([.320, -.340, 1.140], [.460, -.290, 1.200], {bevel: .006}); g.box([.426, -.300, 1.140], [.460, .064, 1.200], {bevel: .006}); for (const s of [-1, 1]) g.box([.456, s * .036, 1.14], [.508, s * .060, 1.20], {bevel: .004}); g.box([.504, -.060, 1.14], [.518, .060, 1.20], {bevel: .004});
    // The two ends of the hydraulic cylinder are joined through the valve that locks it.
    const x = -.4305; g.mat(MAT.pipe); g.tube([[x, .02, .66], [x - .06, .02, .66], [x - .085, .02, .635], [x - .085, .02, .50], [x - .085, .02, .36], [x - .085, .02, .07], [x - .085, .02, -.055], [x - .06, .02, -.08], [x, .02, -.08]], .021, L === 2 ? 14 : 8);
    g.mat(MAT.brass); for (const z of [.66, -.08]) g.at(aim([x + .005, .02, z], [-1, 0, 0]), () => { lathe(g, L, [[.055, 0], [.055, .016], [.030, .020], [.028, .034], [.0215, .036]]); }); g.at(place(x - .085, .02, .33), () => lathe(g, L, [[.0215, -.085], [.038, -.083], [.038, -.066], [.030, -.062], [.044, -.02], [.044, .02], [.030, .062], [.038, .066], [.038, .083], [.0215, .085]])); g.at(aim([x - .085, .02, .33], [-1, 0, 0]), () => { lathe(g, L, [[.030, .02], [.030, .070], [.022, .080], [0, .081]]); g.mat(MAT.bright); drum(g, .009, .07, .135, 8); g.mat('store/red-paint'); g.turn([[.058, .120], [.070, .116], [.074, .124], [.070, .132], [.058, .128], [.058, .120]].slice(0, 5), L === 2 ? 20 : 10); g.box([-.062, -.007, .119], [.062, .007, .129], {}); g.box([-.007, -.062, .119], [.007, .062, .129], {}); });
  }
  // Bracket to the column: Fig. 53 has it .39 deep, from the cylinder to the inboard face.
  bracket(g, L);
}
