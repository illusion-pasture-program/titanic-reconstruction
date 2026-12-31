// The two main engines at work: cranks, connecting rods, crossheads, Stephenson's link
// motion, reversing shaft, and the shafting to the screws. The fixed metal (bed,
// columns, cylinders) is in rooms/machinery-engines.mjs.
//
// One engine is set down as nine machines on one shaft: a crank with all it drives for each
// cylinder, the valve gear of each chest, and the shaft itself with the turning wheel;
// the weigh shaft with its reversing engine is one more. They read one log
// (engine-log.mjs), so all stand at the same turn, as do the shafting and the screw.
//
// Axes here: u forward along the shaft, w outboard, z up, from the middle of the shaft.
// Seen looking forward the port engine turns anticlockwise and the starboard one
// clockwise (S. Halpern, "Titanic's Prime Mover"), so that on both sides the top of the
// wheel goes outboard, and both engines are the same drawing in a mirror: `side`.
//
// Known. The Shipbuilder 1911, pp. 52, 246 and 247 of the reprint's scans: four cylinders, 54, 84,
// 97 and 97 in; stroke 75 in; from forward LP, HP, IP, LP; Stephenson's link motion of the
// double-bar kind; one piston valve on HP, two on IP, twin slide valves on each LP worked
// from one crosshead by one set of links and eccentrics; Brown's reversing engine; shaft
// 27 in with a hole of 9 in. Fig. 53 (section) and Plate VII (elevation): place of the
// weigh shaft, 2.01 m inboard and 5.13 m over the shaft, its arms of .99 m, the turning wheel
// of 1.5 m, slides and crossheads. Crank angles: HP 0, IP 106, forward LP 206, after LP 260
// degrees, each so far behind the HP (Halpern).
// The connecting rod is 14 ft, 4.267 m: Fig. 53 draws the pin of the crosshead at both ends of
// its stroke, 1.905 m apart, and the middle between them stands 4.25 and 4.28 m over the shaft.
// Inferred: throw of the eccentrics .16 m and their angles, from the steam diagram (board #2918);
// length of the link .96 m between its eyes; how the two engines stand to each other.
import {place, mix, add, sub, mul, unit, cross, len} from './core.mjs';
import {plan} from './plan.mjs';
import {works} from './works.mjs';
import {FULL, MAIN, TURBINE, TURBINE_FULL, links as thrown} from './engine-log.mjs';
import {PI, TAU, aim, alongX, drum, bar} from './rooms/machinery-kit.mjs';
import {sides} from './rooms/machinery-joints.mjs';
import {crankLine, shaftLine} from './engine/crank.mjs';

export const XM = 91.834, ZS = 3.685, THROW = .9525, ROD = 4.267;
// Stations along the shaft, from the plans: middle, bore, crank angle. `turn` is counted
// forward in the way the shaft goes ahead. The HP comes to its top first, then by turns of 106,
// 100 and 54 degrees the IP, the forward LP and the after LP (Halpern, text and diagram), so
// these stand 106, 206 and 260 degrees BEHIND it: engine/check.mjs, `sequence`.
// The IP was measured again in elevation and plan against the pillars, to 15 mm (board #2954).
export const CYL = [
  {u: -7.743, bore: 2.464, type: 'LP', turn: -260 * PI / 180}, {u: -3.037, bore: 2.134, type: 'IP', turn: -106 * PI / 180},
  {u: 3.064, bore: 1.372, type: 'HP', turn: 0}, {u: 7.784, bore: 2.464, type: 'LP', turn: -206 * PI / 180}];
// The chests: how many valves, and by which cylinder's crank they are set.
export const CHEST = [{u: -5.678, n: 2, of: 0}, {u: -.925, n: 2, of: 1}, {u: .835, n: 1, of: 2}, {u: 5.632, n: 2, of: 3}];
export const frame = s => place(XM, s * 5.011, 0, -s * .01129, {mirror: s < 0});
export const hand = side => side === 'port' ? 1 : -1;
const RAD = PI / 180, at = (h, [u, w, z]) => [u, h * w, z], mirrored = h => place(0, 0, 0, 0, {mirror: h < 0});
const ahead = h => [-h, 0, 0]; // the axis about which the shaft of that side goes ahead
const engine = {unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / FULL, runs: FULL, log: MAIN, by: 'steam'};
const once = make => { const had = new Map(); return o => { const k = JSON.stringify(o); if (!had.has(k)) had.set(k, make(o)); return had.get(k); }; }, pick = (f, ...keys) => { const g = once(f); return o => g(Object.fromEntries(keys.map(k => [k, o[k]]))); };

