// A telegraph of the bridge, by J. W. Ray & Co, Liverpool: a brass drum lying athwart on a white
// pedestal, a dial and a handle at each end. The port end speaks for the port engine, the starboard
// end for the starboard engine, each on its own shaft. Kinds: `engine` (with `tell`, a small dial
// aft that shows which way the engines really turn), `docking` (steering on its starboard dial) and
// `advisory`, five orders to the docking bridge.
//
// The handle turns a chain wheel; the chain goes down the pedestal, is shackled to two wires and these
// to the other end. The answer comes up two more wires, turns the white hand inside the fork and
// strikes the gong at each border. Each wire goes just as far as the rim of its wheel. The orders and
// the night: ship/bridge/orders.mjs. Dials: ship/bridge/dial.mjs. Who speaks to whom:
// ship/bridge/telegraph-lines.mjs. Page: crew/props/bridge-telegraph.md. Axes: x forward, y to port.
import {place} from '../core.mjs';
import {undo, works} from '../works.mjs';
import {ANSWERED, DIALS, EMERGENCY_ANSWERED, EMERGENCY_RUNG, RUNG, TRAVEL, UNDER_WAY} from '../bridge/orders.mjs';
import {LIGHT, SIT, WHEEL} from '../bridge/telegraph-lines.mjs';
import {dial, telltale, RED, WHITE as LETTER} from '../bridge/dial.mjs';
import {MAIN} from '../engine-log.mjs';
import {BRASS, GUN, PI, STEEL, TAU, add, bush, lathe, nut, part, ringOf, rod} from '../bridge/shapes.mjs';
import {hand, plate} from './_engine-letters.mjs';

