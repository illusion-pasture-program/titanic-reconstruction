// A centrifugal circulating pump of a condenser with its own steam engine of two cylinders:
// crank shaft, two connecting rods, crossheads in guides, two eccentrics for the slide valves,
// and the flywheel towards the pump. The Shipbuilder 1911, Fig. 63.
//
// Along x; the volute at -x, its mouth 1.42 abaft the middle; the water comes through the hollow
// bed. Origin on the plates. Drawn with the crank of the cylinder nearest the pump up, the other
// a quarter turn on.
import {place} from '../core.mjs';
import {duty} from '../pump-gear.mjs';
import {works} from '../works.mjs';
import {TAU, alongX, bar, drum, limb, studs} from '../rooms/machinery-kit.mjs';

const Z = .98, THROW = .11, LONG = .42, CRANKS = [['1', .55, 0], ['2', 1.35, 1]], OFF = .03, REACH = .56, VALVES = [['1', .88, 2], ['2', 1.02, 3]]; // an eccentric leads or follows its crank by a right angle: quarter turns from up
const spot = (k, r) => [r * [0, -1, 0, 1][k], r * [1, 0, -1, 0][k]]; // y and z of a pin after k quarter turns about +x
const pinOf = ([, x, k]) => { const [y, z] = spot(k, THROW); return [x, y, Z + z]; }, headOf = c => { const [x, y, z] = pinOf(c); return [x, 0, z + Math.sqrt(LONG ** 2 - y * y)]; };
const eccOf = ([, x, k]) => { const [y, z] = spot(k, OFF); return [x, y, Z + z]; }, stemOf = c => { const [x, y, z] = eccOf(c); return [x, 0, z + Math.sqrt(REACH ** 2 - y * y)]; };
const on = (o, draw, g) => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o, flip: false}, draw); // turned work along x