// --- crank, rod and crosshead ------------------------------------------------------
export const crank = a => [0, THROW * Math.sin(a), THROW * Math.cos(a)];
export const crossAt = a => { const [, w, z] = crank(a); return [0, 0, z + Math.sqrt(ROD ** 2 - w ** 2)]; };
export const PISTON = 3.55; // from the pin of the crosshead to the middle of the piston
export const crankWorks = pick(({side, cyl}) => {
  const h = hand(side), a = CYL[cyl].turn, p = at(h, crank(a)), c = crossAt(a);
  return works({
    driver: {part: 'shaft', ...engine},
    parts: {shaft: {turn: ahead(h), at: [0, 0, 0]}, head: {slide: [0, 0, 1]}, rod: {rod: [['shaft', p], ['head', c]]}},
    links: [{rod: ['shaft', 'head'], pins: [p, c], name: 'connecting rod'}],
    touch: [['shaft', 'rod', 'crank pin in its brasses', {at: p, on: 'shaft', r: CYL[cyl].type === 'LP' ? .5 : .6 /* the pins of HP and IP are .88 long */}], ['head', 'rod', 'pin of the crosshead in the fork', {at: c, on: 'head', r: .5}]],
  });
}, 'side', 'cyl');

export function drawCrank(g, p) {
  crankLine(g, p); // webs, rod, crosshead and piston: engine/crank.mjs
}

