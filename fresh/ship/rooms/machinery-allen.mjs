// The main generating sets: W. H. Allen, Son & Co. of Bedford, 400 kilowatts,
// vertical three-crank compound engine, enclosed, with forced lubrication, on
// one bed with a ten-pole dynamo.
//
// Read off The Shipbuilder 1911, Fig. 123 (length, 2.232 mm to a pixel of the
// scan of 3000) and Fig. 124 (cross section, 1.92 mm to a pixel). The scale is
// that of the cylinders the text gives: 17 and 20 in bore, 13 in stroke; the
// length of the bed then comes out at 5.87 m, the plans have 5.72 to 5.98.
// Outside: The Electrician, 28 July 1911, p. 617 (one set) and p. 615 (the
// room), both of Olympic; kept in titanic-references, found/machinery. Those
// copies have been retouched, so small fittings follow them with doubt.
//
// Everything is drawn about one origin: the shaft, x toward the engine, dynamo
// at -x, z up. `front` is the side with doors and drains: +1 or -1 in y.
import {place, mix} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {mains} from '../engine-log.mjs';
import {PI, TAU, aim, alongX, drum, bar, studs, pipe, flange, wheel, limb} from './machinery-kit.mjs';

export const AXLE = .776;               // height of the shaft over the foot of the bed
const THROW = .1651, ROD = .88, UP = 1.45; // crank, 13 in stroke; connecting rod; crosshead to piston
const ECC = .076, EROD = .93, VUP = 1.33;  // eccentric, its rod, and its pin to the middle of the valve
const TOP = 1.331, NECK = 1.917, HEAD = 2.787; // top of crankcase, of the open frames, of the cylinders
// From the free end: high pressure, then two low. Phase of each crank from its
// top, in the way it turns, as Fig. 123 draws them; the eccentric stands 47
// degrees behind its crank (three valves of Fig. 123, throw .076).
export const CRANKS = [
  {n: 'hp', x: 2.185, v: 2.639, bore: .2159, at: 0, box: [1.914, 2.84]},
  {n: 'lp1', x: 1.189, v: 1.696, bore: .254, at: 120, box: [.879, 1.900]},
  {n: 'lp2', x: .156, v: .664, bore: .254, at: 240, box: [-.167, .865]},
];
const LAG = 47, RAD = PI / 180;
const pin = (x, r, deg) => [x, -r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)];
const rides = (p, l) => p[2] + Math.sqrt(l * l - p[1] * p[1]);
export const PINS = Object.fromEntries(CRANKS.map(c => { const a = pin(c.x, THROW, c.at), e = pin(c.v, ECC, c.at - LAG); return [c.n, {crank: a, cross: [c.x, 0, rides(a, ROD)], ecc: e, valve: [c.v, 0, rides(e, EROD)]}]; }));

// For works() of works.mjs: one turn, which the engine repeats without end.
// The object stands on the foot of its bed, so its shaft lies at AXLE.
export const DIALS = [[2.80, .345, 1.50, {of: 'oil', R: .06, says: 'OIL', lo: 0, hi: 30, by: 5, value: 15}], [2.437, .345, 1.50, {of: 'dynamo', R: .06, says: 'STEAM', lo: 0, hi: 200, by: 50, value: 100}]]; // y on the side of the front
export const RPM = 325; // The Shipbuilder 1911, p. 302
const P = Object.fromEntries(Object.entries(PINS).map(([n, o]) => [n, Object.fromEntries(Object.entries(o).map(([k, [x, y, z]]) => [k, [x, y, z + AXLE]]))]));
export const MOTION = {
  driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, rest: 0, runs: RPM, log: mains(RPM), secs: 60 / RPM, by: 'steam: 325 turns a minute at full load'},
  parts: {
    shaft: {turn: [1, 0, 0], at: [0, 0, AXLE]}, flywheel: {turn: [1, 0, 0], at: [-.9, 0, AXLE]}, armature: {turn: [1, 0, 0], at: [-1.47, 0, AXLE]},
    ...Object.fromEntries(CRANKS.flatMap(({n}) => [
      [`cross-${n}`, {slide: [0, 0, 1], at: P[n].cross}], [`rod-${n}`, {rod: [['shaft', P[n].crank], [`cross-${n}`, P[n].cross]]}],
      [`valve-${n}`, {slide: [0, 0, 1], at: P[n].valve}], [`erod-${n}`, {rod: [['shaft', P[n].ecc], [`valve-${n}`, P[n].valve]]}],
    ])),
  },
  links: [{clutch: ['shaft', 'flywheel'], name: 'flywheel, bolted'}, {clutch: ['shaft', 'armature'], name: 'armature, bolted to the flywheel'},
    ...CRANKS.flatMap(({n}) => [{rod: ['shaft', `cross-${n}`], pins: [P[n].crank, P[n].cross]}, {rod: ['shaft', `valve-${n}`], pins: [P[n].ecc, P[n].valve]}])],
  // Where one runs in the other. The holes of walls and bearings are filled by
  // the shaft and are not cut in the drawing.
  touch: [
    ...[[-.605, 'end of the bed'], [-.173, 'end of the crankcase'], [2.92, 'governor box'], [3.32, 'end of the governor box']].map(([x, t]) => ['shaft', 'frame', `goes out through the ${t}`, {at: [x, 0, AXLE], r: .15}]),
    ...CRANKS.flatMap(({n}) => [['shaft', `rod-${n}`, 'crank pin in its bearing', {at: P[n].crank, on: 'shaft', r: .13}], [`cross-${n}`, `rod-${n}`, 'pin of the crosshead in the fork', {at: P[n].cross, on: `cross-${n}`, r: .13}], [`valve-${n}`, `erod-${n}`, 'pin of the valve spindle in the fork', {at: P[n].valve, on: `valve-${n}`, r: .09}]]),
  ],
};
// Where others fasten, from the middle of the shaft: cables, steam and exhaust. `out` is the side away from the doors.
export const CABLES = [-1.87, 0, 1.75], STEAM = [3.03, 0, 2.55], EXHAUST = [1.55, .72, 2.35];

const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / Math.hypot(...a));
// Flat plate in the plane of U and V, seen from the side U x V, or from both.
function plate(g, O, U, V, ring, holes = [], {both = false, step = .5} = {}) {
  U = unit(U); V = unit(V); const n = cross(U, V), lift = ([a, b]) => add(O, add(mul(U, a), mul(V, b)));
  sheet(g, ring, {holes, lift, normal: () => n, step, uv: p => p}); if (both) sheet(g, ring, {holes, lift: p => sub(lift(p), mul(n, .002)), normal: () => mul(n, -1), step, uv: p => p, flip: true});
}
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const oval = (x, y, a, b, n = 20, p = 2.6) => Array.from({length: n}, (_, i) => { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); return [x + a * Math.sign(c) * Math.abs(c) ** (2 / p), y + b * Math.sign(s) * Math.abs(s) ** (2 / p)]; });
const rounded = (x0, y0, x1, y1, r, n = 4) => [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]].flatMap(([x, y, q]) => Array.from({length: n + 1}, (_, i) => { const t = (q + i / n) * PI / 2; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }));
// Walls straight up or sloping between outlines at given heights, all of as many points.
const walls = (g, rows, crease = false) => g.loft(rows.map(([ring, z]) => ring.map(([x, y]) => [x, y, z])), {closeU: true, creaseCol: crease ? rows[0][0].map((_, i) => i) : [], creaseRow: rows.map((_, i) => i).slice(1, -1)});
const lid = (g, ring, z, holes = []) => sheet(g, ring, {holes, lift: ([x, y]) => [x, y, z], step: .5});
const shrink = (ring, d, cx) => { const m = [cx ?? ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]; return ring.map(([x, y]) => [x - Math.sign(x - m[0]) * Math.min(d, Math.abs(x - m[0])), y - Math.sign(y - m[1]) * Math.min(d, Math.abs(y - m[1]))]); };
const bolt = (g, p, dir, r = .014, h = .016) => g.at(aim(p, dir), () => g.turn([[r, 0], [r, h], [0, h]], 6, {crease: 20}));