export const ZC = .989, HALF = .189, R = .254, TIP = .411; // measured: the camera of cBridge.jpg, fresh/out/bridge-gear/fit.py
// A curve through the points of a profile, each stretch in k parts; the first point is left out.
const flare = (P, k) => P.slice(1).flatMap((b, i) => { const a = P[i], o = P[i - 1] ?? a, c = P[i + 2] ?? b; return Array.from({length: k}, (_, j) => { const t = (j + 1) / k; return [0, 1].map(q => .5 * (2 * a[q] + (b[q] - o[q]) * t + (2 * o[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - o[q] - 3 * b[q] + c[q]) * t ** 3)); }); });
const LOWZ = .30, WHITE = 'store/enamel-white' /* cBridge.jpg: white and smooth; gloss-white-cast lay in clouds and streaks on the flare */, ATH = [0, 1, 0], DOWN = [0, 0, -1], SIDES = [['P', 1], ['S', -1]], YD = .1775;
const rO = WHEEL.order, rA = WHEEL.answer;
// Detent: a wheel with a notch for each order, a roller on a sprung arm. Gong: a wheel on the sleeve of the answer throws a hammer.
const DET = {y: .098, r: .046, deep: .005, roll: .0065, arm: .072}, GONG = {y: .128, r: .040, lift: .0055, arm: .085};
// The small dial aft: its axis leans back 30 degrees, its face stands .308 out (the middle of Oceanic's, through the fitted camera) and meets a cross shaft in O.
const LEAN = 30 * PI / 180, T = [-Math.cos(LEAN), 0, Math.sin(LEAN)], TB = .150, O = [T[0] * TB, 0, ZC + T[2] * TB], TF = .308, TR = .104, M = .0015, BEV = {P: 16, S: 26}, rT = .020, yT = .032, SWING = 55;
const GUIDE = {x: -.020, z: .706}, tellX = {fore: GUIDE.x + .019, aft: GUIDE.x - .019};
const tellHand = MAIN.map(([t, rpm]) => [t, Math.sign(rpm) * SWING]), tellLog = tellHand.flatMap(([t, a], i) => i && a !== tellHand[i - 1][1] ? [[t - .5, tellHand[i - 1][1]], [t + .5, a]] : i ? [] : [[t, a]]);

const law = (kind, lift, rise) => { const {field, fields} = DIALS[kind], half = (fields - 1) / 2, out = []; for (let k = -half; k <= half; k++) { const c = k * field; if (k > -half) out.push(...rise(c - field / 2, lift, field)); out.push([c, 0]); } return [[-TRAVEL[kind] - 1, 0], ...out.filter(([a]) => a !== -TRAVEL[kind]), [TRAVEL[kind] + 1, 0]].sort((a, b) => a[0] - b[0]).filter(([a], i, l) => !i || a > l[i - 1][0] + 1e-6); };
const sloped = () => { const d = [GUIDE.x - O[0], 0, GUIDE.z - O[2]], l = Math.hypot(...d); return {dir: d.map(v => v / l), long: l}; };
const made = {}, SENSE = {P: 1, S: -1}; // which way each shaft of the small dial turns to lift its hand to AHEAD: the two bevels face each other
const train = ({kind = 'engine', tell = false, night = true, emergency = false, open = false}) => made[[kind, tell, night, emergency, open]] ??= (() => {
  const parts = {}, links = [], touch = [], drives = {}, reach = TRAVEL[kind], log = kind === 'engine' && night, r0 = log ? UNDER_WAY : 0 /* where it stands by day: she steams */;
  for (const [k, s] of SIDES) {
    for (const [what, r, y] of [['order', rO, s * SIT.order], ['answer', rA, s * SIT.answer]]) {
      const n = what + k; parts[n] = {turn: ATH, at: [0, y, ZC], zero: r0, limits: [-reach - 1, reach + 1]}; touch.push([n, 'frame', 'shaft in the bearings of the drum', {at: [0, 0, ZC], r: .25}]);
      // A turn forward takes the chain down before the shaft and up abaft it.
      for (const [e, x] of [['fore', r], ['aft', -r]]) {
        parts[`${n}-${e}-chain`] = {stretch: DOWN, at: [x, y, ZC], length: ZC - LOWZ + x * r0 * PI / 180}; parts[`${n}-${e}-wire`] = {slide: DOWN};
        links.push({rope: [n, `${n}-${e}-chain`], radius: r, winds: x > 0 ? 1 : -1, name: `${n}, chain ${e}`}, {rope: [n, `${n}-${e}-wire`], radius: r, winds: x > 0 ? 1 : -1, name: `${n}, wire ${e}`});
        touch.push([`${n}-${e}-wire`, 'frame', 'wire through its bush in the deck', {at: [x, y, 0], r: .03}]);
      }
      drives[n] = {part: n, unit: 'degrees', from: -reach, to: reach, rest: r0, secs: 4, by: what === 'order' ? 'the officer at the handle' : 'the wires from the other end', ...(log && {log: what === 'order' ? emergency ? EMERGENCY_RUNG : RUNG : emergency ? EMERGENCY_ANSWERED : ANSWERED})};
    }
    // The roller leaves its notch at four degrees and rides on the rim to the next.
    // Drawn, and driven, only where the drum is open: nobody sees into a closed one.
    const up = DET.deep / DET.arm * 180 / PI, throwIt = GONG.lift / GONG.arm * 180 / PI * 3.2;
    touch.push(['order' + k, 'answer' + k, 'one shaft inside the other', {at: [0, 0, ZC], r: .25}]);
    if (open) { parts['detent' + k] = {turn: ATH, at: [-DET.arm, s * DET.y, ZC + DET.r + DET.roll], limits: [-12, 12]}; parts['hammer' + k] = {turn: ATH, at: [-GONG.arm, s * GONG.y, ZC - GONG.r - .004], limits: [-30, 30]};
    links.push({cam: ['order' + k, 'detent' + k], law: law(kind, -up, (b, l, f) => [[b - f / 2 + 4, l], [b + f / 2 - 4, l]]), name: `detent ${k}`}, {cam: ['answer' + k, 'hammer' + k], law: law(kind, throwIt, (b, l) => [[b - 5, 0], [b, l], [b + 5, 0]]), name: `hammer ${k}`});
    touch.push(['detent' + k, 'frame', 'pin of the arm', {at: [-DET.arm, s * DET.y, ZC + DET.r + DET.roll], r: .02}], ['detent' + k, 'order' + k, 'roller in the notch', {at: [0, s * DET.y, ZC + DET.r], r: .02}], ['hammer' + k, 'frame', 'pin of the hammer, and the gong it strikes', {at: [-GONG.arm, s * GONG.y, ZC - GONG.r - .004], r: .08}], ['hammer' + k, 'answer' + k, 'heel of the hammer on its wheel', {at: [0, s * GONG.y, ZC - GONG.r], r: .03}]); }
    if (tell) {
      const c = 'tell' + k, h = 'tellhand' + k, z = BEV[k], {dir, long} = sloped(), t0 = log ? tellLog[0][1] * SENSE[k] : 0;
      parts[c] = {turn: ATH, at: O, zero: t0, limits: [-SWING - 5, SWING + 5]}; parts[h] = {turn: T, at: O, zero: log ? train({kind, tell, night: false, emergency, open}).reading(stopped({kind, tell, emergency, open}).v, h) : 0, limits: [-SWING - 5, SWING + 5]};
      links.push({gear: [c, h], type: 'bevel', teeth: [z, z], module: M, width: .0035, name: `bevels of the ${k === 'P' ? 'port' : 'starboard'} hand`});
      for (const [e, w] of [['fore', 1], ['aft', -1]]) { parts[`${c}-${e}-chain`] = {stretch: dir, at: O, length: long + w * rT * t0 * PI / 180}; parts[`${c}-${e}-wire`] = {slide: DOWN}; links.push({rope: [c, `${c}-${e}-chain`], radius: rT, winds: w, name: `${c}, chain ${e}`}, {rope: [c, `${c}-${e}-wire`], radius: rT, winds: w, name: `${c}, wire ${e}`}); touch.push([`${c}-${e}-wire`, 'frame', 'wire through its bush in the deck', {at: [tellX[e], s * yT, 0], r: .03}], [`${c}-${e}-chain`, 'frame', 'chain on its guide pulley', {at: [GUIDE.x, s * yT, GUIDE.z], r: .03}]); }
      touch.push([c, 'frame', 'shaft in its bearing', {at: O, r: .08}], [h, 'frame', 'shaft of the hand in its bearing', {at: [T[0] * .3, 0, ZC + T[2] * .3], r: .12}]);
      drives[c] = {part: c, unit: 'degrees', from: -SWING, to: SWING, rest: t0, secs: 3, by: 'the reversing gear, once the engine moves: Ray, US 526,259', ...(log && {log: tellLog.map(([t, a]) => [t, a * SENSE[k]])})};
    }
  }
  touch.push(['orderP', 'orderS', 'they meet in the middle bearing', {at: [0, 0, ZC], r: .02}]); if (tell) touch.push(['tellP', 'tellS', 'they meet in the middle bearing', {at: O, r: .02}], ['tellhandP', 'tellhandS', 'one shaft inside the other', {at: [T[0] * .3, 0, ZC + T[2] * .3], r: .15}]);
  const [first, ...more] = Object.keys(drives); return works({driver: drives[first], drives: Object.fromEntries(more.map(n => [n, drives[n]])), parts, links, touch});
})();
// The drawing shows everything at STOP. Where it stands under way is worked out by the train itself, so that
// handles, chains and screws are drawn where the wheels have really brought them.
function stopped(o) {
  const W = train({...o, night: false}); let v = W.rest;
  for (const d of Object.values(W.drives)) v = W.at(/^tell/.test(d.part) ? tellLog[0][1] * SENSE[d.part.at(-1)] : UNDER_WAY, {drive: d.name, start: v});
  return {W, v};
}
// Where each wire leaves the foot of the stand.
export const wireEnds = (tell = false) => Object.fromEntries(SIDES.flatMap(([k, s]) => [...[['order', rO, SIT.order], ['answer', rA, SIT.answer]].flatMap(([n, r, y]) => [[`${n}${k}-fore`, [r, s * y, 0]], [`${n}${k}-aft`, [-r, s * y, 0]]]), ...(tell ? Object.entries(tellX).map(([e, x]) => [`tell${k}-${e}`, [x, s * yT, 0]]) : [])]));

// A flat bar along a line in the plane of the dial: [x, z, half breadth], from y0 to y1.
function bar(g, pts, y0, y1) {
  const way = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const rows = pts.map(([x, z, w], i) => { const [c, s] = way[i]; return [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([d, y]) => [x + s * d, y, z - c * d]); });
  g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], both: true}); for (const [r, f] of [[rows[0], true], [rows.at(-1), false]]) g.loft([[r[0], r[1]], [r[3], r[2]]], {both: true, flip: f});
}