// --- the link motion ---------------------------------------------------------------
// Two eccentrics, one before the crank and one behind it, hold the ends of a curved link by
// two rods. The weigh shaft draws the link to and fro on them by an arm and a drag rod. A die
// slides in the link and takes the valve spindle with it: it follows the one eccentric or
// the other, or a middle way, by where the link has been drawn. Nothing is fixed to the
// link but its three rods; works.mjs finds from their lengths where it stands (`hang`).
// Measured in Fig. 53 (reciprocating-engine-room-section.jpg): place of the weigh shaft, its arms, and
// the swing, 28.4 degrees to each side, from the sector of the arm of the reversing engine. Going
// ahead the arms stand OUTBOARD: the slot in their heads, for the cut-off, is then along the drag
// rods, and across them, so without effect, astern. Hence the ahead eccentric drives the inboard
// eye of the link (`eye` below 0). `lead`: the ahead eccentric and the astern one, forward from the
// crank; the piston valves of HP and IP have the steam between their heads, so theirs stand
// opposite (West's reading, engine-checker on the board, #2918). Link and throw inferred.
export const GEAR = {ecc: .16, lead: {LP: [128 * RAD, -125.5 * RAD], IP: [-52 * RAD, 54.5 * RAD], HP: [-52 * RAD, 54.5 * RAD]}, z: 4.065, eye: -.48, weigh: [-2.01, 5.125], arm: .99, over: -28.4 * RAD, plane: .11 /* of the ahead eccentric aft of the middle of the chest, of the astern one before it */, guide: 4.735 /* middle of the guide of the valve rod */};
export const ASTERN = -2 * GEAR.over / RAD; // degrees of the weigh shaft, from ahead
const LINK = (() => {
  const {z, eye, weigh, arm, over} = GEAR, rod = Math.hypot(z, eye); // straight up in mid gear with the eccentrics level
  const tip = [0, weigh[0] - arm * Math.sin(over), weigh[1] - arm * Math.cos(over)], mid = [0, weigh[0], weigh[1] - arm], drag = Math.hypot(mid[1], z - mid[2]);
  return {rod, tip, drag};
})();
// How it stands when drawn: full gear ahead, the crank where it is at rest.
export const valveAt = pick(({chest}) => {
  const {ecc, lead, z, eye} = GEAR, {turn: a, type} = CYL[CHEST[chest].of], E = t => [0, ecc * Math.sin(a + t), ecc * Math.cos(a + t)], ends = [...lead[type].map(E), LINK.tip], long = [LINK.rod, LINK.rod, LINK.drag];
  // Middle of the link and how it leans, so that all three rods have their length.
  let w = LINK.tip[1] - GEAR.weigh[0], h = z, f = 0; const pts = () => [[eye, 0], [-eye, 0], [0, 0]].map(([y]) => [0, w + y * Math.cos(f), h + y * Math.sin(f)]);
  for (let n = 0; n < 60; n++) {
    const P = pts(), J = P.map((p, i) => { const d = sub(p, ends[i]), l = len(d), y = [eye, -eye, 0][i]; return [d[1] / l, d[2] / l, (-d[1] * y * Math.sin(f) + d[2] * y * Math.cos(f)) / l, long[i] - l]; });
    const det = (a, b, c) => J[0][a] * (J[1][b] * J[2][c] - J[2][b] * J[1][c]) - J[1][a] * (J[0][b] * J[2][c] - J[2][b] * J[0][c]) + J[2][a] * (J[0][b] * J[1][c] - J[1][b] * J[0][c]), D = det(0, 1, 2); w += det(3, 1, 2) / D; h += det(0, 3, 2) / D; f += det(0, 1, 3) / D;
  }
  const [A, B, C] = pts(), up = [0, -Math.sin(f), Math.cos(f)], heart = sub(C, mul(up, LINK.rod)); // the slot is an arc about this point
  const die = [0, 0, heart[2] + Math.sqrt(LINK.rod ** 2 - heart[1] ** 2)]; // where it crosses the line of the spindle
  return {ends: ends.slice(0, 2), A, B, C, f, heart, die, tip: LINK.tip};
}, 'chest');
export const valveWorks = pick(({side, chest}) => {
  const h = hand(side), v = valveAt({chest}), P = Object.fromEntries(['A', 'B', 'C', 'heart', 'die', 'tip'].map(k => [k, at(h, v[k])])), [a, b] = v.ends.map(p => at(h, p));
  return works({
    driver: {part: 'shaft', ...engine},
    drives: {reverse: {part: 'weigh', unit: 'degrees', from: 0, to: ASTERN, rest: 0, secs: 10, log: thrown(ASTERN), by: 'the reversing engine'}},
    parts: {
      shaft: {turn: ahead(h), at: [0, 0, 0]}, weigh: {turn: ahead(h), at: [0, h * GEAR.weigh[0], GEAR.weigh[1]]},
      link: {hang: [1, 0, 0], by: [['shaft', a, P.A], ['shaft', b, P.B], ['weigh', P.tip, P.C]]},
      'rod-ahead': {rod: [['shaft', a], ['link', P.A]]}, 'rod-astern': {rod: [['shaft', b], ['link', P.B]]}, drag: {rod: [['weigh', P.tip], ['link', P.C]]},
      spindle: {slide: [0, 0, 1]}, die: {rod: [['spindle', P.die], ['link', P.heart]]},
    },
    links: [{rod: ['link', 'spindle'], pins: [P.heart, P.die], name: 'die in the slot of the link'}],
    // Where a pin runs in its eye and nowhere else. The planes of the rods: engine/valves.mjs.
    touch: [['shaft', 'rod-ahead', 'eccentric in its strap', {at: add(a, [-GEAR.plane, 0, 0]), on: 'shaft', r: .61}], ['shaft', 'rod-astern', 'eccentric in its strap', {at: add(b, [GEAR.plane, 0, 0]), on: 'shaft', r: .61}],
      ...[-1, 1].flatMap(q => [['link', 'rod-ahead', 'pin of the link in the fork', {at: add(P.A, [q * .21, 0, 0]), on: 'link', r: .09}], ['link', 'rod-astern', 'pin of the link in the fork', {at: add(P.B, [q * .21, 0, 0]), on: 'link', r: .09}],
        ['link', 'drag', 'pin of the link in the eye', {at: add(P.C, [q * .385, 0, 0]), on: 'link', r: .10}], ['weigh', 'drag', 'pin of the arm in the eye', {at: add(P.tip, [q * .385, 0, 0]), on: 'weigh', r: .10}]]),
      ['spindle', 'die', 'pin of the spindle in the die', {at: P.die, on: 'spindle', r: .13}], ['spindle', 'frame', 'valve rod in its guide', {at: [0, 0, GEAR.guide], r: .28}]],
  });
}, 'side', 'chest');

// The drawing of it, and of the reversing engine below: engine/valves.mjs.