// --- the bed ------------------------------------------------------------------
// The dynamo's end is low and wide, open in the middle: ring and flywheel hang
// through it. The engine's end is a closed box as high as the shaft.
const LOW = -.357, FOOT = -AXLE, SPLIT = -.605, END = 2.9;
const tail = d => [[SPLIT, .90 + d], [-1.02, 1.36 + d], ...Array.from({length: 7}, (_, i) => { const t = i / 6 * PI / 2; return [-2.40 - (.50 + d) * Math.sin(t), .86 + (.50 + d) * Math.cos(t)]; })];
const lowBed = d => { const q = tail(d); return [...q, ...q.map(([x, y]) => [x, -y]).reverse()]; };
const SUMP = -.52, WELL = [[-.598, -.12], [-.13, -.12], [-.13, -.40], [2.84, -.40], [2.84, -.12], [2.90, -.12], [2.90, .12], [2.84, .12], [2.84, .40], [-.13, .40], [-.13, .12], [-.598, .12]]; // room for shaft and cranks inside the bed
function bed(g) {
  g.step = .5; g.mat('machCast');
  const PITS = [[-2.375, -.90], [-1.72, -1.10], [-1.22, -1.10], [-.68, -.76], [-.68, .76], [-1.22, 1.10], [-1.72, 1.10], [-2.375, .90]]; // widest where the ring is
  walls(g, [[lowBed(.10), FOOT], [lowBed(.10), FOOT + .045], [lowBed(.03), FOOT + .055], [lowBed(0), LOW]], false); lid(g, lowBed(0), LOW, [PITS]);
  g.loft([LOW, FOOT, FOOT - .30].map(z => PITS.map(([x, y]) => [x, y, z])), {closeU: true, creaseCol: PITS.map((_, i) => i)});
  // Triangular ribs on the foot, and the bolted joint of the two halves.
  const rib = (x, y, dx, dy, h, w) => { const s = [-dy * .007, dx * .007], P = [[x, y, FOOT + .045], [x + dx * w, y + dy * w, FOOT + .045], [x, y, FOOT + h]]; for (const k of [-1, 1]) { const q = P.map(p => [p[0] + k * s[0], p[1] + k * s[1], p[2]]), n = mul([-dy, dx, 0], k), v = q.map(p => g.vertex(p, n, [p[0], p[2]])); if (k < 0) g.tri(...v); else g.tri(v[0], v[2], v[1]); } g.quad([P[1][0] - s[0], P[1][1] - s[1], P[1][2]], [2 * s[0], 2 * s[1], 0], sub(P[2], P[1])); };
  for (const q of [-1, 1]) { for (const x of [-2.30, -1.95, -1.6, -1.25]) rib(x, q * 1.36, 0, q, .30, .085); for (let i = 0; i < 6; i++) rib(-.35 + i * .56, q * .815, 0, q, .24, .085); for (const y of [.25, .72]) rib(-2.90, q * y, -1, 0, .30, .085); }
  const hi = .815, box = d => rect(SPLIT - .002, -hi - d, END + d * .4, hi + d);
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => { walls(g, [[box(.115), FOOT], [box(.115), FOOT + .045], [box(.012), FOOT + .05], [box(0), -.045], [box(.022), -.04], [box(.022), 0]], true); lid(g, box(.022), 0, [WELL]); });
  // The crank pit, with an oiled floor, and a bearing on each side of the cranks.
  g.loft([0, SUMP].map(z => WELL.map(([x, y]) => [x, y, z])), {closeU: true, creaseCol: WELL.map((_, i) => i)}); g.mat('machGloss'); lid(g, WELL, SUMP); g.mat('machCast');
  for (const x of [-.09, .885, 1.905, 2.795]) { g.box([x - .035, -.40, SUMP], [x + .035, .40, -.145], {}); g.at(alongX(x, 0, 0), () => g.turn([[.101, -.05], [.165, -.05], [.165, .05], [.101, .05], [.101, -.05]], 24)); g.mat('machSteel'); for (const y of [-.13, .13]) bar(g, [x, y, .06], [x, y, .19], .018, 6); g.mat('machCast'); }
  for (const q of [-1, 1]) { g.box([SPLIT - .05, q * .80, FOOT + .05], [SPLIT + .05, q * .93, -.30], {bevel: .008}); for (const z of [-.68, -.52, -.36]) bolt(g, [SPLIT - .05, q * .885, z], [-1, 0, 0], .020, .03); }
  // Sump door in each long side.
  for (const q of [-1, 1]) { g.box([.93, q * .815, -.62], [1.27, q * .845, -.24], {bevel: .008}); for (let i = 0; i < 3; i++) for (const z of [-.59, -.27]) bolt(g, [.965 + i * .135, q * .845, z], [0, q, 0], .011, .012); for (const x of [.96, 1.24]) for (const z of [-.43]) bolt(g, [x, q * .845, z], [0, q, 0], .011, .012); }
  // Bearing at the outer end: a pedestal and a barrel with a cap and two eyes.
  limb(g, [[LOW, .225, .30], [LOW + .05, .225, .30], [LOW + .055, .21, .23], [-.13, .19, .20]].map(([z, a, b]) => ({c: [-2.615, 0, z], a, b, e: .02})));
  g.at(alongX(-2.628, 0, 0), () => { g.turn([[0, -.29], [.155, -.288], [.175, -.27], [.175, -.235], [.205, -.23], [.205, .25], [.19, .285], [.100, .29]], 32); g.at(place(0, 0, -.288, 0, {tilt: PI}), () => { g.turn([[.13, 0], [.13, .012], [0, .014]], 24); studs(g, .112, 8, .009, .012, .012); }); });
  g.box([-2.75, -.085, .17], [-2.51, .085, .235], {bevel: .012}); for (const q of [-1, 1]) for (const x of [-2.78, -2.47]) { bar(g, [x, q * .20, LOW + .05], [x, q * .20, .06], .020, 8); bolt(g, [x, q * .20, .06], [0, 0, 1], .030, .03); }
  g.mat('machSteel'); for (const x of [-2.83, -2.43]) { bar(g, [x, 0, .19], [x, 0, .235], .012, 6); g.tube(Array.from({length: 13}, (_, i) => [x + .026 * Math.sin(i / 12 * TAU), 0, .262 - .026 * Math.cos(i / 12 * TAU)]), .009, 6); }
}