export default {
  name: 'circulating-pump', label: 'Circulating pump', evidence: 'The Shipbuilder 1911, Fig. 63: circulating pumps with two-cylinder engines', status: 'sister', ship: 'Olympic',
  note: 'The valves stand between the cylinders, where the pipe of Plate VIII meets the chest; the figure has them at both ends. Mouth upward to the pipe of the plate. Stroke and turns a minute inferred (those of Mauretania made 300; an auxiliary one had a stroke of 10 in)', mount: 'floor', budget: 14000, wear: 2, material: 'machGloss', as: ['machinery/circulating-pump'],
  works: ({rate, duty: what}) => {
    const parts = {shaft: {turn: [1, 0, 0], at: [0, 0, Z]}}, links = [], touch = [.24, .745, 1.165, 1.80, -.97].map(x => ['frame', 'shaft', x < 0 ? 'the shaft in the pump' : 'the shaft in its bearing', {at: [x, 0, Z], r: .2}]);
    for (const c of CRANKS) { const n = c[0], a = pinOf(c), b = headOf(c); parts[`head-${n}`] = {slide: [0, 0, 1]}; parts[`con-${n}`] = {rod: [['shaft', a], [`head-${n}`, b]]}; links.push({rod: ['shaft', `head-${n}`], pins: [a, b], name: `connecting rod ${n}`}); touch.push(['shaft', `con-${n}`, 'big end on its pin', {at: [c[1], 0, Z], r: .24}], [`head-${n}`, `con-${n}`, 'small end on its pin', {at: [c[1], 0, Z + LONG], r: .24}], ['frame', `head-${n}`, 'rod in its gland, shoes on the guides', {at: [c[1], 0, 1.6], r: .5}]); }
    for (const c of VALVES) { const n = c[0], a = eccOf(c), b = stemOf(c); parts[`stem-${n}`] = {slide: [0, 0, 1]}; parts[`ecc-${n}`] = {rod: [['shaft', a], [`stem-${n}`, b]]}; links.push({rod: ['shaft', `stem-${n}`], pins: [a, b], name: `eccentric ${n}`}); touch.push(['shaft', `ecc-${n}`, 'strap on its sheave', {at: [c[1], 0, Z], r: .2}], [`stem-${n}`, `ecc-${n}`, 'eye on its pin', {at: [c[1], 0, Z + REACH], r: .12}], ['frame', `stem-${n}`, 'the valve rod in its gland', {at: [c[1], 0, 1.84], r: .16}]); }
    return works({driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / rate, ...duty(what, rate), by: 'its two cylinders'}, parts, links, touch});
  },
  options: {form: 'plain', rate: 180, duty: 'sea'}, forms: {far: {with: {form: 'far'}, at: 12, budget: 4200}}, joints: {gauge: [.95, -.2, 2.2]}, look: [.4, 0, 1.3], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', N = n => far ? Math.max(6, Math.round(n * .5)) : n, nuts = (...a) => { if (!far) studs(g, ...a); };
    g.step = .5; g.mat('machBed'); g.box([-2.0, -.56, 0], [2.0, .56, .22], {bevel: .03}); g.box([-1.95, -.48, .2], [1.95, .48, .40], {bevel: .03});
    // The casing goes round the shaft, as the figure has it. Until 26 December it lay across it,
    // the shaft ran into its rim and the wheel stood in its side.
    g.mat('machGloss'); g.at(alongX(-1.42, 0, Z), () => { g.turn([[.20, -.37], [.34, -.36], [.52, -.30], [.72, -.20], [.80, -.08], [.80, .08], [.72, .20], [.52, .30], [.34, .36], [.20, .37]], N(34)); g.turn([[0, -.44], [.15, -.44], [.15, -.41], [.20, -.40], [.20, -.36]], N(20)); g.turn([[.20, .36], [.20, .40], [.13, .41], [.13, .50], [.072, .50]], N(20)); g.turn([[.80, -.035], [.86, -.03], [.86, .03], [.80, .035]], N(34)); });
    g.box([-1.75, -.3, .2], [-.4, .3, .55], {bevel: .03}); g.loft([[1.2, .30, .34], [1.7, .34, .37], [2.1, .40, .40], [2.353, .40, .40]].map(([z, a, b]) => Array.from({length: 20}, (_, i) => { const t = i / 20 * TAU; return [-1.42 + a * Math.cos(t), b * Math.sin(t), z]; })), {closeU: true}); // the mouth, tangent to the casing
    // Four bearings of the crank shaft on the bed, each with its cap.
    for (const [x, w] of [[.24, .055], [.745, .032], [1.165, .026], [1.80, .06]]) { g.mat('machBed'); g.box([x - w, -.15, .38], [x + w, .15, Z + .01], {bevel: .012}); g.at(alongX(x, 0, Z), () => drum(g, .115, -w, w, N(18))); g.mat('machSteel'); if (!far) for (const y of [-.128, .128]) g.at(place(x, y, Z + .01), () => drum(g, .014, 0, .03, 6)); }
    for (const x of [.55, 1.35]) {
      g.mat('machBed'); for (const y of [-1, 1]) for (const u of [-.26, .26]) limb(g, [[.22, .06, .07], [1.2, .05, .06], [1.75, .06, .07]].map(([z, a, b], k) => ({c: [x + u * (1 - k * .15), y * (.40 - k * .08), z], a, b, e: .012})));
      g.mat('machGloss'); g.at(place(x, 0, 0), () => { g.turn([[.036, 1.70], [.075, 1.70], [.085, 1.73], [.36, 1.75], [.36, 1.82], [.30, 1.84], [.30, 2.42], [.36, 2.44], [.36, 2.51], [.22, 2.56], [0, 2.58]], N(22)); nuts(.33, 10, .015, .025, 2.51); });
      // Two guide bars hang from the cover, tied below.
      g.mat('machSteel'); for (const y of [-.12, .12]) bar(g, [x, y, 1.225], [x, y, 1.76], .018, N(8));
    }
    g.mat('machBed'); for (const x of [.55, 1.35]) for (const y of [-1, 1]) g.box([x - .22, y * .12 - .02, 1.215], [x + .22, y * .12 + .02, 1.245], {bevel: .005}); for (const x of [.55, 1.35]) for (const u of [-.2, .2]) for (const y of [-1, 1]) g.box([x + u - .02, Math.min(y * .10, y * .36), 1.215], [x + u + .02, Math.max(y * .10, y * .36), 1.245], {bevel: .005});
    g.mat('machGloss'); g.box([.80, -.2, 1.84], [1.10, .2, 2.42], {bevel: .03}); for (const [, x] of VALVES) g.at(place(x, 0, 0), () => g.turn([[.016, 1.78], [.034, 1.78], [.034, 1.81], [.048, 1.815], [.048, 1.85]], N(12)));
    p.move('shaft', () => {
      const run = (a, b, r = .07) => g.at(alongX(0, 0, Z), () => drum(g, r, a, b, N(14))); g.mat('machSteel'); run(-1.0, .45); run(.65, 1.25); run(1.45, 1.95);
      for (const c of CRANKS) { const [, y, z] = pinOf(c), x = c[1], u = [0, y / THROW, (z - Z) / THROW], v = [0, -u[2], u[1]]; bar(g, [x - .10, y, z], [x + .10, y, z], .045, N(12)); g.at({X: [1, 0, 0], Y: v, Z: u, o: [0, 0, Z], flip: false}, () => { for (const s of [-.1, .1]) g.box([x + s - .032, -.085, -.135], [x + s + .032, .085, THROW + .075], {bevel: .018}); }); }
      for (const c of VALVES) { const [x, y, z] = eccOf(c); on([x, y, z], () => drum(g, .108, -.024, .024, N(22)), g); }
      g.mat('machRed'); g.at(alongX(0, 0, Z), () => { /* the wheel by which it is turned over by hand, toothed in the figure */ g.turn([[.30, -.24], [.37, -.24], [.37, -.13], [.30, -.13], [.30, -.24]], N(32)); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; bar(g, [.06 * Math.cos(t), .06 * Math.sin(t), -.185], [.32 * Math.cos(t), .32 * Math.sin(t), -.185], .024, 6); } });
    });
    // A rod between two pins that lie along x: round shank, a ring at either end.
    const link = (a, b, r, A, B, w, inner) => { const L = Math.hypot(b[1] - a[1], b[2] - a[2]), u = [0, (b[1] - a[1]) / L, (b[2] - a[2]) / L], P = (q, t) => [q[0], q[1] + u[1] * t, q[2] + u[2] * t]; bar(g, P(a, A * .9), P(b, -B * .8), r, N(10)); on(a, () => g.turn([[inner, -w], [A, -w], [A, w], [inner, w], [inner, -w]], N(22)), g); on(b, () => drum(g, B, -w, w, N(14)), g); };
    CRANKS.forEach(c => { p.move(`con-${c[0]}`, () => { g.mat('machSteel'); link(pinOf(c), headOf(c), .028, .082, .048, .042, .044); });
      p.move(`head-${c[0]}`, () => { const [x, , z] = headOf(c); g.mat('machBed'); for (const s of [-1, 1]) g.box([x + s * .062 - .016, -.145, z - .045], [x + s * .062 + .016, .145, z + .045], {bevel: .008}); g.box([x - .078, -.05, z + .052], [x + .078, .05, z + .09], {bevel: .008}); g.box([x - .078, -.05, z + .03], [x - .046, .05, z + .07], {}); g.box([x + .046, -.05, z + .03], [x + .078, .05, z + .07], {}); g.mat('machSteel'); bar(g, [x - .085, 0, z], [x + .085, 0, z], .024, N(10)); bar(g, [x, 0, z + .07], [x, 0, z + .48], .034, N(12)); }); });
    VALVES.forEach(c => { p.move(`ecc-${c[0]}`, () => { g.mat('machBed'); link(eccOf(c), stemOf(c), .015, .128, .026, .018, .106); });
      p.move(`stem-${c[0]}`, () => { const [x, , z] = stemOf(c); g.mat('machSteel'); for (const s of [-1, 1]) g.box([x + s * .026 - .006, -.02, z - .022], [x + s * .026 + .006, .02, z + .05], {bevel: .002}); g.box([x - .032, -.02, z + .036], [x + .032, .02, z + .056], {bevel: .003}); bar(g, [x - .034, 0, z], [x + .034, 0, z], .010, N(8)); bar(g, [x, 0, z + .045], [x, 0, z + .42], .015, N(8)); }); });
  },
};