// --- the weigh shaft and the engine that throws it -----------------------------------------
// Measured: engine-room-elevation.jpg has the middle line of the reversing engine at u 2.39, its
// two side rods .74 apart with their lower pins 2.01 to 2.04 over the shaft in mid gear; Fig. 53
// has the arm .955 long and the middle line 2.94 to 3.00 inboard, so the rods are 3.10.
export const BROWN = {u: 2.39, arm: .955, w: -2.935, rod: 3.10, side: .375};
const throwArm = f => [0, GEAR.weigh[0] - BROWN.arm * Math.cos(f), GEAR.weigh[1] + BROWN.arm * Math.sin(f)];
export const reverseWorks = pick(({side}) => {
  const h = hand(side), f = GEAR.over, e = at(h, throwArm(f)), w = throwArm(f), q = at(h, [0, BROWN.w, w[2] - Math.sqrt(BROWN.rod ** 2 - (w[1] - BROWN.w) ** 2)]), by = (...p) => at(h, p);
  return works({
    driver: {part: 'weigh', unit: 'degrees', from: 0, to: ASTERN, rest: 0, secs: 10, log: thrown(ASTERN), by: 'the reversing engine'},
    parts: {weigh: {turn: ahead(h), at: [0, h * GEAR.weigh[0], GEAR.weigh[1]]}, ram: {slide: [0, 0, 1]}, rod: {rod: [['ram', q], ['weigh', e]]}},
    links: [{rod: ['weigh', 'ram'], pins: [e, q], name: 'rod of the reversing engine'}],
    touch: [...[-1, 1].flatMap(k => [['weigh', 'rod', 'pin of the arm in its brasses', {at: add(e, [k * BROWN.side, 0, 0]), on: 'weigh', r: .13}], ['ram', 'rod', 'pin of the crosshead in its brasses', {at: add(q, [k * BROWN.side, 0, 0]), on: 'ram', r: .13}]]),
      ['frame', 'weigh', 'weigh shaft in its bearing', {at: by(2.90 - BROWN.u, ...GEAR.weigh), r: .30}], ['frame', 'ram', 'piston rod in its stuffing box', {at: by(0, BROWN.w, 2.87), r: .17}], ['frame', 'ram', 'rod of the hydraulic piston in its stuffing box', {at: by(0, BROWN.w, 1.07), r: .22}],
      ...[-1, 1].map(k => ['frame', 'ram', 'slipper of the crosshead on its slide', {at: add(q, [0, k * .266, 0]), on: 'ram', r: .23}]),
      ['frame', 'ram', 'bar that shows the gear, in its eye', {at: by(.48, BROWN.w, 1.17), r: .06}]],
  });
}, 'side');

// --- the crankshaft between its cranks, with the wheel of the turning gear ------------------
// Its size is measured. Teeth: 90 to 93 fit those seen in Fig. 54, and four equal segments want a
// number that four divides: 92. Their form is inferred. The worm stands clear of it
// at sea: engaged, it would stand .087 m nearer. Fig. 53 has the worm .37 across; Plate VII has
// the wheel between the after bearing and the bulkhead.
export const WHEEL = {u: -9.80, teeth: 92, module: 2.9652 / 92, worm: .13, stands: 1.70};
export const turningGear = () => works({
  driver: {part: 'worm', unit: 'turns', from: 0, to: WHEEL.teeth}, parts: {worm: {turn: [0, 0, 1], at: [0, WHEEL.teeth * WHEEL.module / 2 + WHEEL.worm, 0]}, wheel: {turn: [1, 0, 0], at: [0, 0, 0]}},
  links: [{worm: ['worm', 'wheel'], teeth: WHEEL.teeth, module: WHEEL.module, radius: WHEEL.worm, width: .22, name: 'turning gear'}]});
export const END = {aft: 81.382 - XM, fore: 9.62}; // at the bulkhead it is one with the thrust shaft
export const shaftWorks = pick(({side}) => works({driver: {part: 'shaft', ...engine}, parts: {shaft: {turn: ahead(hand(side)), at: [0, 0, 0]}}}), 'side');
export function drawShaft(g, p) {
  shaftLine(g, p); // journals, couplings and the turning wheel: engine/crank.mjs
}
function coupling(g, r, R, far, {half = .11, n = 9, on = R * .80, nut = r * .14, stud = 0} = {}) {
  g.mat('machForged'); g.turn(far ? [[r, -half], [R, -half], [R, half], [r, half]] : [[r, -half - .09], [r * 1.14, -half - .01], [R, -half], [R, 0], [R - .01, .003], [R, .006], [R, half], [r * 1.14, half + .01], [r, half + .09]], far ? 14 : sides(R)); if (far) return;
  g.mat('machSteel'); for (const k of [0, 1]) g.at(place(0, 0, 0, 0, {tilt: k * PI}), () => { for (let i = 0; i < n; i++) { const t = i / n * TAU; g.at(place(on * Math.cos(t), on * Math.sin(t), half), () => { if (stud) { drum(g, nut, 0, .07, 6); drum(g, stud, .07, .11, 8); } else g.turn([[nut, 0], [nut, r * .24], [0, r * .25]], 6); }); } });
}