// --- what stands still of the dynamo ----------------------------------------
function magnet(g) {
  g.step = .5; g.mat('machCast'); const X = -1.478;
  g.at(alongX(X, 0, 0), () => g.turn([[.92, -.20], [.985, -.20], [.99, -.17], [1.035, -.085], [1.094, -.028], [1.096, 0], [1.094, .028], [1.035, .085], [.99, .17], [.985, .20], [.92, .20], [.92, 0], [.92, -.20]], 72, {crease: 42}));
  for (const q of [-1, 1]) {
    // Feet, spreading from the joint of the ring down to the bed.
    const rows = [[.17, .215, .955, 1.095], [.12, .215, .955, 1.10], [0, .225, .965, 1.125], [-.12, .25, .985, 1.17], [-.24, .30, 1.01, 1.25], [LOW + .045, .345, 1.01, 1.31]].reverse();
    limb(g, rows.map(([z, a, y0, y1]) => ({c: [X, q * (y0 + y1) / 2, z], a, b: (y1 - y0) / 2, e: .025}))); g.box([X - .37, q * 1.0, LOW], [X + .37, q * 1.345, LOW + .05], {bevel: .008}); g.box([X - .235, q * .93, .155], [X + .235, q * 1.125, .215], {bevel: .01});
    for (const x of [-.31, .31]) bolt(g, [X + x, q * 1.28, LOW + .05], [0, 0, 1], .026, .035); for (const x of [-.15, .15]) bolt(g, [X + x, q * 1.095, .215], [0, 0, 1], .02, .03);
    for (const x of [-.21, .21]) bolt(g, [X + x, 0, 0], [q, 0, 0], .001, .001);
  }
  // Ten main poles with their coils, ten narrow ones between.
  for (let i = 0; i < 10; i++) {
    g.at({X: [1, 0, 0], Y: [0, Math.cos(i / 10 * TAU), Math.sin(i / 10 * TAU)], Z: [0, -Math.sin(i / 10 * TAU), Math.cos(i / 10 * TAU)], o: [X, 0, 0], flip: false}, () => { g.mat('machCast'); g.box([-.13, -.135, .672], [.13, .135, .700], {bevel: .006}); g.box([-.115, -.075, .70], [.115, .075, .925], {}); g.mat('machWinding'); g.box([-.175, -.125, .706], [.175, .125, .80], {bevel: .025}); g.box([-.175, -.135, .806], [.175, .135, .905], {bevel: .025}); });
    const a = (i + .5) / 10 * TAU; g.at({X: [1, 0, 0], Y: [0, Math.cos(a), Math.sin(a)], Z: [0, -Math.sin(a), Math.cos(a)], o: [X, 0, 0], flip: false}, () => { g.mat('machCast'); g.box([-.115, -.024, .676], [.115, .024, .925], {}); g.mat('machCopper'); g.box([-.15, -.046, .71], [.15, .046, .89], {bevel: .014}); });
  }
  // Rocker: a ring carried by ten arms from the magnet, and ten brush arms.
  g.mat('machCast'); g.at(alongX(0, 0, 0), () => g.turn([[.655, -1.914], [.80, -1.914], [.81, -1.905], [.81, -1.825], [.775, -1.825], [.775, -1.885], [.655, -1.885], [.655, -1.914]], 60));
  for (let i = 0; i < 10; i++) {
    const a = (i + .5) / 10 * TAU, f = {X: [1, 0, 0], Y: [0, Math.cos(a), Math.sin(a)], Z: [0, -Math.sin(a), Math.cos(a)], o: [0, 0, 0], flip: false};
    g.at(f, () => {
      g.mat('machCast'); g.loft([[-1.86, .745, .035], [-1.77, .80, .032], [-1.72, .90, .04], [-1.66, .94, .05]].map(([x, z, w]) => [[x, -w, z - .022], [x, w, z - .022], [x, w, z + .022], [x, -w, z + .022]]), {closeU: true, creaseCol: [0, 1, 2, 3]});
      bolt(g, [-1.70, .0, .955], [0, 0, 1], .014, .016);
      // Brush arm: a bridge over the commutator with its nine brushes.
      g.mat('brass'); g.box([-1.94, -.045, .665], [-1.912, .045, .755], {bevel: .004}); g.loft([[-1.93, .70], [-2.03, .64], [-2.20, .52], [-2.27, .475]].map(([x, z]) => [[x, -.012, z - .022], [x, .012, z - .022], [x, .012, z + .022], [x, -.012, z + .022]]), {closeU: true, creaseCol: [0, 1, 2, 3]});
      g.box([-2.285, -.018, .462], [-1.80, .018, .487], {bevel: .004}); g.loft([[-1.92, .69], [-1.84, .52], [-1.81, .475]].map(([x, z]) => [[x, -.012, z - .02], [x, .012, z - .02], [x, .012, z + .02], [x, -.012, z + .02]]), {closeU: true, creaseCol: [0, 1, 2, 3]});
      for (let k = 0; k < 9; k++) { const x = -2.262 + k * .054; g.mat('brass'); g.box([x - .020, -.034, .432], [x + .020, .030, .470], {}); g.mat('machGloss'); g.box([x - .017, -.022, .408], [x + .017, .018, .434], {}); g.mat('machSteel'); bar(g, [x, .008, .47], [x, .008, .512], .007, 5); }
    });
  }
  // Two collecting rings behind the rocker, on their insulators.
  g.mat('machCopper'); for (const [r, x] of [[.70, -1.80], [.68, -1.755]]) g.at(alongX(x, 0, 0), () => g.turn([[r, -.012], [r + .05, -.012], [r + .05, .012], [r, .012], [r, -.012]], 60));
}
// Sockets, lugs and cables, all from one bundle over the crown (p. 615).
function leads(g, front) {
  const X = -1.87;
  g.mat('machGloss'); for (const y of [-.15, .15]) { g.at(place(X, y, 0), () => g.turn([[.052, 1.00], [.06, 1.02], [.105, 1.05], [.105, 1.30], [.095, 1.315], [.05, 1.32]], 20)); g.mat('brass'); g.box([X - .035, y - .06, .86], [X + .035, y + .06, 1.03], {bevel: .008}); g.mat('machGloss'); }
  const cable = pts => { const n = 26, q = []; for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), u = t - k, p = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]]; q.push([0, 1, 2].map(a => .5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * u + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * u * u + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * u * u * u))); } g.tube(q, .0285, 8, {caps: true}); };
  // Three cables to each side and three into each socket pair, 2 1/4 in thick.
  for (const q of [-1, 1]) {
    g.mat('store/rubber-black'); const R = 1.075;
    for (let k = 0; k < 3; k++) { const x = X - .075 + k * .066, r = R + .012 * k; cable([[x, q * (.035 + k * .062), 1.78], [x, q * (.05 + k * .066), 1.58], [x, q * (.24 + k * .05), 1.28 + k * .02], ...[42, 26, 10].map(d => [x, q * r * Math.cos(d * RAD), r * Math.sin(d * RAD)]), [x, q * R, -.02]]); }
    cable([[X + .13, q * .05, 1.78], [X + .10, q * .07, 1.62], [X + .02, q * .15, 1.46], [X, q * .15, 1.30]]); cable([[X - .14, q * .05, 1.78], [X - .12, q * .08, 1.62], [X - .05, q * .14, 1.46], [X - .045, q * .13, 1.30]]);
    g.mat('brass'); for (let k = 0; k < 3; k++) { const x = X - .075 + k * .066; drumZ(g, x, q * R, -.09, .034, .08); g.box([x - .022, q * (R - .015), -.17], [x + .022, q * (R + .015), -.08], {}); }
    g.mat('machCopper'); g.box([X - .12, q * (R - .05), -.19], [X + .30, q * (R - .018), -.10], {bevel: .004}); g.mat('machPlate'); for (const d of [30, 12]) { const c = [X - .01, q * (R + .012) * Math.cos(d * RAD), (R + .012) * Math.sin(d * RAD)]; g.at({X: [1, 0, 0], Y: [0, q * Math.cos(d * RAD), Math.sin(d * RAD)], Z: [0, -Math.sin(d * RAD) * q, Math.cos(d * RAD)], o: c, flip: q < 0}, () => { for (const y of [-.042, .042]) g.box([-.115, y - .004, -.02], [.115, y + .004, .02], {}); g.box([.095, -.042, -.02], [.115, .042, .02], {}); g.box([-.115, -.042, -.02], [-.095, .042, .02], {}); }); }
  }
  // The cleat where the cables of the ship begin.
  g.mat('machWood'); g.box([X - .20, -.21, 1.715], [X + .20, .21, 1.745], {bevel: .006}); g.box([X - .20, -.21, 1.79], [X + .20, .21, 1.82], {bevel: .006}); g.mat('machSteel'); for (const x of [-.17, .17]) for (const y of [-.18, .18]) { bar(g, [X + x, y, 1.70], [X + x, y, 1.835], .009, 6); }
  // Handwheel that shifts the rocker, on the foot at the front.
  const f = front; g.mat('machCast'); g.box([-1.98, f * 1.06, LOW + .02], [-1.82, f * 1.24, LOW + .10], {bevel: .01}); g.mat('machSteel'); bar(g, [-1.93, f * 1.15, LOW + .09], [-2.03, f * 1.22, .15], .014, 8); g.mat('machCast'); g.at(aim([-2.03, f * 1.22, .15], [-.23, f * .16, .96]), () => wheel(g, .10, .011, {spokes: 4, seg: 20}));
}
const drumZ = (g, x, y, z, r, h) => g.at(place(x, y, z), () => drum(g, r, 0, h, 12));