export default {
  name: 'bridge-telegraph', label: 'Telegraph of the bridge', evidence: 'Commons, Navigation Bridge of the Olympic: form, size, eleven fields; dial and fork of Oceanic, by Ray (B. Read, Telegraph Dial Faces, Fig. 7); docking and manoeuvring dials after Read, Figs 12 to 17; Ray, US patent 526,259',
  status: 'sister', ship: 'Olympic', note: 'Words of the engine dials from Oceanic, 1899. Docking and manoeuvring dials are a modern reconstruction. Inside of the drum, detent, gong and number of wires inferred. A dial of 20 in sets the scale of the picture',
  mount: 'floor', budget: 40000, wear: 2, material: BRASS, options: {form: 'plain', kind: 'engine', tell: false, red: false, emergency: false, says: '', paint: 'white', open: false, night: true}, forms: {far: {with: {form: 'far'}, at: 6, budget: 4000}},
  joints: {...wireEnds(true), light: [LIGHT, 0, 0], P: [0, (SIT.order + SIT.answer) / 2, 0], S: [0, -(SIT.order + SIT.answer) / 2, 0]}, look: [0, .1, ZC], works: train,
  photos: [
    // Both were taken from abaft, where the bench has its back wall: compared in fresh/out/telegraphs/{olympic,oceanic}.
    {file: 'other/gaps-quarters/img/cBridge.jpg', crop: [560, 440, 1000, 1240], note: 'Olympic, number 3 from port'},
    {file: 'found/telegraphs/oceanic-ray-telegraph.png', crop: [0, 150, 962, 1100], note: 'Oceanic: the dial, the fork, the small dial aft'},
  ],
  draw(g, p) {
    const {form, kind, tell, red, says, paint, open} = p.with, far = form === 'far', n = v => far ? Math.max(8, Math.round(v * .3)) : v, C = [0, 0, ZC], D = DIALS[kind], W = p.works ?? train(p.with); g.step = .3;
    // --- foot disc and pedestal ---------------------------------------------------------------------------------------
    g.mat(paint === 'white' ? 'store/black-paint' : GUN); part(g, place(0, 0, 0), [[.072, .001], [.217, .001], [.217, .020], [.211, .026], [.072, .026]], n(52));
    g.mat(paint === 'white' ? WHITE : GUN); /* dark on the docking bridge: st0402 */ const out = [[.176, .026], [.178, .030], [.172, .038], ...flare([[.172, .038], [.148, .058], [.124, .090], [.108, .135], [.098, .20], [.091, .30], [.084, .45], [.077, .60], [.073, .690]], far ? 1 : 3), [.077, .698]], inner = [[.068, .698], [.068, .30], [.075, .12], [.080, .026]];
    // `part` breaks the surface at every ring, which showed as bands: the whole pedestal is turned smooth instead.
    if (open) part(g, place(0, 0, 0), [...out, ...inner], n(48), -PI / 2 + .9, 1.5 * PI); else g.at(place(0, 0, 0), () => g.turn([...out, ...inner, out[0]], n(48)));
    if (!far) { g.mat(GUN); for (const [x, y] of ringOf(6, .194, .3)) nut(g, [x, y, .025], [0, 0, 1], .008, .008, BRASS); part(g, place(0, 0, 0), [[.001, .0005], [.0715, .0005], [.0715, .008], [.001, .008]], 28); for (const [x, y] of Object.values(wireEnds(tell))) bush(g, [x, y, 0], [0, 0, 1], .0030, .007, .008, .016, 10); }
    // --- drum: a saddle, the barrel, a flared rim at both ends ----------------------------------------------------------------
    g.mat(BRASS); g.at(place(0, 0, .698), () => g.turn([[.079, 0], [.083, .006], [.079, .013], [.074, .018], [.078, .032], [.092, .048], [.105, .066], [.113, .084], [.117, .104]], n(40)));
    const half = [[.234, 0], [.234, .112], [.238, .117], [.238, .127], [.246, .133], [.252, .143], [.268, .150], [.276, .158], [.276, .180], [.270, .188], [.259, .190], [.254, .186], [.254, .176]], cut = open ? [4.36, 4.36 + 3.75] : [0, TAU]; // opened from abaft
    if (far) for (const e of [1, -1]) lathe(g, C, [0, e, 0], [[.234, 0], [.234, .112], [.272, .152], [.276, .186], [.254, .188], [.254, .176]], 20);
    else for (const e of [1, -1]) part(g, {X: [1, 0, 0], Y: [0, 0, e], Z: [0, e, 0], o: C, flip: true}, [...half, [.250, .176], [.244, .150], [.230, .124], [.230, 0]], 64, ...(e > 0 || !open ? cut : [-4.36 - 3.75 + 2 * TAU, -4.36 + 2 * TAU]));
    if (!far) for (const e of [1, -1]) for (const [x, z] of ringOf(10, .265, .3)) { const a = (Math.atan2(z, x) + TAU) % TAU; if (open && a > cut[1] - TAU - .03 && a < cut[0] + .03) continue; /* no rim there */ g.mat(BRASS); lathe(g, [x, e * .1885, ZC + z], [0, e, 0], [[.0045, -.001], [.004, .0014], [0, .002]], 8); }
    // --- dials, one to each engine ------------------------------------------------------------------------------------------------
    for (const [k, e] of SIDES) {
      g.at(place(0, e * YD, ZC, e * PI / 2), () => dial(g, {kind, side: k, ahead: -e, R: R - .0005, ink: red ? RED : LETTER, far}));
      g.mat(BRASS); bush(g, [0, e * .150, ZC], [0, e, 0], .0165, .024, -.012, .0285, n(20)); // bearing of the sleeve, through the dial
    }
    // --- the small dial aft ----------------------------------------------------------------------------------------------------------
    if (tell) { const m = {X: ATH, Y: [T[2], 0, -T[0]], Z: T, o: C, flip: false}; // local z out of the barrel
      g.mat(BRASS); g.at(m, () => g.turn([[.108, .200], [.108, .236], [.112, .241], [.112, .251], [.116, .260], [.124, .268], [.127, .276], [.127, .302], [.123, .310], [.112, .312], [.107, .308], [.107, .300]], n(48)));
      g.at({X: T, Y: [0, -1, 0], Z: [T[2], 0, -T[0]], o: add(C, T.map(v => v * (TF - .006))), flip: false}, () => telltale(g, {R: TR + .003, n: n(44), far}));
      if (!far) for (const [x, y] of ringOf(8, .1175, .4)) { g.mat(BRASS); g.at(m, () => g.at(place(x, y, .3105), () => g.turn([[.004, -.001], [.0035, .0012], [0, .0018]], 8))); } }
    if (!far) { // a door to the chains under the drum, and a plate if somebody wants one
      if (says) g.at(place(-.0795, 0, .560, PI), () => { g.mat(BRASS); g.box([-.006, -.052, -.016], [.004, .052, .016], {bevel: .001}); plate(g, says, 0, 0, .0095, .0042, {wide: .098}); });
      if (!tell) g.at(place(0, 0, ZC), () => { g.mat(BRASS); g.box([-.2385, -.060, -.105], [-.205, .060, -.025], {bevel: .002}); for (const y of [-.05, .05]) for (const z of [-.095, -.035]) lathe(g, [-.2385, y, z], [-1, 0, 0], [[.005, -.001], [.004, .0014], [0, .002]], 8); });
      // Middle bearing of the two shafts, hung from the crown of the drum.
      g.mat(GUN); bush(g, C, ATH, .0105, .019, -.005, .005, 20); g.box([-.007, -.004, ZC + .018], [.007, .004, ZC + .231], {bevel: .001});
      if (tell) { bush(g, O, ATH, .0045, .0068, -.003, .003, 14); g.box([O[0] + .006, -.0025, O[2] - .003], [O[0] + .125, .0025, O[2] + .003], {step: 1}); g.at(aimTo(O, T), () => { g.mat(GUN); g.turn([[.0075, .060], [.0075, .050], [.017, .050], [.017, .060], [.108, .062], [.108, .066], [.0075, .066]], 28); }); for (const [, s] of SIDES) { g.mat(GUN); g.box([O[0] - .005, s * .042 - .003, O[2] + .006], [O[0] + .005, s * .042 + .003, O[2] + .085], {step: 1}); bush(g, [O[0], s * .042, O[2]], ATH, .0045, .009, -.003, .003, 12); bush(g, [GUIDE.x, s * yT, GUIDE.z], ATH, .002, .0125, -.003, .003, 14); } }
      if (open) for (const [, s] of SIDES) { // Gong, its pillar; brackets of detent and hammer; the lamp behind each dial
        g.mat(GUN); lathe(g, [-.150, s * GONG.y, ZC - .150], [0, s, 0], [[0, .020], [.030, .019], [.046, .010], [.052, -.006], [.050, -.006], [.044, .008], [.028, .016], [0, .017]], 26); g.mat(STEEL); rod(g, [-.150, s * GONG.y, ZC - .150], ATH, .004, -.02, .02, 8);
        g.mat(GUN); for (const [x, y, z] of [[-DET.arm, DET.y, DET.r + DET.roll], [-GONG.arm, GONG.y, -GONG.r - .004]]) { rod(g, [x, s * y, ZC + z], ATH, .003, -.010, .010, 8); g.box([x - .005, s * y + .008 * s - .002, ZC + Math.min(z, Math.sign(z) * .21)], [x + .005, s * y + .008 * s + .002, ZC + Math.max(z, Math.sign(z) * .21)], {step: 1}); }
        g.mat(BRASS); lathe(g, [.120, s * .118, ZC - .165], [0, 0, 1], [[.013, 0], [.013, .030], [.010, .034], [0, .034]], 14); g.mat('store/glass-blown'); lathe(g, [.120, s * .118, ZC - .131], [0, 0, 1], [[.009, 0], [.021, .022], [.022, .038], [.013, .056], [0, .060]], 16);
      }
      if (open) { g.mat('store/rubber-black'); g.tube([[LIGHT, 0, -.02], [LIGHT, 0, .76], [.07, 0, .80], [.10, .02, .80], [.120, .10, .806], [.120, .118, .824]], .0035, 6); g.tube([[.07, 0, .80], [.10, -.02, .80], [.120, -.10, .806], [.120, -.118, .824]], .0035, 6); }
    }
    // === what moves: shafts with handles and hands, chains, wires ===============================================================
    const sprocket = (o, y, r, b) => { g.mat(STEEL); const N = Math.round(TAU * r / .0127), q = Array.from({length: N * 4}, (_, i) => { const a = i / (N * 4) * TAU, k = [0, 1, 1, 0][i % 4]; return [(r - .003 + k * .006) * Math.cos(a), (r - .003 + k * .006) * Math.sin(a)]; }); disc(o, y, .0015, q); bush(g, [o[0], y, o[2]], ATH, b, b + .006, -.006, .006, 14); };
    const disc = (o, y, t, q) => g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [o[0], y, o[2]], flip: false}, () => { for (const [z, flip] of [[-t, true], [t, false]]) g.fill(q, ([a, c]) => [a, c, z], {step: 9, flip}); g.loft([-t, t].map(z => [...q, q[0]].map(([a, c]) => [a, c, z])), {both: true}); });
    // Roller chain: pairs of side plates over rollers, half an inch from pin to pin.
    const link = (o, d, w = .003) => { g.at({X: [0, 1, 0], Y: d, Z: [d[2], 0, -d[0]], o, flip: false}, () => { for (const e of [-1, 1]) g.box([e * w - .0007, -.0058, -.0026], [e * w + .0007, .0058, .0026], {step: 1}); g.box([-w, -.0020, -.0020], [w, .0020, .0020], {step: 1}); }); };
    const round = (o, y, r) => { g.mat(STEEL); const m = Math.round(PI * r / .0127); for (let i = 0; i <= m; i++) { const t = i / m * PI; link([o[0] + r * Math.cos(t), y, o[2] + r * Math.sin(t)], [-Math.sin(t), 0, Math.cos(t)]); } };
    const straight = (a, b) => { g.mat(STEEL); const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = d.map(v => v / l); if (!open) return g.tube([a, b], .003, 4); /* nobody sees into a closed drum */ for (let s = 0; s <= l; s += .0127) link(a.map((v, i) => v + u[i] * s), u); };
    const under = kind === 'engine' && p.with.night ? stopped({kind, tell, emergency: p.with.emergency, open}) : null, stood = n => under.W.place(under.v, n);
    const move = (n, draw) => p.move(n, () => under ? g.at(stood(n), draw) : draw()), asCut = (n, draw) => under ? g.at(undo(stood(n)), draw) : draw(); // what lies the same at every order, or is cut for the rest itself
    for (const [k, e] of SIDES) {
      const f0 = e * (HALF + .006), f1 = e * (HALF + .017), [y0, y1] = [Math.min(f0, f1), Math.max(f0, f1)];
      move('order' + k, () => {
        const a = e * .002, b = e * (HALF + .024); g.mat(STEEL); rod(g, C, ATH, .0098, Math.min(a, b), Math.max(a, b), n(12));
        if (open) { sprocket(C, e * SIT.order, rO, .0097); asCut('order' + k, () => round(C, e * SIT.order, rO)); if (open) { const N = 180, near = t => Math.min(...D.P.map(([q]) => Math.abs(((t - q + 540) % 360) - 180))); disc(C, e * DET.y, .003, Array.from({length: N}, (_, i) => { const t = i * 2, u = near(t), r = DET.r - DET.deep * Math.max(0, 1 - (u / 5) ** 2); return [r * Math.sin(-t * PI / 180), -r * Math.cos(t * PI / 180)]; })); bush(g, [0, e * DET.y, ZC], ATH, .0097, .015, -.006, .006, 14); } }
        // The lever: a boss, a block, a fork that frames the word, and over the rim a grip of dark wood.
        g.mat(BRASS); lathe(g, C, [0, e, 0], [[.0098, .1945], [.030, .1945], [.033, .198], [.033, .208], [.026, .213], [.017, .215], [.017, .224], [.013, .228], [.006, .2285], [0, .230]], n(24));
        if (far) g.at(place(0, 0, ZC), () => { bar(g, [[0, .02, .028], [0, .09, .033]], y0, y1); for (const s of [-1, 1]) bar(g, [[s * .0235, .085, .010], [s * .0735, .272, .011]], y0, y1); bar(g, [[-.083, .279, .011], [.083, .279, .011]], y0, y1); });
        else g.at({X: [1, 0, 0], Y: ATH, Z: [0, 0, 1], o: C, flip: false}, () => {
          bar(g, [[0, .022, .026], [0, .060, .028], [0, .088, .033]], y0, y1);
          for (const s of [-1, 1]) bar(g, [[s * .0235, .084, .0095], [s * .034, .125, .0100], [s * .0735, .272, .0110]], y0, y1);
          bar(g, Array.from({length: 13}, (_, i) => { const t = (i / 6 - 1) * 17.2 * PI / 180; return [.281 * Math.sin(t), .281 * Math.cos(t), .0110]; }), y0, y1);
          bar(g, [[0, .276, .0095], [0, .240, .0008]], y0, y1);
        });
        lathe(g, [0, (f0 + f1) / 2, ZC], [0, 0, 1], [[.0110, .288], [.0170, .294], [.0170, .302], [.0140, .308], [.0140, .318]], n(16)); lathe(g, [0, (f0 + f1) / 2, ZC], [0, 0, 1], [[.0195, .399], [.0215, .401], [.0215, .407], [.0195, TIP], [0, TIP]], n(18)); // ferrule and cap of brass
        g.mat('store/teak-dark'); lathe(g, [0, (f0 + f1) / 2, ZC], [0, 0, 1], [[.0135, .316], [.0145, .330], [.0175, .372], [.0200, .399]], n(18));
      });
      move('answer' + k, () => {
        g.mat(BRASS); bush(g, C, [0, e, 0], .0108, .0145, .030, .1845, n(14)); if (open) { sprocket(C, e * SIT.answer, rA, .0142); asCut('answer' + k, () => round(C, e * SIT.answer, rA)); }
        if (open && !far) { g.mat(BRASS); const N = 90, B = D.P.map(([q]) => q).sort((a, b) => a - b).slice(1).map(q => q - D.field / 2), near = t => Math.min(...B.map(q => Math.abs(((t - q + 540) % 360) - 180))); disc(C, e * GONG.y, .003, Array.from({length: N}, (_, i) => { const t = i * 4, r = GONG.r - GONG.lift + GONG.lift * Math.max(0, 1 - near(t) / 5); return [r * Math.sin(t * PI / 180), r * Math.cos(t * PI / 180)]; })); }
        g.at(place(0, 0, ZC, e * PI / 2), () => { g.mat(LETTER); hand(g, [[.0035, .015], [.0035, .098], [.0105, .132], [.0045, .160], [0, .186]], .1835, .0016); }); g.mat(BRASS); bush(g, C, [0, e, 0], .0108, .021, .1830, .1870, n(18));
      });
      for (const [what, r, y] of [['order', rO, e * SIT.order], ['answer', rA, e * SIT.answer]]) for (const [s, x] of [['fore', r], ['aft', -r]]) {
        move(`${what}${k}-${s}-chain`, () => straight([x, y, ZC], [x, y, LOWZ]));
        // Where the chain ends: shackle, tightening screw with its lock nut, wire.
        move(`${what}${k}-${s}-wire`, () => { g.mat(BRASS); if (!far) lathe(g, [x, y, LOWZ], DOWN, [[0, -.006], [.0050, -.006], [.0050, .012], [.0032, .014], [.0032, .024], [.0048, .025], [.0048, .058], [.0032, .059], [.0032, .066], [0, .066]], 8); g.mat('store/wire-rope'); g.tube([[x, y, LOWZ - .062], [x, y, -.130]], .0020, far ? 4 : 6, {caps: true}); });
      }
      if (open) {
        const A =[-DET.arm, e * DET.y, ZC + DET.r + DET.roll], H = [-GONG.arm, e * GONG.y, ZC - GONG.r - .004];
        p.move('detent' + k, () => { g.mat(STEEL); bush(g, A, ATH, .0032, .007, -.004, .004, 12); g.box([A[0] + .005, A[1] - .0015, A[2] - .003], [-.002, A[1] + .0015, A[2] + .003], {step: 1}); g.mat(BRASS); rod(g, [0, A[1], ZC + DET.r - DET.deep + DET.roll], ATH, DET.roll, -.004, .004, 12); });
        p.move('hammer' + k, () => { g.mat(STEEL); bush(g, H, ATH, .0032, .007, -.004, .004, 12); g.box([H[0] + .005, H[1] - .0015, H[2] - .003], [.004, H[1] + .0015, H[2] + .003], {step: 1}); g.tube([[H[0] - .004, H[1], H[2]], [-.116, H[1], H[2] - .012], [-.126, H[1], ZC - .092]], .0025, 6); g.mat(BRASS); lathe(g, [-.128, H[1], ZC - .098], [0, 0, 1], [[0, -.007], [.006, -.004], [.007, .001], [.005, .006], [0, .008]], 10); });
      }
      if (tell) {
        const s = e, {dir, long} = sloped(), side = [dir[2], 0, -dir[0]], y = s * yT;
        move('tell' + k, () => { g.mat(STEEL); rod(g, O, ATH, .0044, s > 0 ? .002 : -.050, s > 0 ? .050 : -.002, 10); if (!far) { sprocket(O, y, rT, .0042); g.mat(BRASS); asCut('tell' + k, () => W.teeth(g, 'tell' + k, {width: .0035, rim: .003, far})); } });
        move('tellhand' + k, () => { g.mat(STEEL); g.at(aimTo(O, T), () => { const l = TF - TB; if (s > 0) g.turn([[0, .0085], [.0030, .0085], [.0030, l + .010], [0, l + .010]], 8); else g.turn([[.0036, l + .003], [.0036, .012], [.0062, .012], [.0062, l + .003]], 10); }); if (!far) { g.mat(BRASS); asCut('tellhand' + k, () => W.teeth(g, 'tellhand' + k, {width: .0035, rim: .003, far})); }
          // At STOP the hand lies level, out to its own side.
          g.at({X: T, Y: [0, -1, 0], Z: [T[2], 0, -T[0]], o: add(C, T.map(v => v * TF)), flip: false}, () => { const x = s > 0 ? .004 : .001; g.at({X: [1, 0, 0], Y: [0, 0, -s], Z: [0, -s, 0].map(v => v), o: [0, 0, 0], flip: s < 0}, () => { g.mat(LETTER); hand(g, [[.003, .006], [.003, .050], [.008, .058], [0, .080]], x, .0014); }); }); });
        for (const [q, w] of [['fore', 1], ['aft', -1]]) {
          const o = add(O, side.map(v => v * rT * w)), b = [GUIDE.x + (tellX[q] - GUIDE.x), y, GUIDE.z];
          move(`tell${k}-${q}-chain`, () => { if (!far) straight([o[0], y, o[2]], b); });
          move(`tell${k}-${q}-wire`, () => { if (far) return; straight(b, [b[0], y, LOWZ + .10]); g.mat(BRASS); lathe(g, [b[0], y, LOWZ + .10], DOWN, [[0, -.006], [.0045, -.006], [.0045, .040], [.003, .044], [0, .044]], 8); g.mat('store/wire-rope'); g.tube([[b[0], y, LOWZ + .058], [b[0], y, -.130]], .0016, 5, {caps: true}); });
        }
        void long;
      }
    }
  },
};
function aimTo(o, z) { const x = [0, 1, 0], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return {X: x, Y: y, Z: z, o, flip: false}; }