// --- the shafting ------------------------------------------------------------------------
// `line`: port, starboard or centre. Drawn from its middle, along x; the fall of the line
// is in the drawing, its way across in how it is set down.
const LINES = Object.fromEntries(plan.machinery.drive.driveLines.map(v => [v.s > 0 ? 'port' : v.s < 0 ? 'starboard' : 'centre', v]));
export const lineAt = (v, x) => v.from.map((k, i) => mix(k, v.to[i], (x - v.from[0]) / (v.to[0] - v.from[0])));
const fall = v => (v.to[2] - v.from[2]) / Math.hypot(v.to[0] - v.from[0], v.to[1] - v.from[1]);
// Which way each goes ahead, looking forward: port anticlockwise, the other two clockwise.
export const WAYS = {port: -1, starboard: 1, centre: 1};
export const shaftingWorks = pick(({line}) => { const mid = line === 'centre'; return works({
  driver: {...engine, part: 'shaft', ...(mid && {runs: TURBINE_FULL, secs: 60 / TURBINE_FULL, log: TURBINE, by: 'the exhaust turbine'})},
  parts: {shaft: {turn: mul(unit([1, 0, fall(LINES[line])]), WAYS[line]), at: [0, 0, 0]}}}); }, 'line');
export function drawShafting(g, p) {
  const {line, long, joints, collars, form} = p.with, far = form === 'far', v = LINES[line], r = p.with.radius || v.radius, list = String(joints).split(' ').filter(Boolean).map(Number), up = fall(v), half = long / 2;
  p.move('shaft', () => g.at(aim([0, 0, 0], [1, 0, up]), () => {
    g.mat('machSteel'); drum(g, r, -half, half, far ? 10 : sides(r), {step: 1.5}); g.step = .5;
    for (const u of list) g.at(place(0, 0, u), () => coupling(g, r, r * 1.85, far));
    if (collars) { g.mat('machSteel'); for (const m of [-1.75, 1.75]) for (let k = 0; k < 7; k++) { const z = collars + m + (k - 3) * .30; g.turn(far ? [[.34, z - .05], [.575, z - .05], [.575, z + .05], [.34, z + .05]] : [[.34, z - .05], [.56, z - .05], [.575, z - .035], [.575, z + .035], [.56, z + .05], [.34, z + .05]], far ? 14 : 52); } }
  }));
}
// Sets a length of one of the three lines down in the ship. `joints`: x of its couplings.
export function shafting(g, v, x0, x1, joints = [], {collars = null, radius = 0, z: given} = {}) {
  const xm = (x0 + x1) / 2, [x, y, zl] = lineAt(v, xm), z = given ?? zl, k = Math.hypot(v.to[0] - v.from[0], v.to[1] - v.from[1], v.to[2] - v.from[2]) / (v.to[0] - v.from[0]), own = q => +((q - xm) * k).toFixed(3);
  return g.put('prop/main-shafting', x, y, z, Math.atan2(v.to[1] - v.from[1], v.to[0] - v.from[0]), {with: {line: v.s > 0 ? 'port' : v.s < 0 ? 'starboard' : 'centre', long: +((x1 - x0) * k).toFixed(3), joints: joints.map(own).join(' '), collars: collars === null ? 0 : own(collars), radius}});
}

// Everything that moves of one engine, set down in its frame.
export function moving(g, side, what) {
  if (what === 'shaft') { g.put('prop/main-engine-shaft', 0, 0, ZS, 0, {with: {side}}); return; }
  if (what === 'gear') CYL.forEach((c, cyl) => g.put('prop/main-engine-crank', c.u, 0, ZS, 0, {with: {side, cyl}}));
  if (what === 'valves') { CHEST.forEach((c, chest) => g.put('prop/main-engine-valve', c.u, 0, ZS, 0, {with: {side, chest}})); g.put('prop/main-engine-reverser', BROWN.u, 0, ZS, 0, {with: {side}}); }
}