// --- what turns -----------------------------------------------------------------
function shaft(g) {
  g.step = .5; g.mat('machSteel'); const along = (a, b, r, n = 24) => g.at(alongX(0, 0, 0), () => drum(g, r, a, b, n));
  along(-2.86, -.62, .0905); let at = -.62;
  const cranks = [...CRANKS].sort((a, b) => a.x - b.x);
  for (const c of cranks) {
    const [, y, z] = pin(0, THROW, c.at), dir = [0, y / THROW, z / THROW];
    along(at, c.x - .17, .098); at = c.x + .17;
    // Webs with balance to the other side, and the pin.
    g.mat('machForged'); for (const u of [-1, 1]) g.at({X: [1, 0, 0], Y: cross(dir, [1, 0, 0]), Z: dir, o: [c.x + u * .135, 0, 0], flip: false}, () => { const ring = [...Array.from({length: 9}, (_, i) => { const t = i / 8 * PI; return [.12 * Math.cos(t), THROW + .115 * Math.sin(t)]; }), ...Array.from({length: 9}, (_, i) => { const t = PI + i / 8 * PI; return [.155 * Math.cos(t), .165 * Math.sin(t)]; })]; for (const x of [-.047, .047]) g.fill(ring, ([a, b]) => [x, a, b], {flip: x < 0, step: .3}); g.loft([ring.map(([a, b]) => [-.047, a, b]), ring.map(([a, b]) => [.047, a, b])], {closeU: true}); });
    g.mat('machSteel'); g.at(alongX(0, y, z), () => drum(g, .088, c.x - .10, c.x + .10, 20));
    const e = PINS[c.n].ecc; g.mat('machForged'); g.at(alongX(0, e[1], e[2]), () => drum(g, .185, c.v - .045, c.v + .045, 32)); g.mat('machSteel');
  }
  along(at, 2.99, .098); along(2.99, 3.30, .045, 16);
}
function flywheel(g) {
  g.step = .5; g.mat('machBed');
  g.at(alongX(0, 0, 0), () => {
    g.turn([[.092, -1.165], [.20, -1.165], [.20, -1.10], [.34, -1.095], [.34, -1.037], [.682, -1.037], [.69, -1.03], [.69, -.965], [.650, -.965], [.650, -.875], [.69, -.875], [.69, -.794], [.682, -.787], [.48, -.787], [.47, -.80], [.47, -.93], [.43, -.955], [.20, -.955], [.20, -.72], [.092, -.72]], 60);
    // Bars across the groove, where a lever is put in to turn the engine by hand.
    for (let i = 0; i < 40; i++) g.at(place(0, 0, 0, i / 40 * TAU), () => g.box([.645, -.022, -.967], [.6885, .022, -.873], {}));
    g.mat('machSteel'); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, c = [.283 * Math.cos(t), .283 * Math.sin(t)]; g.at(place(...c, 0), () => { drum(g, .030, -.955, -.925, 6); drum(g, .018, -.93, -.905, 8); drum(g, .030, -1.165, -1.095, 6); }); }
  });
}
function armature(g) {
  g.step = .5; const Q = alongX(0, 0, 0);
  g.mat('machBed'); g.at(Q, () => { g.turn([[.092, -2.0], [.17, -2.0], [.17, -1.70], [.22, -1.62], [.21, -1.54], [.23, -1.46], [.21, -1.38], [.20, -1.17], [.092, -1.166]], 32); for (let i = 0; i < 8; i++) g.at(place(0, 0, 0, i / 8 * TAU), () => g.box([.19, -.018, -1.60], [.53, .018, -1.345], {})); });
  g.at(Q, () => {
    g.mat('machPlate'); g.turn([[.50, -1.604], [.655, -1.604], [.658, -1.60], [.658, -1.34], [.655, -1.336], [.50, -1.336], [.50, -1.604]], 72);
    // End windings: bars that lean one way out and the other way back.
    g.mat('machWinding'); g.turn([[.565, -1.79], [.606, -1.79], [.606, -1.604]], 72); g.turn([[.606, -1.336], [.606, -1.225], [.59, -1.20], [.57, -1.215], [.57, -1.336]], 72);
    g.mat('machCopper'); for (const [x0, x1, s] of [[-1.785, -1.606, 1], [-1.334, -1.228, -1]]) for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, b = a + s * .16, w = .010, P = (t, x, o) => [.6095 * Math.cos(t + o), .6095 * Math.sin(t + o), x], v = [P(a, x0, -w), P(a, x0, w), P(b, x1, w), P(b, x1, -w)].map((p, k) => g.vertex(p, [p[0] / .6095, p[1] / .6095, 0], [k & 1, k >> 1])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
    // Slots in the core.
    g.mat('machGloss'); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + .16, w = .0065, P = (o, x) => [.6590 * Math.cos(a + o), .6590 * Math.sin(a + o), x], v = [P(-w, -1.60), P(w, -1.60), P(w, -1.34), P(-w, -1.34)].map((p, k) => g.vertex(p, [p[0] / .659, p[1] / .659, 0], [k & 1, k >> 1])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
    g.mat('machSteel'); for (const x of [-1.72, -1.27]) g.turn([[.609, x - .018], [.6135, x - .018], [.6135, x + .018], [.609, x + .018]], 60);
    // Commutator, its clamping rings and the lugs behind it.
    g.mat('machCopper'); g.turn([[.355, -2.312], [.40, -2.312], [.4065, -2.305], [.4065, -1.80], [.42, -1.795], [.42, -1.762], [.33, -1.758]], 90); g.mat('machGloss'); g.turn([[.345, -2.345], [.392, -2.34], [.392, -2.312], [.36, -2.311]], 60); g.mat('machBed'); g.turn([[.13, -2.20], [.30, -2.23], [.30, -2.352], [.375, -2.352], [.375, -2.335], [.33, -2.33]], 48); g.turn([[.17, -1.98], [.33, -1.98], [.33, -1.76], [.17, -1.76]], 32);
    g.mat('machCopper'); for (let i = 0; i < 90; i++) g.at(place(0, 0, 0, i / 90 * TAU), () => g.quad([.415, 0, -1.790], [.16, 0, 0], [0, 0, .028], {step: 1})); for (let i = 0; i < 90; i++) g.at(place(0, 0, 0, i / 90 * TAU), () => g.quad([.415, .003, -1.790], [.16, 0, 0], [0, 0, .028], {step: 1, back: true}));
    g.mat('machGloss'); for (let i = 0; i < 90; i++) { const a = (i + .5) / 90 * TAU, w = .0022, P = (o, x) => [.4069 * Math.cos(a + o), .4069 * Math.sin(a + o), x], v = [P(-w, -2.305), P(w, -2.305), P(w, -1.80), P(-w, -1.80)].map((p, k) => g.vertex(p, [p[0] / .4069, p[1] / .4069, 0], [k & 1, k >> 1])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
  });
}

// --- crosshead with rods and piston; connecting rod; valve; its rod ---------------
function crosshead(g, c) {
  const [x, , z] = PINS[c.n].cross; g.step = .4; g.mat('machForged');
  g.box([x - .062, -.085, z - .085], [x + .062, .085, z + .085], {bevel: .012}); g.at(alongX(0, 0, z), () => { g.mat('machSteel'); drum(g, .045, x - .118, x + .118, 16); });
  g.mat('machCast'); g.box([x - .115, .085, z - .15], [x + .115, .135, z + .15], {bevel: .01}); // slipper; its guide is on the wall to +y in both hands of the engine
  g.mat('machSteel'); bar(g, [x, 0, z + .08], [x, 0, z + UP + .07], .042, 16, {step: .4}); g.at(place(x, 0, z + UP), () => { g.mat('machCast'); g.turn([[.045, -.05], [c.bore - .004, -.045], [c.bore - .001, -.04], [c.bore - .001, .055], [c.bore - .03, .06], [.06, .095], [.045, .10]], 36); g.mat('machForged'); drum(g, .05, .09, .15, 6); });
}
function connecting(g, c) {
  const {crank: a, cross: b} = PINS[c.n], Z = unit(sub(b, a)), X = [1, 0, 0], l = Math.hypot(...sub(b, a)); g.step = .4;
  g.at({X, Y: cross(Z, X), Z, o: a, flip: false}, () => {
    g.mat('machForged'); g.box([-.082, -.155, .002], [.082, .155, .13], {bevel: .015}); g.box([-.082, -.155, -.13], [.082, .155, -.002], {bevel: .015}); g.mat('machSteel'); for (const y of [-.123, .123]) { bar(g, [0, y, -.165], [0, y, .175], .022, 10); for (const z of [-.17, .13]) g.at(place(0, y, z), () => drum(g, .034, 0, .04, 6)); }
    limb(g, [[.13, .055, .075], [.24, .048, .052], [l - .32, .040, .042], [l - .24, .050, .045]].map(([z, p, q]) => ({c: [0, 0, z], a: p, b: q, e: .012})));
    // Fork to both ends of the crosshead pin.
    g.mat('machForged'); for (const s of [-1, 1]) { g.loft([[l - .25, .005, .055], [l - .14, .070, .115], [l - .04, .072, .115], [l + .055, .072, .115]].map(([z, p, q]) => [[s * p, -.045, z], [s * q, -.045, z], [s * q, .045, z], [s * p, .045, z]]), {closeU: true, flip: s < 0, creaseCol: [0, 1, 2, 3]}); g.box([s * .072, -.044, l + .050], [s * .115, .044, l + .060], {}); }
  });
}
function slide(g, c) {
  const [x, , z] = PINS[c.n].valve; g.step = .4; g.mat('machForged'); g.box([x - .045, -.045, z - .05], [x + .045, .045, z + .07], {bevel: .01}); g.mat('machSteel'); g.at(alongX(0, 0, z), () => drum(g, .024, x - .072, x + .072, 12));
  g.at(place(x, 0, 0), () => { drum(g, .040, z + .07, z + .36, 14); drum(g, .025, z + .36, z + VUP + .24, 14); g.mat('machCast'); g.turn([[.03, z + VUP - .20], [.10, z + VUP - .20], [.10, z + VUP - .10], [.075, z + VUP - .09], [.075, z + VUP + .09], [.10, z + VUP + .10], [.10, z + VUP + .20], [.03, z + VUP + .20]], 24); });
}
function eccentricRod(g, c) {
  const {ecc: a, valve: b} = PINS[c.n], Z = unit(sub(b, a)), X = [1, 0, 0], l = Math.hypot(...sub(b, a)); g.step = .4;
  g.at({X, Y: cross(Z, X), Z, o: a, flip: false}, () => {
    g.mat('machCast'); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => g.turn([[.187, -.034], [.222, -.034], [.222, .034], [.187, .034], [.187, -.034]], 32)); g.mat('machSteel'); for (const y of [-.24, .24]) bar(g, [0, y, -.05], [0, y, .05], .015, 8); g.mat('machForged'); for (const y of [-1, 1]) g.box([-.03, y * .215, -.032], [.03, y * .262, .032], {bevel: .005});
    limb(g, [[.215, .032, .06], [.30, .026, .032], [l - .22, .022, .024], [l - .17, .028, .028]].map(([z, p, q]) => ({c: [0, 0, z], a: p, b: q, e: .008})));
    for (const s of [-1, 1]) g.loft([[l - .18, .004, .03], [l - .09, .048, .068], [l + .035, .048, .068]].map(([z, p, q]) => [[s * p, -.028, z], [s * q, -.028, z], [s * q, .028, z], [s * p, .028, z]]), {closeU: true, flip: s < 0, creaseCol: [0, 1, 2, 3]});
  });
}

// --- the engine as it stands --------------------------------------------------------
const CASE = [-.173, 2.868], LEAN = z => mix(.462, .328, z / TOP);
function crankcase(g, front) {
  g.step = .5; g.mat('machCast');
  const ring = (z, d = 0) => rounded(CASE[0] - d + .02 * z, -LEAN(z) - d, CASE[1] + d - .02 * z, LEAN(z) + d, .06 + d, 5);
  walls(g, [[ring(0, .085), .002], [ring(0, .085), .030], [ring(.03, .006), .036], [ring(.6), .6], [ring(TOP - .055), TOP - .055], [ring(TOP - .055, .022), TOP - .05], [ring(TOP - .055, .022), TOP]]);
  lid(g, ring(TOP - .055, .022), TOP, CRANKS.flatMap(c => [oval(c.x, 0, .046, .046, 12, 2), oval(c.v, 0, .042, .042, 12, 2)]));
  const lean = Math.atan2(.462 - .328, TOP), up = [0, 0, 1];
  for (const q of [-1, 1]) {
    const V = unit([0, -q * Math.sin(lean), Math.cos(lean)]), n = [0, q * Math.cos(lean), Math.sin(lean)], f = {X: [q, 0, 0], Y: V, Z: n, o: [0, q * (LEAN(0) - .003), 0], flip: false}; f.X = cross(V, n);
    const s = f.X[0]; // along the engine, or against it
    g.at(f, () => CRANKS.forEach((c, i) => {
      // The great door of each crank, 13 bolts, and in its middle a small one on hinges.
      const x = s * (c.x + .055), rim = rounded(x - .31, .27, x + .31, 1.22, .06), mid = [x, .74];
      g.mat('machCast'); walls(g, [[rim, 0], [rim, .020], [shrink(rim, .006), .026]]); lid(g, shrink(rim, .006), .026); const inn = rounded(x - .245, .335, x + .245, 1.155, .05); walls(g, [[inn, .02], [inn, .036], [shrink(inn, .012), .042]]); lid(g, shrink(inn, .012), .042);
      for (const u of [-1, 1]) for (let k = 0; k < 5; k++) bolt(g, [x + u * .278, .33 + k * .207, .024], [0, 0, 1], .013, .015); for (const v of [.302, 1.188]) for (const u of [-.14, 0, .14]) bolt(g, [x + u, v, .024], [0, 0, 1], .013, .015);
      if (q !== front) return;
      const small = rounded(mid[0] - .125, mid[1] - .165, mid[0] + .125, mid[1] + .165, .03); walls(g, [[small, .04], [small, .058], [shrink(small, .008), .064]]); lid(g, shrink(small, .008), .064); const pan = rounded(mid[0] - .078, mid[1] - .118, mid[0] + .078, mid[1] + .118, .02); walls(g, [[pan, .06], [pan, .070], [shrink(pan, .006), .074]]); lid(g, shrink(pan, .006), .074);
      g.mat('machSteel'); for (const v of [-.105, .105]) { g.box([mid[0] + .07, mid[1] + v - .016, .064], [mid[0] + .165, mid[1] + v + .016, .078], {bevel: .004}); bar(g, [mid[0] + .145, mid[1] + v - .03, .066], [mid[0] + .145, mid[1] + v + .03, .066], .013, 8); }
      g.at(place(mid[0] - .10, mid[1], .064), () => { drum(g, .016, 0, .03, 10); bar(g, [0, 0, .025], [-.012, -.075, .03], .009, 7); });
      if (i === 1) { g.mat('machGloss'); g.box([x - .115, .395, .042], [x + .115, .505, .048], {bevel: .002}); g.mat('brass'); g.box([x - .105, .478, .048], [x + .105, .488, .0492], {}); for (const [v, w] of [[.462, .085], [.444, .095], [.426, .06]]) g.box([x - w, v - .003, .048], [x + w, v + .003, .0490], {}); }
    }));
    // Round plugs between the doors, and ribs on the foot.
    if (q === front) { g.mat('machBed'); for (const x of [.735, 1.735]) g.at(aim([x, q * (LEAN(1.10) - .003), 1.10], [0, q, .1]), () => g.turn([[.045, 0], [.045, .014], [.032, .02], [.030, .036], [0, .038]], 16)); }
    g.mat('machCast'); for (let i = 0; i < 7; i++) { const x = CASE[0] + .14 + i * .46; g.loft([[.028, .55], [.13, LEAN(.13) + .004]].map(([z, y]) => [[x - .008, q * (LEAN(z) - .02), z], [x + .008, q * (LEAN(z) - .02), z], [x + .008, q * y, z], [x - .008, q * y, z]]), {closeU: true, flip: q < 0, creaseCol: [0, 1, 2, 3]}); bolt(g, [x + .2, q * .522, .030], up, .015, .02); }
  }
  // Glands of piston and valve rods on the top plate.
  for (const c of CRANKS) for (const [x, r] of [[c.x, .044], [c.v, .041]]) g.at(place(x, 0, TOP), () => { g.mat('machBed'); g.turn([[r + .075, 0], [r + .075, .014], [r + .035, .018], [r + .035, .034], [r, .036], [r, -.05]], 22); g.mat('machSteel'); studs(g, r + .057, 6, .008, .012, .014); });
  // Guides on which the slippers of the crossheads run.
  g.mat('machSteel'); for (const c of CRANKS) { g.box([c.x - .13, .137, .54], [c.x + .13, .175, 1.21], {bevel: .004}); g.mat('machCast'); for (const z of [.60, 1.15]) g.box([c.x - .05, .17, z - .04], [c.x + .05, LEAN(z) - .005, z + .04], {}); g.mat('machSteel'); }
  // Round housing over the shaft between engine and flywheel.
  g.mat('machCast'); const half = (r, x) => Array.from({length: 17}, (_, i) => { const t = i / 16 * PI; return [x, r * Math.cos(t), r * Math.sin(t)]; });
  g.loft([half(.30, -.15), half(.30, -.17), half(.29, -.20), half(.265, -.22), half(.265, -.55), half(.285, -.555), half(.285, -.60), half(.25, -.615), half(.107, -.618)], {creaseRow: [1, 4, 5, 6, 7], both: true}); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7 * PI; bolt(g, [-.60, .268 * Math.cos(t), .268 * Math.sin(t)], [-1, 0, 0], .012, .014); }
  g.mat('machSteel'); bar(g, [-.40, 0, .26], [-.40, 0, .30], .012, 6); g.tube(Array.from({length: 13}, (_, i) => [-.40 + .026 * Math.sin(i / 12 * TAU), 0, .325 - .026 * Math.cos(i / 12 * TAU)]), .009, 6);
  // Governor at the free end: a box with a cover, and two rods up to the throttle.
  g.mat('machCast'); g.box([2.84, -.27, -.30], [2.985, .27, .34], {bevel: .02}); g.at(alongX(0, 0, 0), () => { g.turn([[.255, 2.98], [.255, 3.20], [.235, 3.235], [.10, 3.24], [.10, 3.315], [.085, 3.33], [.05, 3.332]], 32); g.mat('machSteel'); g.at(place(0, 0, 3.235), () => studs(g, .215, 8, .011, .013, 0)); });
  g.mat('brass'); g.at(alongX(0, 0, 0), () => { g.turn([[.05, 3.33], [.062, 3.335], [.062, 3.37], [0, 3.375]], 18); });
}
// The underside of a cylinder, open where its two rods go through.
const under = (g, ring, z, c) => sheet(g, ring, {holes: [oval(c.x, 0, .05, .05, 12, 2), oval(c.v, 0, .034, .034, 12, 2)], lift: ([x, y]) => [x, y, z], normal: () => [0, 0, -1], flip: true, step: .5});
function openFrames(g) {
  g.step = .5; g.mat('machCast'); const Y = .294;
  for (const c of CRANKS) {
    const [a, b] = c.box, gap = .004, x0 = a + gap, x1 = b - gap;
    for (const q of [-1, 1]) {
      const holes = [oval(c.x, 1.612, .150, .180, 28), oval(c.v, 1.612, .100, .175, 24)].map(h => h.map(([x, z]) => [q * -x, z]));
      const ring = rect(Math.min(q * -x0, q * -x1), TOP, Math.max(q * -x0, q * -x1), NECK); plate(g, [0, q * Y, 0], [-q, 0, 0], [0, 0, 1], ring, holes); plate(g, [0, q * (Y - .045), 0], [q, 0, 0], [0, 0, 1], ring.map(([x, z]) => [-x, z]).reverse(), holes.map(h => h.map(([x, z]) => [-x, z]).reverse()));
      // The thickness of the opening and its raised rim.
      for (const [h, r] of [[oval(c.x, 1.612, .150, .180, 28), .024], [oval(c.v, 1.612, .100, .175, 24), .018]]) { const m = [h.reduce((s, p) => s + p[0], 0) / h.length, 1.612], out = h.map(([x, z]) => { const l = Math.hypot(x - m[0], z - m[1]); return [x + (x - m[0]) / l * r, z + (z - m[1]) / l * r]; }), P = (list, y) => list.map(([x, z]) => [x, q * y, z]); g.loft([P(h, Y - .046), P(h, Y + .014), P(out, Y + .014), P(out, Y - .001)], {closeU: true, flip: q > 0, creaseRow: [1, 2]}); }
      for (const x of [x0 + .018, (c.x + .15 + c.v - .10) / 2, x1 - .018]) g.box([x - .013, q * (Y - .002), TOP + .02], [x + .013, q * (Y + .012), NECK - .02], {}); for (const z of [TOP + .012, NECK - .012]) g.box([x0, q * (Y - .002), z - .012], [x1, q * (Y + .016), z + .012], {}); for (let i = 0; i < 7; i++) bolt(g, [mix(x0 + .05, x1 - .05, i / 6), q * (Y + .012), TOP + .012], [0, q, 0], .010, .010);
    }
    for (const x of [x0, x1]) { const s = x === x0 ? -1 : 1; g.quad([x, -Y, TOP], [0, 2 * Y, 0], [0, 0, NECK - TOP], {back: s < 0}); g.quad([x - s * .04, -Y, TOP], [0, 2 * Y, 0], [0, 0, NECK - TOP], {back: s > 0}); }
    // Stuffing boxes under the cylinder.
    for (const [x, r] of [[c.x, .044], [c.v, .028]]) g.at(place(x, 0, 0), () => { g.mat('machBed'); g.turn([[r, NECK - .20], [r + .075, NECK - .20], [r + .075, NECK - .165], [r + .055, NECK - .16], [r + .055, NECK]], 20); g.mat('machSteel'); g.at(place(0, 0, NECK - .20, 0, {tilt: PI}), () => studs(g, r + .06, 4, .010, .022, 0)); g.mat('machCast'); });
    under(g, rect(x0, -Y, x1, Y), NECK - .001, c);
  }
}
function cylinders(g) {
  g.step = .5;
  for (const c of CRANKS) {
    const [a, b] = c.box, r = .32, ring = (d = 0) => [...Array.from({length: 15}, (_, i) => { const t = -PI / 2 + i / 14 * PI; return [b - r + (r - .004 + d) * Math.cos(t), (r + d) * Math.sin(t)]; }), ...Array.from({length: 15}, (_, i) => { const t = PI / 2 + i / 14 * PI; return [a + r + (r - .004 + d) * Math.cos(t), (r + d) * Math.sin(t)]; })];
    g.mat('machBed'); walls(g, [[ring(-.05), NECK], [ring(-.012), NECK + .004], [ring(-.012), NECK + .05], [ring(0), NECK + .055]]); g.mat('machJacket'); walls(g, [[ring(0), NECK + .055], [ring(0), 2.35], [ring(0), 2.625]]); g.mat('machBed'); walls(g, [[ring(0), 2.625], [ring(-.005), 2.628], [ring(-.005), 2.635], [ring(0), 2.638], [ring(0), HEAD - .012], [ring(-.012), HEAD]]); lid(g, ring(-.012), HEAD);
    // Screws of the sheet, relief cock over the piston and plug over the valve.
    g.mat('machSteel'); for (const q of [-1, 1]) for (const z of [NECK + .09, 2.60, 2.67]) for (const u of [.32, .5, .70]) bolt(g, [mix(a, b, u), q * .32, z], [0, q, 0], .007, .004);
    g.at(place(c.x, 0, HEAD), () => { g.mat('brass'); g.turn([[.040, -.002], [.040, .02], [.016, .025], [.016, .06], [.032, .075], [.036, .10], [.030, .125], [.014, .14], [.014, .17], [.026, .178], [.026, .195], [.010, .20], [.034, .235], [.030, .238], [0, .21]], 14); bar(g, [.03, 0, .10], [.075, 0, .10], .008, 6); bar(g, [.072, 0, .07], [.072, 0, .155], .006, 6); }); g.at(place(c.v, 0, HEAD), () => { g.mat('machSteel'); g.turn([[.045, -.002], [.045, .012], [.022, .016], [.022, .04], [0, .045]], 6); });
  }
}
// Drains and indicator pipes at the front; steam and exhaust.
function pipework(g, front) {
  const f = front, Y = f * .32, P = (x, y, z) => [x, f * y, z]; g.mat('machSteel');
  for (const c of CRANKS) {
    const x = c.x + .02, lo = 2.10, hi = 2.61;
    for (const z of [lo, hi]) { g.mat('machSteel'); drumY(g, x, Y, z, .030, f * .02); bar(g, P(x, .33, z), P(x, .435, z), .015, 8); g.mat('brass'); g.at(aim(P(x, .435, z), [0, f, 0]), () => g.turn([[.022, -.05], [.027, -.03], [.027, .0], [.018, .018], [0, .02]], 12)); }
    g.mat('machSteel'); g.tube([P(x, .42, lo), P(x, .42, lo + .16)], .011, 8); g.tube([P(x, .42, hi), P(x, .42, hi - .16)], .011, 8); g.mat('brass'); g.at(place(x, f * .42, (lo + hi) / 2), () => g.turn([[.012, -.10], [.022, -.095], [.022, -.075], [.014, -.07], [.028, -.03], [.028, .03], [.014, .07], [.022, .075], [.022, .095], [.012, .10]], 12)); bar(g, P(x, .44, (lo + hi) / 2), P(x, .50, (lo + hi) / 2), .010, 7); bar(g, P(x - .035, .495, (lo + hi) / 2), P(x + .035, .495, (lo + hi) / 2), .008, 6);
    // A second pipe beside it, and the drains of both ends of the cylinder, down
    // to the pipe along the engine.
    g.mat('machSteel'); g.tube(bend([P(x - .02, .40, lo), P(x - .13, .40, lo), P(x - .13, .40, hi), P(x - .10, .40, hi)], .03), .015, 8); g.mat('brass'); for (const z of [lo + .06, hi - .06]) g.at(place(x - .13, f * .40, z), () => drum(g, .024, -.02, .02, 6)); g.mat('machSteel'); g.tube(bend([P(x - .13, .40, lo), P(x - .21, .40, lo), P(x - .21, .40, 1.985)], .05), .012, 8); g.tube(bend([P(x - .02, .40, hi), P(x - .26, .40, hi), P(x - .26, .40, 1.985), P(x - .32, .40, 1.985)], .05), .012, 8);
    g.mat('brass'); g.at(aim(P(c.v - .06, .32, 2.03), [0, f, 0]), () => { drum(g, .024, 0, .04, 8); drum(g, .012, .04, .085, 8); }); bar(g, P(c.v - .06, .395, 2.0), P(c.v - .06, .395, 2.075), .010, 7);
  }
  g.mat('machSteel'); bar(g, P(-.28, .40, 1.985), P(2.86, .40, 1.985), .017, 10, {step: .6}); g.at(aim(P(-.28, .40, 1.985), [-1, 0, 0]), () => { drum(g, .055, -.008, .012, 16); studs(g, .042, 4, .006, .008, .012); }); for (const c of CRANKS) g.box(P(c.x + .30, .30, 1.975), P(c.x + .32, .42, 1.995), {});
  // Oil gauge and steam gauge.
  g.mat('machSteel'); g.tube(bend([P(2.80, .35, 1.0), P(2.80, .43, 1.0), P(2.80, .43, 1.42)], .03), .007, 6); g.tube(bend([P(2.437, .362, 1.54), P(2.437, .362, NECK + .11), P(2.437, .28, NECK + .11)], .03), .007, 6); for (const [x, , z] of DIALS) { g.mat('machPlate'); g.box(P(x - .02, .29, z - .015), P(x + .02, .345, z + .015), {}); } // the gauges themselves are set on by machinery-electric.mjs, so that their hands move
  // Throttle at the free end: steam comes down on it; exhaust at the back.
  g.mat('machBed'); g.at(alongX(0, 0, 2.35), () => { g.turn([[.13, 2.83], [.13, 2.865], [.085, 2.875], [.085, 2.94], [.10, 2.95]], 22); studs(g, .112, 8, .011, .016, 2.865); }); g.at(place(3.03, 0, 0), () => { g.turn([[0, 2.10], [.115, 2.10], [.125, 2.11], [.125, 2.15], [.105, 2.155], [.13, 2.24], [.135, 2.35], [.13, 2.44], [.095, 2.49], [.095, 2.51], [.15, 2.515], [.15, 2.55]], 26); g.mat('machSteel'); g.at(place(0, 0, 2.51, 0, {tilt: PI}), () => studs(g, .127, 8, .011, .016, 0)); });
  g.mat('machSteel'); for (const y of [.19, .235]) { g.tube([[3.03, f * y, .26], [3.03, f * y, 2.33]], .011, 8); } g.box(P(2.99, .10, 2.33), P(3.07, .26, 2.36), {bevel: .006}); g.box(P(2.97, .17, .22), P(3.09, .25, .29), {bevel: .01}); g.mat('brass'); for (const z of [.55, 2.02]) g.at(place(3.03, f * .19, z), () => drum(g, .018, 0, .06, 8));
  const B = (x, y, z) => [x, -f * y, z]; g.mat('machBed');
  // The two low cylinders give into one belt; the high one feeds them by another.
  for (const x of [.42, 1.42]) g.at(aim(B(x, .30, 2.35), [0, -f, 0]), () => { g.turn([[.20, .0], [.20, .035], [.165, .045], [.165, .13]], 24); studs(g, .183, 10, .011, .016, .035); }); g.mat('machLag'); pipe(g, [B(.42, .41, 2.35), B(.42, .60, 2.35), B(1.60, .60, 2.35)], .165, {seg: 20, bend: 1.05}); pipe(g, [B(1.42, .41, 2.35), B(1.42, .57, 2.35)], .163, {seg: 20});
  g.mat('machBed'); for (const x of [1.40, 2.42]) g.at(aim(B(x, .30, 2.12), [0, -f, 0]), () => g.turn([[.10, 0], [.10, .03], [.07, .035], [.07, .06]], 16));
  g.at(aim(B(1.60, .60, 2.35), [1, 0, 0]), () => g.turn([[.165, -.02], [.21, -.01], [.21, .03], [.0, .03]], 24)); pipe(g, [B(1.52, .70, 2.35), B(1.52, 1.00, 2.35)], .155, {seg: 20}); flange(g, B(1.52, .99, 2.35), [0, -f, 0], .22, {n: 12});
}
const drumY = (g, x, y, z, r, l) => g.at(aim([x, y, z], [0, Math.sign(l), 0]), () => { drum(g, r, -.002, Math.abs(l), 14); });
const bend = (pts, r) => { const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = unit(sub(pts[i - 1], p)), b = unit(sub(pts[i + 1], p)); for (const t of [0, .25, .5, .75, 1]) out.push(p.map((v, k) => v + a[k] * r * (1 - t) ** 2 + b[k] * r * t ** 2)); } out.push(pts.at(-1)); return out; };
// Two rails round the outer end, on turned stanchions (p. 615, 617).
function rails(g) {
  g.mat('machSteel'); const line = d => { const q = [[-.98, 1.27], [-1.95, 1.27], ...Array.from({length: 7}, (_, i) => { const t = i / 6 * PI / 2; return [-2.38 - .42 * Math.sin(t), .85 + .42 * Math.cos(t)]; }), [-2.80, .34]]; return q.map(([x, y]) => [x, d * y]); };
  for (const q of [-1, 1]) {
    const l = line(q); for (const z of [.12, .43]) { g.tube(l.map(([x, y]) => [x, y, z]), .014, 8, {caps: true}); }
    for (const [x, y] of [[-1.0, 1.27], [-1.98, 1.27], [-2.677, 1.147], [-2.80, .36]]) { bar(g, [x, q * y, LOW], [x, q * y, .43], .015, 8); g.at(place(x, q * y, LOW), () => g.turn([[.045, 0], [.045, .012], [.02, .022], [.016, .03]], 14)); for (const z of [.12, .43]) g.at(place(x, q * y, z), () => g.turn([[0, -.028], [.02, -.02], [.028, 0], [.02, .02], [0, .028]], 10)); }
  }
}

// --- the kinds, and how a set is put together ----------------------------------------
// The object is ship/props/generating-set.mjs; it stands on the foot of its bed.
// `front` is +1 or -1 in y.
export function drawSet(g, p, front) {
  const up = draw => g.at(place(0, 0, AXLE), () => draw(g));
  for (const draw of [bed, magnet, openFrames, cylinders, rails, h => crankcase(h, front), h => leads(h, front), h => pipework(h, front)]) up(draw);
  p.move('shaft', () => up(shaft)); p.move('flywheel', () => up(flywheel)); p.move('armature', () => up(armature));
  for (const c of CRANKS) { p.move(`cross-${c.n}`, () => up(h => crosshead(h, c))); p.move(`rod-${c.n}`, () => up(h => connecting(h, c))); p.move(`valve-${c.n}`, () => up(h => slide(h, c))); p.move(`erod-${c.n}`, () => up(h => eccentricRod(h, c))); }
}

// The plated seat on the tank top, with holes to lighten it and to get at the
// bolts (Fig. 122). `h` is its height; drawn about the middle of the bed.
export function seat(g, h) {
  g.step = .5; g.mat('machPlate'); const out = [[SPLIT, .95], [-1.05, 1.44], [-2.72, 1.44], [-3.02, 1.14]], ring = [[3.05, -.95], [3.05, .95], ...out, ...out.map(([x, y]) => [x, -y]).reverse()];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = [q[0] - p[0], q[1] - p[1], 0], l = Math.hypot(...d), n = l > .8 ? Math.max(1, Math.round((l - .1) / .85)) : 0, holes = Array.from({length: n}, (_, k) => oval(l * (k + .5) / n, h * .52, Math.min(.19, l / n * .3), .125, 20, 3.2)); plate(g, [p[0], p[1], 0], d, [0, 0, 1], rect(0, 0, l, h), holes, {both: true}); for (const o of holes) { const u = unit(d), nn = [u[1], -u[0]]; g.loft([0, -.014].map(k => o.map(([a, b]) => [p[0] + u[0] * a + nn[0] * k, p[1] + u[1] * a + nn[1] * k, b])), {closeU: true}); } });
  const flat = ring.map(([x, y]) => [x + Math.sign(x) * .05, y + Math.sign(y) * .05]); sheet(g, flat, {holes: [[[-2.39, -1.12], [-.67, -1.12], [-.67, 1.12], [-2.39, 1.12]]], lift: ([x, y]) => [x, y, h], step: .6}); walls(g, [[flat, h - .02], [flat, h]], true); sheet(g, flat, {holes: [ring], lift: ([x, y]) => [x, y, h - .02], normal: () => [0, 0, -1], flip: true, step: .6});
  // Dirt on the plates inside the seat, seen through the holes. Within its plates.
  g.mat('soot'); sheet(g, ring.map(([x, y]) => [x - Math.sign(x) * .02, y - Math.sign(y) * .02]), {lift: ([x, y]) => [x, y, .012], step: 1.5}); }
