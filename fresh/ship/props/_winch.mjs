// The electric deck winches of the Sunderland Forge & Engineering Co.: four of 3 tons
// for the cargo and four of 15 cwt for the boats (The Shipbuilder 1911, p0314).
// One drawing for both; winch-cargo and winch-boat give the sizes.
//
// Axes: x out of the side with the foot brake, y from the whipping drums to the
// motor (to the right of who stands at the brake), z up from the deck.
//
// What drives what: motor > coupling > brake wheel > worm > wheel > drum shaft, a
// whipping drum on each end. Fig. 130 shows the train from outside, the text says
// "worm gearing ... of very substantial construction" and closed in oil. Not seen
// and so inferred: the number of teeth, the turns of the motor, how the brake's
// levers are joined, everything inside the cases.
//
// The sizes were read from Fig. 130 by a camera fitted on 58 readings, 6.9 of 3000
// dots off in the mean (out/winches/fit130.py), at 1.85 m of bed, the length of the
// boat winch on the plan. The 3-ton winch: plan for length and breadth, Olympic's
// winch 6 in H1536 for drums, pedestals and height (out/winches/fit1536.py).
import {place, add, sub, mul, unit, cross, mix} from '../core.mjs';
import {works} from '../works.mjs';
import {round} from './_engine-letters.mjs';

export const TAU = 2 * Math.PI, RAD = Math.PI / 180, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const PAINT = 'store/black-paint', STEEL = 'store/iron-oily', BRIGHT = 'store/steel-oiled', OIL = 'store/iron-oily', IRON = 'store/black-paint', /* forgings under oil and castings under paint: Rau and Olympic's boat deck show no pale metal but shafts and rims */ BRASS = 'store/brass-polished';
export const FORM = {
  near: {arc: 48, small: 14, tiny: 8, bolts: true, teeth: true, bevel: .006, form: 'near'},
  plain: {arc: 24, small: 10, tiny: 6, bolts: false, teeth: false, bevel: 0, form: 'plain'},
  far: {arc: 12, small: 6, tiny: 4, bolts: false, teeth: false, bevel: 0, form: 'far'},
};
export const SPEED = 100 * .3048 / 60; // the rope, at full load

// --- helpers: also for winch-steam ---------------------------------------------------
// What is drawn upright stands on p along z.
export const onto = (g, p, z, draw, x) => { const Z = unit(z), X = unit(cross(x ?? (Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1]), Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, draw); };
export const rod = (g, p, q, r, n = 10) => onto(g, p, sub(q, p), () => { const l = Math.hypot(...sub(q, p)), c = Math.min(r * .15, l * .2); g.turn([[.0005, 0], [r - c, 0], [r, c], [r, l - c], [r - c, l], [.0005, l]], n); });
export const ring = (g, p, z, profile, n) => onto(g, p, z, () => g.turn(profile, n));
export const hex = (g, p, out, r = .014, stud = 0) => onto(g, p, out, () => { g.turn([[r * 1.25, 0], [r * 1.25, r * .2], [r, r * .2], [r, r], [r * .8, r * 1.15], [.0005, r * 1.15]], 6, {crease: 20}); if (stud) g.turn([[r * .5, r], [r * .5, r + stud], [.0005, r + stud]], 6); });
// An outline standing across `axis` from a to b. In (y, z) for x, (x, z) for y, (x, y) for z.
export function slab(g, axis, outline, a, b, {bevel = 0} = {}) {
  const lo = Math.min(a, b), hi = Math.max(a, b), area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), R = area < 0 ? [...outline].reverse() : outline;
  const at = axis === 'x' ? ([u, v], h) => [h, u, v] : axis === 'y' ? ([u, v], h) => [u, h, v] : ([u, v], h) => [u, v, h], up = axis !== 'y';
  g.fill(R, p => at(p, hi), {step: 3, flip: !up}); g.fill(R, p => at(p, lo), {step: 3, flip: up});
  const n = R.length, sharp = R.flatMap((p, i) => { const a = R[(i + n - 1) % n], b = R[(i + 1) % n], c = Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])); return Math.abs(c) > .6 ? [i] : []; });
  g.loft((up ? [lo, hi] : [hi, lo]).map(h => R.map(p => at(p, h))), {closeU: true, creaseCol: sharp}); void bevel;
}
export const arc = (c, r, a, b, n) => range(a, b, n).map(t => [c[0] + r * Math.cos(t * RAD), c[1] + r * Math.sin(t * RAD)]);
// A band of even thickness along a line: its two edges make the outline.
export const band = (line, t) => { const n = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; }); return [...line.map((p, i) => [p[0] + n[i][0], p[1] + n[i][1]]), ...line.map((p, i) => [p[0] - n[i][0], p[1] - n[i][1]]).reverse()]; };
// Part of a round shell standing on end, both its faces and its edges.
export const shell = (g, c, r, t, a0, a1, z0, z1, n) => slab(g, 'z', [...arc(c, r, a0, a1, n), ...arc(c, r - t, a1, a0, n)], z0, z1);
export const spring = (g, c, z0, z1, r, wire, turns, F) => { if (!F.bolts) return ring(g, [c[0], c[1], z0], [0, 0, 1], [[r * .8, 0], [r, 0], [r, z1 - z0], [r * .8, z1 - z0]], F.small); const n = turns * 12; g.tube(range(0, n, n).map(i => [c[0] + r * Math.cos(i / 12 * TAU), c[1] + r * Math.sin(i / 12 * TAU), mix(z0 + wire, z1 - wire, i / n)]), wire, 5, {caps: true}); };

// A whipping drum from its inner flange (h 0) to its outer (h `long`), hollow, on four arms
// and a hub keyed to the shaft. Drawn along +x from p; `s` -1 looks the other way.
// `worn`: what rope has rubbed to bare steel, as the photograph of that machine shows it: 'all'
// (Rau: outside and lips as pale as the deck), 'lips' (H1536: dark, only the edges pale), or nothing.
export const WORN = 'store/steel-worn';
export function drum(g, p, s, {inner, outer, waist, long, hub, hubTo, t = .026, arms = 4, lip = .012, worn}, F, turn = 45) {
  onto(g, p, [s, 0, 0], () => {
    const n = F.form === 'far' ? 4 : F.form === 'near' ? 12 : 7, flare = h => { const u = h / long, w = Math.abs(2 * u - 1) ** 2.4; return waist + ((u < .5 ? inner : outer) - waist) * w; };
    const out = range(lip * 2, long - lip * 2, n).map(h => [flare(h), h]), ins = [...range(long - lip * 2, lip * 2, n)].map(h => [flare(h) - t * (1 + .5 * Math.abs(2 * h / long - 1)), h]);
    const lipA = [[inner - lip, 0], [inner, lip], out[0]], lipB = [out.at(-1), [outer, long - lip], [outer - lip, long]], within = [lipB[2], [ins[0][0], long], ...ins, [ins.at(-1)[0], 0], lipA[0]];
    if (!worn) g.turn([...within.slice(-2), ...lipA.slice(1, 2), ...out, ...lipB.slice(1), ...within.slice(1, -1)], F.arc);
    else { g.turn(within, F.arc); g.mat(WORN); if (worn === 'all') g.turn([...lipA.slice(0, 2), ...out, ...lipB.slice(1)], F.arc); else { g.turn(lipA, F.arc); g.turn(lipB, F.arc); g.mat(PAINT); g.turn(out, F.arc); } g.mat(PAINT); }
    // Arms and hub.
    g.turn([[.03, .04], [hub * .92, .04], [hub, .05], [hub, hubTo - .012], [hub * .9, hubTo], [.03, hubTo]], F.small * 2);
    if (F.form !== 'far') for (let i = 0; i < arms; i++) g.at(place(0, 0, 0, turn * RAD + i / arms * TAU), () => { const a = long * .42, b = long * .66; g.loft([[hub * .7, .030], [waist - t * .6, .022]].map(([r, w]) => [[r, -w, a], [r, w, a], [r, w * .55, b], [r, -w * .55, b]]), {closeU: true, creaseCol: [0, 1, 2, 3]}); });
  }, [0, 0, 1]);
}

// --- sizes -----------------------------------------------------------------------------
// y counted from the drum end of the bed, as in the fit. What lies right of the coupling
// is drawn once, in the metres of the boat winch, and set down larger for 3 tons: `k`.
const BASE = {coupling: .757, zs: .4954};
export const SIZES = {
  boat: {
    L: 1.85, wide: .80, h1: .337, step: .688, yd: .368, zd: .905, zs: .4954, k: 1, coupling: .757, end: -.128,
    drum: {at: .2945, long: .3825, inner: .287, outer: .256, waist: .205, hub: .0775, hubTo: .245}, shaft: .039, shaftEnd: .554, caseR: .425, caseX: .078,
    teeth: 46, module: .0145, worm: .0761, starts: 2, load: 762,
  },
  cargo: {
    // Drum shaft .65 from the forward end, as the plan has it: .1 more than Fig. 130 would give.
    L: 2.28, wide: 1.06, h1: .415, step: 1.02, yd: .65, zd: .97, zs: .56, k: 1.08, coupling: 1.10, end: .10,
    drum: {at: .43, long: .56, inner: .39, outer: .39, waist: .29, hub: .095, hubTo: .40, arms: 6, worn: 'lips'}, shaft: .052, shaftEnd: .87, caseR: .445, caseX: .115,
    pedestal: [.255, .405], teeth: 50, module: .0135, worm: .0725, starts: 2, load: 3048,
  },
};
// From the metres of the boat winch, right of the coupling, to the object.
const spot = (q, m) => { const o = q.L / 2, f = ([x, y, z]) => [m * q.k * x, q.coupling + q.k * (y - BASE.coupling) - o, q.zs + q.k * (z - BASE.zs)]; f.frame = {X: [m * q.k, 0, 0], Y: [0, q.k, 0], Z: [0, 0, q.k], o: f([0, 0, 0]), flip: m < 0}; return f; };

// Where the cable comes to the tube beside the motor, inside the hollow bed, and the part of
// the bed under which it may come up through the deck: x from, to, y from, to.
export const elAt = (size, hand = 1) => { const q = SIZES[size], [x, y] = spot(q, hand)([-.255, 1.835, 0]); return [+x.toFixed(4), +y.toFixed(4), .08]; };
export const pit = size => { const q = SIZES[size], w = q.wide / 2 - .10; return [-w, w, q.step - q.L / 2 - .3, q.L / 2 - .10]; };

// The brake and its levers, in those metres. The hub of the bent lever stands on the
// upper arm: pulled down on its right it draws the lower arm up and the upper one down.
const B = {
  wheel: .235, y: [.838, .985], arm: [.862, .962], ya: .872, xs: .33, pivot: [-.315, .075], boss: .205,
  hub: [.33, 1.044, .862], left: [.33, .872, .866], fork: [.36, 1.097, .756], core: [.33, 1.090, .866],
  foot: [.405, .765, .2374], rodY: 1.097, tube: [.415, 1.53], cut: [.30, 1.655, .85],
};
const OPEN = .004; // how far each arm moves at the spring bolt when the magnet lifts
const lift = (() => { const long = B.xs - B.pivot[0], arm = B.hub[1] - B.left[1], theta = 2 * OPEN / arm; return {arm: OPEN / long / RAD, crank: theta / RAD, core: OPEN + (B.core[1] - B.hub[1]) * theta}; })();
const PRESS = 3.2; // degrees of the foot lever, to the end of the slot

export function drive(size, {hand = 1} = {}) {
  const q = SIZES[size], o = q.L / 2, m = hand, P = spot(q, m), k = q.k, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, m, 0];
  const ratio = q.teeth / q.starts, metres = 8, turns = metres / q.drum.waist / TAU * ratio, secs = metres / SPEED;
  const up = lift.core * k, foot = B.foot, footPin = [foot[0], B.rodY, foot[2]], push = PRESS;
  const parts = {
    motor: {turn: [0, 1, 0], at: [0, 0, q.zs]},
    drums: {turn: X, at: [0, q.yd - o, q.zd]},
    load: {slide: [0, 0, 1], hidden: true}, // the rope hauled in: it goes at the speed of the waist of the drum
    core: {slide: Z},
    'arm-up': {turn: Y, at: P([B.pivot[0], .9, BASE.zs + B.pivot[1]])},
    'arm-low': {turn: Y, at: P([B.pivot[0], .9, BASE.zs - B.pivot[1]])},
    crank: {turn: X, at: P(B.hub), on: 'arm-up'},
    bolt: {slide: Z},
    'spring-up': {stretch: Z, at: P([B.xs, B.ya, .528]), length: .142 * k},
    'spring-low': {stretch: Z, at: P([B.xs, B.ya, .458]), length: .125 * k},
    pedal: {turn: X, at: P(foot)},
    'foot-rod': {slide: Z},
    return: {stretch: Z, at: P([B.tube[0], B.tube[1], .145]), length: .064 * k},
    cut: {turn: X, at: P(B.cut)},
    interlock: {rod: [['pedal', P([.375, 1.90, .262])], ['cut', P([.33, 1.765, .85])]]},
    handle: {turn: Y, at: P([.13, 1.88, .96])},
  };
  const links = [
    {name: 'worm', worm: ['motor', 'drums'], teeth: q.teeth, module: q.module, radius: q.worm, starts: q.starts, width: .085},
    {name: 'haul', rope: ['drums', 'load'], radius: q.drum.waist, winds: 1},
    // Current in the coil lifts the core; springs then carry the arms apart. Core down: brake on.
    {name: 'arm-up lifts', cam: ['core', 'arm-up'], law: [[0, 0], [up, -lift.arm]]},
    {name: 'arm-low falls', cam: ['core', 'arm-low'], law: [[0, 0], [up, lift.arm]]},
    {name: 'crank leans', cam: ['core', 'crank'], law: [[0, 0], [up, lift.crank]]},
    {name: 'bolt sinks', cam: ['core', 'bolt'], law: [[0, 0], [up, -OPEN * k]]},
    {name: 'upper spring', cam: ['core', 'spring-up'], law: [[0, 0], [up, OPEN * k]]},
    {name: 'lower spring', cam: ['core', 'spring-low'], law: [[0, 0], [up, OPEN * k]]},
    {name: 'foot pulls', lever: ['pedal', 'foot-rod'], pin: P(footPin)},
    {name: 'returned', cam: ['pedal', 'return'], law: range(-push, 0, 8).map(a => [a, -(Math.sin(-a * RAD) * (B.tube[1] - foot[1])) * k])},
    {name: 'throws off', rod: ['pedal', 'cut'], pins: [P([.375, 1.90, .262]), P([.33, 1.765, .85])]},
  ];
  // The two rods of the pair above are one: `interlock` is that rod drawn.
  const free = {core: [[0, 0], [.08, up]], handle: [[0, 0], [.08, 14], [.6, 55]]};
  return works({
    driver: {part: 'motor', unit: 'turns', from: 0, to: turns, rest: 0, secs, also: free, mains: true, by: `its motor, ${(ratio * SPEED / q.drum.waist / TAU * 60).toFixed(0)} turns a minute; rope at 100 feet a minute`},
    parts, links,
    drives: {brake: {part: 'pedal', unit: 'degrees', from: 0, to: -push, rest: 0, after: 'main', secs: .8, also: {core: [[0, up], [.35, up], [.6, 0]], handle: [[0, 55], [.35, 0]]}, by: 'a foot on the lever: it throws the controller off, the magnet lets its core fall, and the foot holds the brake on by hand'}},
    touch: [
      ['motor', 'frame', 'its bearings and glands'], ['drums', 'frame', 'its bearings and the stuffing of the case'],
      ['arm-up', 'motor', 'the lining on the brake wheel', {at: P([0, .912, BASE.zs + B.wheel]), r: .3 * k}], ['arm-low', 'motor', 'the lining on the brake wheel', {at: P([0, .912, BASE.zs - B.wheel]), r: .3 * k}],
      ['arm-up', 'frame', 'its pin'], ['arm-low', 'frame', 'its pin'], ['crank', 'arm-up', 'its pin'], ['crank', 'bolt', 'the head of the bolt hangs in it'], ['crank', 'core', 'pinned to the core'], ['core', 'frame', 'guided in the magnet'],
      ['bolt', 'arm-up', 'passes through its eye'], ['bolt', 'arm-low', 'its nut draws the arm up'], ['bolt', 'frame', 'guided in the fork'], ['bolt', 'spring-up', 'runs inside'], ['bolt', 'spring-low', 'runs inside'],
      ['spring-up', 'arm-up', 'presses under the eye'], ['spring-up', 'frame', 'stands on the fork'], ['spring-low', 'arm-low', 'presses on the eye'], ['spring-low', 'frame', 'under the fork'],
      ['pedal', 'frame', 'its pin, and the guide it goes through'], ['pedal', 'foot-rod', 'pin'], ['foot-rod', 'crank', 'the slot about the pin'], ['pedal', 'return', 'rests on it'], ['return', 'frame', 'stands in the guide'],
      ['interlock', 'pedal', 'ball joint'], ['interlock', 'cut', 'ball joint'], ['interlock', 'frame', 'through the slot in the box'], ['cut', 'frame', 'its spindle'], ['handle', 'frame', 'its spindle'], ['foot-rod', 'frame', 'guided by a clip on the magnet'],
    ],
  });
}

// --- drawing -----------------------------------------------------------------------------
export function draw(g, p, size, W) {
  const q = SIZES[size], F = FORM[p.with.form] ?? FORM.plain, far = F.form === 'far', o = q.L / 2, m = p.with.hand ?? 1, P = spot(q, m);
  if (far) return outline(g, p, q, o, P);
  bed(g, q, F, o, m);
  gearcase(g, q, F, o, m);
  p.move('drums', () => drums(g, q, F, o, W));
  p.move('motor', () => spindle(g, q, F, o, W, P));
  g.at(P.frame, () => { standing(g, q, F); });
  const local = (n, f) => p.move(n, () => g.at(P.frame, f));
  levers(g, F, local, far);
}

// From 34 m and farther: the masses that make its outline, in the same places.
export function farDrum(g, p, along, {inner, outer, waist, long, worn}) { if (worn === 'all') g.mat(WORN); onto(g, p, along, () => g.turn([[.0005, .02], [inner, 0], [mix(waist, inner, .3), long * .18], [waist, long * .42], [waist, long * .60], [mix(waist, outer, .3), long * .84], [outer, long], [waist * .8, long * .97], [.05, long * .72]], 12)); }
function outline(g, p, q, o, P) {
  const w = q.wide / 2, y = q.yd - o, low = q.zs - q.k * (BASE.zs - .133), X = q.caseX, R = q.caseR, C = {skip: '-z'};
  g.mat(PAINT); g.box([-w, -o, 0], [w, q.step - o, q.h1], C); g.box([-w, q.step - o, 0], [w, o, low], C);
  ring(g, [-X, y, q.zd], [1, 0, 0], [[.0005, 0], [R - .02, 0], [R, .02], [R, 2 * X - .02], [R - .02, 2 * X], [.0005, 2 * X]], 14);
  g.box([-X - .05, y - .235 * q.k, q.h1], [X + .05, y + .30 * q.k, q.zs + .10], C); rod(g, [0, y, q.zs], [0, q.coupling - o, q.zs], .09 * q.k, 8);
  if (q.pedestal) for (const s of [1, -1]) g.box([Math.min(s * q.pedestal[0], s * q.pedestal[1]), y - .12, q.h1], [Math.max(s * q.pedestal[0], s * q.pedestal[1]), y + .12, q.zd + .09], C);
  p.move('drums', () => { g.mat(BRIGHT); rod(g, [-q.shaftEnd, y, q.zd], [q.shaftEnd, y, q.zd], q.shaft, 6); g.mat(PAINT); for (const s of [1, -1]) farDrum(g, [s * q.drum.at, y, q.zd], [s, 0, 0], q.drum); });
  g.at(P.frame, () => {
    const zs = BASE.zs; g.mat(PAINT);
    ring(g, [0, 1.262, zs], [0, 1, 0], [[.0005, 0], [.245, 0], [.306, .02], [.284, .06], [.284, .25], [.24, .60], [.12, .665], [.0005, .668]], 12); g.box([-.30, 1.31, .133], [.30, 1.80, zs - .1], C);
    g.box([-.112, 1.203, .80], [.334, 1.882, .97], {}); slab(g, 'y', [[-.112, .97], [.334, .97], [.29, 1.04], [.11, 1.083], [-.07, 1.04]], 1.203, 1.882); g.box([-.12, 1.215, .133], [-.08, 1.227, .82], {});
    g.box([.215, 1.008, .133], [.30, 1.092, .69], C); g.box([-.39, B.arm[0], .133], [-.283, B.arm[1], zs + .11], C); g.box([.30, 1.46, .12], [.48, 1.60, .50], C);
  });
  // Each moving part as one bar, where it lies.
  const zs = BASE.zs, z = B.foot[2], bar = (n, a, b, mat = PAINT) => p.move(n, () => g.at(P.frame, () => { g.mat(mat); g.box(a, b, {}); })), at = (n, [x, y], a, b, r) => bar(n, [x - r, y - r, a], [x + r, y + r, b]);
  p.move('motor', () => g.at(P.frame, () => { g.mat(PAINT); ring(g, [0, B.y[0], zs], [0, 1, 0], [[.0005, .03], [B.wheel, 0], [B.wheel, B.y[1] - B.y[0]], [.0005, .11]], 12); }));
  bar('arm-up', [B.pivot[0], B.arm[0], zs + .245], [B.xs, B.arm[1], zs + .29]); bar('arm-low', [B.pivot[0], B.arm[0], zs - .29], [B.xs, B.arm[1], zs - .245]);
  bar('crank', [B.hub[0] - .05, B.left[1], B.hub[2] - .02], [B.hub[0] - .02, B.fork[1], B.hub[2] + .02]); at('core', B.core, .66, B.core[2], .012); at('bolt', [B.xs, B.ya], .26, B.left[2], .012); at('spring-up', [B.xs, B.ya], .528, .670, .034); at('spring-low', [B.xs, B.ya], .333, .458, .034);
  bar('pedal', [B.foot[0] - .009, B.foot[1], z - .03], [B.foot[0] + .009, 1.97, z + .03]); at('foot-rod', [.352, B.rodY], z + .05, B.fork[2], .0125); at('return', B.tube, .145, .209, .034); at('interlock', [.352, 1.83], .28, .85, .008);
  bar('cut', [B.cut[0] - .10, B.cut[1] - .012, B.cut[2] - .012], [B.cut[0] + .016, B.cut[1] + .012, B.cut[2] + .012]); bar('handle', [.12, 1.883, .90], [.14, 1.91, 1.05], BRASS);
}

// Cast bed in two heights, open below, with a cover plate over the pit under the gear.
function bed(g, q, F, o, m) {
  const w = q.wide / 2, y0 = -o, y1 = o, s = q.step - o, low = q.zs - q.k * (BASE.zs - .133), lip = .045, e = .028;
  g.mat(PAINT);
  // Foot flange, walls drawn in a little to the top.
  g.box([-w - .012, y0 - .012, 0], [w + .012, y1 + .012, lip], {bevel: F.bevel, skip: '-z'});
  const row = (z, d, a, b) => [[-w + d, a + d, z], [w - d, a + d, z], [w - d, b - d, z], [-w + d, b - d, z]];
  const block = (a, b, z) => { const c = Math.min(.018, z * .1); g.loft([row(lip, 0, a, b), row(z - c, e, a, b), row(z, e + c, a, b)], {closeU: true, creaseCol: [0, 1, 2, 3], creaseRow: [1]}); g.quad([-w + e + c, a + e + c, z], [2 * (w - e - c), 0, 0], [0, b - a - 2 * (e + c), 0], {step: 3}); };
  block(y0, s + .03, q.h1); block(s - .06, y1, low);
  if (F.form === 'far') return;
  // Cover plates on both long sides, their bolts, and the bolts that hold the bed to the deck.
  for (const k of [1, -1]) {
    const x = z => k * (w - e * (z - lip) / (q.h1 - lip) + .002), a = y0 + .10, b = s - .06, z0 = lip + .025, z1 = q.h1 - .035;
    const r = d => [[x(z0) + k * d, a, z0], [x(z0) + k * d, b, z0], [x(z1) + k * d, b, z1], [x(z1) + k * d, a, z1]], hi = r(.010), lo = r(-.001);
    g.loft([lo, hi], {closeU: true, flip: k < 0, creaseCol: [0, 1, 2, 3]}); g.quad(k > 0 ? hi[0] : hi[1], sub(k > 0 ? hi[1] : hi[0], k > 0 ? hi[0] : hi[1]), sub(hi[3], hi[0]), {step: 3});
    if (F.bolts) { for (const z of [z0 + .022, z1 - .022]) for (const y of range(a + .022, b - .022, 3)) hex(g, [x(z) + k * .010, y, z], [k, 0, 0], .012); for (const y of [a + .022, b - .022]) hex(g, [x((z0 + z1) / 2) + k * .010, y, (z0 + z1) / 2], [k, 0, 0], .012); }
    // Lugs on the foot with the holding-down bolts, through the deck planks into the steel.
    for (const y of [y0 + .16, s - .05, mix(s, y1, .5), y1 - .14]) { g.box([k * (w + .005), y - .055, 0], [k * (w + .085), y + .055, .028], {bevel: F.bevel, skip: '-z'}); if (F.bolts) hex(g, [k * (w + .045), y, .028], [0, 0, 1], .020, .018); }
  }
  void m;
}

// Case of the worm wheel, in halves on the line of the shaft, its foot, the glands of the
// worm shaft, and for 3 tons the two pedestals outside it.
function gearcase(g, q, F, o, m) {
  const {yd, zd, zs, h1, caseR: R, caseX: X} = q, y = yd - o, X2 = 2 * X, k = q.k;
  g.mat(PAINT);
  const boss = q.pedestal ? .11 : .10, stand = q.pedestal ? .05 : .11;
  ring(g, [-X, y, zd], [1, 0, 0], [[q.shaft, -stand], [boss - .02, -stand], [boss, -stand + .012], [boss + .01, -.006], [boss + .03, 0], [R - .024, 0], [R - .006, .007], [R, .024], [R, X2 - .024], [R - .006, X2 - .007], [R - .024, X2], [boss + .03, X2], [boss + .01, X2 + .006], [boss, X2 + stand - .012], [boss - .02, X2 + stand], [q.shaft, X2 + stand]], F.arc);
  // Foot: out of the case, spreading to its flange on the bed.
  const f = .24 + (k - 1) * .25, a = y - .235 * k, b = y + .30 * k, T = h1 + .028;
  const row = ([z, x, c, d]) => [[-x, c, z], [x, c, z], [x, d, z], [-x, d, z]];
  g.box([-f, a - .02, h1], [f, b + .02, T], {bevel: F.bevel, skip: '-z'});
  g.loft([[T, f - .06, a + .03, b - .03], [zs - .03, X + .055, a + .06, b - .07], [zs + .10, X + .02, a + .02, b - .05], [zd - .20, X - .006, y - .28 * k, y + .27 * k]].map(row), {closeU: true, creaseCol: [0, 1, 2, 3]});
  // Tubes round the ends of the worm shaft; the far end is closed by a cap, the other has a gland.
  const inn = y - .23 * k, cap = q.end - o, out = q.coupling - .03 - o;
  ring(g, [0, inn + .06, zs], [0, -1, 0], [[.10 * k, 0], [.088 * k, .06], [.085 * k, .15 * k], [.097 * k, .155 * k], [.097 * k, .178 * k], [.080 * k, .182 * k], [.080 * k, inn + .06 - cap - .035], [.066 * k, inn + .06 - cap - .03], [.066 * k, inn + .06 - cap - .006], [.058 * k, inn + .06 - cap], [.0005, inn + .06 - cap]], F.small * 2);
  ring(g, [0, b - .12, zs], [0, 1, 0], [[.10 * k, 0], [.088 * k, .06], [.088 * k, out - b + .075], [.104 * k, out - b + .08], [.104 * k, out - b + .10], [.07 * k, out - b + .102], [.07 * k, out - b + .12], [.030 * k, out - b + .12]], F.small * 2);
  if (F.form === 'far') return pedestals(g, q, F, o);
  // Ribs down both faces of the foot.
  for (const s of [1, -1]) for (const [y0, y1] of [[a + .035, y - .20 * k], [b - .035, y + .235 * k]]) g.loft([[T, f - .035, y0], [zs, X + .06, mix(y0, y1, .45)], [zd - .24, X + .004, y1]].map(([z, x, c]) => [[0, c - .016, z], [s * x, c - .016, z], [s * x, c + .016, z], [0, c + .016, z]]), {closeU: true, flip: s < 0, creaseCol: [0, 1, 2, 3]});
  // Joint: a thick flange along the middle, with lugs and bolts at both ends.
  for (const s of [1, -1]) {
    g.box([-X - .012, s * (R - .06) + y, zd - .030], [X + .012, s * (R + .022) + y, zd + .034], {bevel: F.bevel});
    for (const u of [1, -1]) { g.box([u * X, y + s * (boss + .03), zd - .028], [u * (X + .013), y + s * (R - .02), zd + .032], {bevel: F.bevel && .003});
      ring(g, [u * (X + .010), y + s * (R - .045), zd - .045], [0, 0, 1], [[.0005, 0], [.024, 0], [.024, .100], [.0005, .100]], F.small); if (F.bolts) { hex(g, [u * (X + .010), y + s * (R - .045), zd + .055], [0, 0, 1], .017, .010); hex(g, [u * (X + .010), y + s * (R - .045), zd - .045], [0, 0, -1], .017, .008); } }
  }
  if (F.bolts) {
    // Joint line and the lugs round the upper half that hold the two cheeks together.
    for (const t of [32, 57, 91, 125, 148]) onto(g, [0, y + R * Math.cos(t * RAD), zd + R * Math.sin(t * RAD)], [0, Math.cos(t * RAD), Math.sin(t * RAD)], () => { for (const s of [1, -1]) g.at(place(0, 0, 0), () => { g.box([-.028, s * X - s * .040, -.012], [.028, s * X, .022], {bevel: .006}); }); }, [1, 0, 0]);
    for (const t of [32, 57, 91, 125, 148]) for (const s of [1, -1]) hex(g, [s * X, y + (R + .006) * Math.cos(t * RAD), zd + (R + .006) * Math.sin(t * RAD)], [s, 0, 0], .012);
    // The maker's name, cast on, as far as it can be read in Fig. 130.
    for (const s of [1, -1]) g.at(place(0, y, zd, s > 0 ? 0 : Math.PI), () => round(g, 'THE SUNDERLAND FORGE AND ENGINEERING CO', 2, R - .058, .032, X + .0025, {low: false, gap: .34, weight: .13}));
    for (const s of [1, -1]) { // oil plug, and a plate whose words cannot be read
      ring(g, [s * (X + .035), y - .005, zs - .080], [s, 0, 0], [[.034, 0], [.034, .022], [.030, .026], [.018, .026], [.018, .040], [.0005, .040]], F.small);
      g.box([s * (X + .02), y - .085, zs + .045], [s * (X + .058), y + .085, zs + .125], {bevel: .004}); for (const u of [-.1, .1]) ring(g, [s * (X + .034), y + u, zs + .085], [s, 0, 0], [[.013, 0], [.013, .010], [.0005, .012]], F.tiny);
    }
    for (const x of [-f + .05, f - .05]) for (const v of [a + .01, b - .01, y + .03]) hex(g, [x, v, T], [0, 0, 1], .018, .014);
    // Filler with its screwed cap on the crown.
    ring(g, [0, y + .06, zd + R - .008], [0, 0, 1], [[.034, 0], [.034, .02], [.026, .026], [.026, .042], [.0005, .042]], F.small);
    for (const t of range(0, 300, 5)) hex(g, [.087 * k * Math.cos(t * RAD), out + .0 + .0, zs + .087 * k * Math.sin(t * RAD)], [0, 1, 0], .009);
  }
  pedestals(g, q, F, o); void m;
}

// Two standards with split bearings, between case and drums: H1536. The 15-cwt winch has none.
function pedestals(g, q, F, o) {
  if (!q.pedestal) return;
  const [x0, x1] = q.pedestal, y = q.yd - o, z = q.zd, h = q.h1, w = .085;
  for (const s of [1, -1]) {
    const a = s * x0, b = s * x1; g.mat(PAINT);
    slab(g, 'x', [[y - .19, h], [y + .19, h], [y + .19, h + .03], [y + w + .03, h + .05], [y + w, z - .02], [y - w, z - .02], [y - w - .03, h + .05], [y - .19, h + .03]], a + s * .012, b - s * .012);
    if (F.form === 'far') { slab(g, 'x', arc([y, z], .085, 0, 180, 5), a, b); continue; }
    g.box([a, y - .115, z - .040], [b, y + .115, z - .003], {bevel: F.bevel}); // seat
    slab(g, 'x', [[y - .115, z + .003], [y + .115, z + .003], [y + .115, z + .030], ...arc([y, z], .088, 20, 160, F.small), [y - .115, z + .030]], a + s * .008, b - s * .008); // cap
    g.mat('store/gunmetal'); ring(g, [a - s * .004, y, z], [s, 0, 0], [[q.shaft, 0], [.070, 0], [.070, .008 + Math.abs(b - a)], [q.shaft, .008 + Math.abs(b - a)]], F.small * 2);
    g.mat(PAINT);
    if (F.bolts) { for (const u of [-.098, .098]) for (const x of [mix(a, b, .27), mix(a, b, .73)]) hex(g, [x, y + u, z + .030], [0, 0, 1], .016, .026);
      for (const u of [-.155, .155]) for (const x of [mix(a, b, .3), mix(a, b, .7)]) hex(g, [x, y + u, h + .032], [0, 0, 1], .015, .010);
      g.mat(BRASS); ring(g, [(a + b) / 2, y, z + .086], [0, 0, 1], [[.010, 0], [.010, .012], [.022, .016], [.022, .045], [.018, .050], [.0005, .050]], F.small); g.mat(PAINT); }
  }
}

// The slow shaft: worm wheel in the case, a whipping drum on each end.
function drums(g, q, F, o, W) {
  const y = q.yd - o, D = q.drum, e = q.shaftEnd;
  g.mat(BRIGHT); rod(g, [-e, y, q.zd], [e, y, q.zd], q.shaft, F.small * 2);
  // Painted cast iron. How far the rope has bared it differs: `worn` of the drum.
  g.mat(PAINT);
  for (const s of [1, -1]) {
    drum(g, [s * D.at, y, q.zd], s, D, F);
    if (F.bolts) { g.mat(STEEL); g.box([s * (D.at + D.hubTo - .06), y - .010, q.zd + q.shaft - .012], [s * (D.at + D.hubTo + .012), y + .010, q.zd + q.shaft + .010], {}); g.mat(PAINT); }
  }
  if (F.teeth && W) {
    g.mat('store/gunmetal'); const t = W.teeth(g, 'drums', {width: .085, rim: .02}); g.mat(IRON);
    const r = t.inner ?? q.teeth * q.module / 2 - .04; ring(g, [-.0425, y, q.zd], [1, 0, 0], [[q.shaft, -.01], [.085, -.01], [.09, .0], [.095, .030], [r - .03, .030], [r - .015, .004], [r + .002, .004], [r + .002, .081], [r - .015, .081], [r - .03, .055], [.095, .055], [.09, .085], [.085, .095], [q.shaft, .095]], F.arc);
  }
}

// The fast shaft: worm, coupling, brake wheel, and the end that goes into the motor.
function spindle(g, q, F, o, W, P) {
  const z = q.zs, y = v => P([0, v, 0])[1], k = q.k, S = F.small * 2;
  g.mat(BRIGHT); rod(g, [0, q.end - o + .03, z], [0, q.yd - o - .16, z], .032 * k, S); rod(g, [0, q.yd - o + .16, z], [0, y(1.285), z], .034 * k, S);
  if (F.teeth && W) { g.mat(OIL); W.teeth(g, 'motor', {long: .32}); }
  g.at(P.frame, () => {
    const c = [0, 0, BASE.zs], at = v => [0, v, c[2]];
    // Half coupling on the worm shaft, its bolts, and the web of the brake wheel.
    g.mat(PAINT); ring(g, at(.772), [0, 1, 0], [[.033, 0], [.066, 0], [.070, .004], [.070, .066], [.033, .066]], S);
    ring(g, at(.838), [0, 1, 0], [[.033, 0], [.118, 0], [.122, .004], [.122, .024], [.033, .024]], F.arc);
    ring(g, at(.862), [0, 1, 0], [[.033, 0], [.118, 0], [.118, .022], [.080, .026], [.075, .075], [.033, .075]], F.arc);
    g.mat(BRIGHT); const [a, b] = B.y; ring(g, at(a), [0, 1, 0], [[B.wheel - .008, 0], [B.wheel - .003, 0], [B.wheel, .003], [B.wheel, b - a - .003], [B.wheel - .003, b - a], [B.wheel - .008, b - a]], F.arc); // only the rubbed rim is bright
    g.mat(PAINT); ring(g, at(a), [0, 1, 0], [[B.wheel - .008, b - a], [.212, b - a], [.206, .052], [.110, .052], [.110, .030], [.206, .030], [.212, 0], [B.wheel - .008, 0]], F.arc);
    g.mat(PAINT);
    if (F.bolts) for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, x = .096 * Math.cos(t), v = .096 * Math.sin(t); hex(g, [x, .838, c[2] + v], [0, -1, 0], .013, .006); hex(g, [x, .884, c[2] + v], [0, 1, 0], .013, .010); }
    // Second coupling, before the motor.
    ring(g, at(1.128), [0, 1, 0], [[.034, 0], [.052, 0], [.056, .004], [.056, .028], [.088, .030], [.090, .034], [.090, .066], [.056, .068], [.056, .098], [.034, .098]], S);
    if (F.bolts) for (let i = 0; i < 4; i++) { const t = (i + .5) / 4 * TAU; hex(g, [.073 * Math.cos(t), 1.158, c[2] + .073 * Math.sin(t)], [0, -1, 0], .010); hex(g, [.073 * Math.cos(t), 1.194, c[2] + .073 * Math.sin(t)], [0, 1, 0], .010); }
  });
}

// All that stands still right of the coupling: brake frame, magnet, motor, controller.
function standing(g, q, F) {
  const zs = BASE.zs, floor = .133, S = F.small, far = F.form === 'far', E = F.bevel;
  g.mat(PAINT);
  // --- motor: a round yoke split on the line of the shaft, end shields, feet
  ring(g, [0, 1.262, zs], [0, 1, 0], [[.036, -.030], [.075, -.030], [.085, -.018], [.10, .0], [.245, .0], [.262, .006], [.300, .008], [.306, .014], [.306, .038], [.300, .044], [.284, .046], [.284, .250], [.276, .262], [.262, .270], [.252, .55], [.240, .60], [.200, .645], [.120, .665], [.0005, .668]], F.arc);
  if (!far) {
    for (const s of [1, -1]) { // joint, feet, the covers over the brushes
      g.box([s * .270, 1.262, zs - .014], [s * .312, 1.530, zs + .014], {bevel: E && .004});
      for (const y of [1.36, 1.74]) { slab(g, 'y', [[s * .12, floor], [s * .33, floor], [s * .33, floor + .035], [s * .275, floor + .05], [s * .235, zs - .10], [s * .12, zs - .15]], y - .045, y + .045); if (F.bolts) for (const v of [-.025, .025]) hex(g, [s * .305, y + v, floor + .035], [0, 0, 1], .014, .010); }
      const x = s * .305; g.box([s * .20, 1.560, zs - .185], [x, 1.800, zs + .195], {bevel: E}); g.box([x, 1.575, zs - .165], [x + s * .008, 1.785, zs + .165], {bevel: E && .003});
      if (F.bolts) { for (const y of [1.592, 1.768]) for (const z of [zs - .14, zs + .14]) ring(g, [x + s * .008, y, z], [s, 0, 0], [[.010, 0], [.008, .006], [.0005, .007]], F.tiny); g.tube([[x + s * .006, 1.63, zs + .06], [x + s * .030, 1.63, zs + .06], [x + s * .030, 1.73, zs + .06], [x + s * .006, 1.73, zs + .06]], .006, 6);
        for (const y of [1.29, 1.50]) hex(g, [s * .291, y, zs + .014], [0, 0, 1], .010); }
    }
    if (F.bolts) { for (let i = 0; i < 10; i++) { const t = (i + .5) / 10 * TAU; hex(g, [.274 * Math.cos(t), 1.268, zs + .274 * Math.sin(t)], [0, -1, 0], .010); }
      // Lifting eye, and the drip lip over the joint.
      for (const s of [1, -1]) g.box([s * .26, 1.40, zs - .070], [s * .295, 1.50, zs - .055], {bevel: .004}); }
  }
  // --- magnet of the brake: a coil in a flat case before the motor, the shaft goes through it
  const M = {x: [-.10, .300], y: [1.008, 1.092], z: [floor, .690]};
  slab(g, 'y', [[.215, floor], [M.x[1], floor], [M.x[1], M.z[1]], [.215, M.z[1]]], ...M.y);
  g.box([-.30, M.y[0], floor], [.215, M.y[1], floor + .045], {bevel: E});
  if (!far) {
    g.box([M.x[1], M.y[0] - .006, .262], [M.x[1] + .010, M.y[1] + .006, .655], {bevel: E && .003}); g.box([.205, M.y[0] - .006, .245], [M.x[1] + .006, M.y[1] + .006, .262], {bevel: E && .003});
    if (F.bolts) for (const z of [.30, .45, .61]) for (const y of [M.y[0] - .010, M.y[1] + .010]) hex(g, [.262, y > 1.05 ? M.y[1] : M.y[0], z], [0, y > 1.05 ? 1 : -1, 0], .011);
    // Clip that guides the rod of the foot brake.
    for (const z of [.585, .345]) { g.box([M.x[1] + .008, B.rodY - .030, z - .010], [.372, B.rodY - .018, z + .010], {}); g.box([M.x[1] - .02, B.rodY - .032, z - .010], [M.x[1] + .012, B.rodY - .005, z + .010], {}); g.box([.330, B.rodY + .018, z - .010], [.372, B.rodY + .026, z + .010], {}); g.box([.330, B.rodY - .030, z - .010], [.340, B.rodY + .026, z + .010], {}); }
  }
  // --- bracket of the brake arms, and the fork in front that carries the two springs
  const [px, pz] = B.pivot, [a0, a1] = B.arm;
  for (const y of [a0 - .026, a1 + .004]) slab(g, 'y', [[px - .075, floor], [px + .075, floor], [px + .032, zs - pz], [px + .032, zs + pz], ...arc([px, zs + pz], .032, 0, 180, S), [px - .032, zs - pz]], y, y + .022);
  g.box([px - .095, a0 - .035, floor], [px + .095, a1 + .035, floor + .018], {bevel: E && .004});
  for (const z of [zs - pz, zs + pz]) rod(g, [px, a0 - .034, z], [px, a1 + .034, z], .013, F.tiny);
  if (!far) {
    const x = B.xs, y = B.ya; for (const s of [1, -1]) slab(g, 'x', [[y + s * .072, floor], [y + s * .048, floor], [y + s * .040, .455], [y, .470], [y, .528], [y + s * .014, .524], [y + s * .056, .465]], x - .011, x + .011);
    g.box([x - .035, y - .085, floor], [x + .035, y + .085, floor + .016], {bevel: E && .003});
    ring(g, [x, y, .458], [0, 0, 1], [[.014, 0], [.034, 0], [.034, .070], [.014, .070]], S);
    if (F.bolts) for (const z of [.483, .512]) hex(g, [x + .032, y, z], [1, 0, 0], .009);
  }
  // --- foot lever: its bearing, and the guide with the spring that lifts it again
  { const [x, y, z] = B.foot; g.box([.29, y - .055, floor - .05], [x - .012, y + .055, z + .045], {bevel: E}); ring(g, [x - .012, y, z], [-1, 0, 0], [[.0005, -.034], [.024, -.034], [.024, .012]], S); }
  { const c = B.tube, r = .068, t = .012, lever = [.170, .290]; g.box([.30, c[1] - .075, .105], [c[0] + .06, c[1] + .075, .122], {bevel: E && .004});
    if (far) ring(g, [...c, .12], [0, 0, 1], [[r, 0], [r, .39], [.0005, .39]], S);
    else { for (const [a, b] of [[-52, 52], [128, 232]]) shell(g, c, r, t, a, b, .118, lever[1], S); ring(g, [...c, lever[1]], [0, 0, 1], [[r - t, 0], [r, 0], [r, .18], [r + .009, .184], [r + .009, .212], [r, .216], [.0005, .220]], S * 2); g.box([.28, c[1] - .02, .33], [c[0] - r + .006, c[1] + .02, .37], {bevel: E && .003}); } }
  // --- controller with its resistance, over the motor: a box with a rounded lid that hangs over
  const C = {x: [-.10, .322], y: [1.215, 1.870], z: [.800, .955]};
  { const [x0, x1] = C.x, [y0, y1] = C.y, [z0, z1] = C.z, slot = far ? null : [[.310, 1.725], [.345, 1.80]];
    g.box([x0, y0, z0], [x1, y1, z1], {bevel: E, skip: slot ? '-z' : ''});
    if (slot) { const h = .008; g.box([x0, y0, z0], [slot[0][0] - .03, y1, z0 + h], {}); g.box([slot[0][0] - .03, y0, z0], [x1, slot[0][1], z0 + h], {}); g.box([slot[0][0] - .03, slot[1][1], z0], [x1, y1, z0 + h], {}); }
    const top = range(0, 1, far ? 4 : 10).map(u => { const x = mix(x0 - .012, x1 + .012, u), v = 2 * u - 1; return [x, z1 + .078 + .050 * (1 - Math.abs(v) ** 2.6)]; }); slab(g, 'y', [[x0 - .012, z1 - .006], [x1 + .012, z1 - .006], ...[...top].reverse()], y0 - .012, y1 + .012);
    // End plate that carries it, down in front of the motor, and brackets at the other end.
    slab(g, 'y', [[x0 - .02, z0 + .02], ...arc([0, zs], .112, 180, 0, far ? 4 : 12), [.112, floor], [x1 - .02, floor], [x1 - .02, z0 + .02]], y0, y0 + .012);
    for (const y of [y0 + .10, y1 - .16]) g.box([x0 + .03, y - .03, zs + .24], [x0 + .13, y + .03, z0 + .004], {}), g.box([x1 - .15, y - .03, zs + .20], [x1 - .05, y + .03, z0 + .004], {});
    if (!far) {
      for (const s of [1, -1]) { const y = s > 0 ? y1 + .012 : y0 - .012; ring(g, [mix(x0, x1, .45), y, z1 + .002], [0, s, 0], [[.018, 0], [.018, .010], [.009, .014], [.009, .030], [.0005, .032]], F.tiny); }
      if (F.bolts) for (const y of range(y0 + .05, y1 - .05, 4)) for (const s of [1, -1]) hex(g, [s > 0 ? x1 + .012 : x0 - .012, y, z1 + .012], [s, 0, 0], .008);
      // Cable: up through the bed in its tube, into the box by a gland; two leads down to the motor.
      const cx = -.255, cy = 1.835; ring(g, [cx, cy, floor], [0, 0, 1], [[.040, 0], [.040, .014], [.026, .018], [.026, .040], [.021, .044]], S); g.tube([[cx, cy, floor], [cx, cy, .74], [cx + .02, cy, .83], [cx + .07, cy, .865], [x0 + .004, cy, .865]], .019, S); ring(g, [x0, cy, .865], [-1, 0, 0], [[.032, 0], [.032, .012], [.025, .016], [.025, .034], [.019, .036]], S);
      for (const y of [1.60, 1.70]) g.tube([[x0 + .10, y, z0 + .004], [x0 + .07, y, z0 - .03], [x0 + .07, y, zs + .235]], .011, 6);
      // The bundle to the magnet.
      g.tube([[.18, y0 + .002, .83], [.18, y0 - .035, .83], [.19, y0 - .05, .78], [.24, 1.10, .66], [.24, M.y[1] - .002, .64]], .010, 6);
    } }
  // Lid rest, seen below the box in Fig. 130, and the spindle bearings of the two levers.
  if (!far) { ring(g, [.13, C.y[1], .90], [0, 1, 0], [[.024, 0], [.024, .008], [.012, .009]], S); }
}

function levers(g, F, local, far) {
  const zs = BASE.zs, S = F.small, T = F.tiny, [px, pz] = B.pivot, [a0, a1] = B.arm, r = B.wheel + .012;
  // Brake arms, one over and one under the wheel, each with its lined shoe.
  for (const [name, s] of [['arm-up', 1], ['arm-low', -1]]) local(name, () => {
    const z = v => zs + s * v, line = [[px, pz], [px + .012, .165], ...arc([0, 0], r + .026, 140, 50, far ? 4 : 10), [B.xs - .055, B.boss + .008], [B.xs - .02, B.boss]], out = band(line, .040);
    g.mat(PAINT); slab(g, 'y', out.map(([x, v]) => [x, z(v)]), a0, a1);
    rod(g, [px, a0, z(pz)], [px, a1, z(pz)], .030, S);
    ring(g, [B.xs, B.ya, z(B.boss - .030)], [0, 0, s], [[.0125, 0], [.032, 0], [.032, .062], [.0125, .062], [.0125, 0]], S);
    slab(g, 'y', [...arc([0, 0], r + .010, 128, 52, far ? 4 : 8), ...arc([0, 0], r + .004, 52, 128, far ? 4 : 8)].map(([x, v]) => [x, z(v)]), a0 - .012, a1 + .012);
    g.mat('store/teak-dark'); slab(g, 'y', [...arc([0, 0], r + .004, 126, 54, far ? 4 : 8), ...arc([0, 0], B.wheel + .0004, 54, 126, far ? 4 : 8)].map(([x, v]) => [x, z(v)]), a0 - .008, a1 + .008);
    g.mat(PAINT);
    if (s > 0) { // the standard with the pin of the bent lever, on the end of the upper arm
      const [hx, hy, hz] = B.hub; g.box([.215, a1 - .01, zs + r + .001], [.262, hy + .022, zs + r + .030], {bevel: F.bevel && .004}); ring(g, [.238, hy, zs + r + .028], [0, 0, 1], [[.030, 0], [.024, .008], [.024, .058], [.034, .062], [.034, .080], [.024, .084], [.024, hz - zs - r - .020], [.0005, hz - zs - r - .018]], S); rod(g, [.214, hy, hz], [hx + .030, hy, hz], .012, T); ring(g, [.214, hy, hz], [1, 0, 0], [[.012, 0], [.030, 0], [.030, .052], [.012, .052]], S);
    }
  });
  local('crank', () => {
    const [hx, hy, hz] = B.hub, x0 = hx - .046, x1 = hx - .026; g.mat(PAINT);
    ring(g, [hx - .058, hy, hz], [1, 0, 0], [[.013, 0], [.036, 0], [.036, .066], [.013, .066]], S);
    // Long arm to the spring bolt, forked over its head; short bent arm to core and foot rod.
    slab(g, 'x', [[hy - .02, hz - .020], [hy - .02, hz + .024], [B.left[1] - .014, hz + .018], [B.left[1] - .014, hz - .010]], x0, x1);
    for (const x of [B.xs - .034, B.xs + .022]) g.box([x, B.left[1] - .018, hz - .012], [x + .012, B.left[1] + .022, hz + .018], {}); g.box([x0, B.left[1] + .010, hz - .010], [B.xs + .034, B.left[1] + .024, hz + .016], {});
    rod(g, [B.xs - .040, B.left[1], B.left[2]], [B.xs + .040, B.left[1], B.left[2]], .008, T);
    slab(g, 'x', [[hy + .01, hz + .030], [hy + .040, hz + .022], [B.core[1] + .018, B.core[2] + .012], [B.core[1] + .018, B.core[2] - .016], [B.fork[1] + .018, B.fork[2]], [B.fork[1], B.fork[2] - .020], [B.fork[1] - .018, B.fork[2]], [hy + .026, hz - .030]], hx - .010, hx + .006);
    rod(g, [hx - .012, B.fork[1], B.fork[2]], [B.fork[0] + .030, B.fork[1], B.fork[2]], .010, T); rod(g, [hx - .075, B.core[1], B.core[2]], [hx + .012, B.core[1], B.core[2]], .008, T);
  });
  // The core of the magnet, hung from the short arm.
  local('core', () => { g.mat(STEEL); const [x, y, z] = B.core; rod(g, [x - .052, y - .022, .660], [x - .052, y - .022, z - .060], .011, T); g.box([x - .062, y - .030, z - .070], [x - .042, y + .010, z - .050], {}); g.box([x - .062, y - .010, z - .056], [x - .042, y + .012, z + .014], {}); });
  local('bolt', () => { g.mat(STEEL); const z0 = zs - B.boss - .050; rod(g, [B.xs, B.ya, z0], [B.xs, B.ya, B.left[2] - .012], .011, T); g.box([B.xs - .012, B.ya - .014, B.left[2] - .020], [B.xs + .012, B.ya + .014, B.left[2] + .012], {}); hex(g, [B.xs, B.ya, zs - B.boss - .032], [0, 0, -1], .020); hex(g, [B.xs, B.ya, zs - B.boss - .055], [0, 0, -1], .020); });
  for (const [n, a, b] of [['spring-up', .528, .670], ['spring-low', .333, .458]]) local(n, () => { g.mat(STEEL); spring(g, [B.xs, B.ya], a, b, .038, .0062, 9, F); });
  // Foot lever: a flat bar on edge, the plate for the foot, the eye of the interlock.
  local('pedal', () => {
    const [x, y, z] = B.foot, t = .009; g.mat(PAINT); rod(g, [x - t - .006, y, z], [x + t + .012, y, z], .042, S * 2);
    slab(g, 'x', [[y, z - .030], [1.966, z - .024], [1.972, z - .018], [1.972, z + .020], [1.966, z + .026], [y, z + .030]], x - t, x + t); ring(g, [x + t + .012, y, z], [1, 0, 0], [[.026, 0], [.026, .008], [.012, .010], [.012, .018], [.0005, .018]], S);
    slab(g, 'z', [[x - .004, 1.80], [x - .004, 1.955], [x - .10, 2.00], [x - .34, 1.985], [x - .30, 1.90]], z + .018, z + .030);
    if (F.bolts) { for (const v of range(-.30, -.12, 4)) g.box([x + v, 1.905, z + .030], [x + v + .008, 1.985, z + .034], {}); hex(g, [x + t, 1.95, z], [1, 0, 0], .012); }
    ring(g, [.375, 1.90, z + .030], [0, 0, 1], [[.014, 0], [.010, .006], [.010, .012]], T);
  });
  // The upright rod between foot lever and bent lever: a slot above, so that the magnet can work without it.
  local('foot-rod', () => {
    const x = .352, y = B.rodY, z = B.foot[2]; g.mat(PAINT); rod(g, [x, y, z + .068], [x, y, B.fork[2] - .066], .0125, S);
    for (const v of [.335, .600]) ring(g, [x, y, v - .012], [0, 0, 1], [[.0125, 0], [.021, .003], [.021, .021], [.0125, .024]], S); ring(g, [x, y, .36], [0, 0, 1], [[.0125, 0], [.017, .004], [.017, .206], [.0125, .210]], S);
    // Lower fork astride the bar, upper stirrup round the pin.
    const bar = B.foot[0]; g.box([x - .02, y - .022, z + .046], [bar + .026, y + .022, z + .070], {bevel: F.bevel && .003}); for (const u of [bar - .026, bar + .014]) g.box([u, y - .022, z - .032], [u + .012, y + .022, z + .050], {bevel: F.bevel && .003}); rod(g, [bar - .032, y, z], [bar + .034, y, z], .010, T);
    for (const s of [1, -1]) g.box([x - .008, y + s * .0135, B.fork[2] - .060], [x + .022, y + s * .0275, B.fork[2] + .034], {bevel: F.bevel && .003}); g.box([x - .014, y - .0275, B.fork[2] - .068], [x + .022, y + .0275, B.fork[2] - .046], {bevel: F.bevel && .003}); g.box([x - .008, y - .0275, B.fork[2] + .022], [x + .022, y + .0275, B.fork[2] + .036], {bevel: F.bevel && .003});
  });
  local('return', () => { g.mat(STEEL); spring(g, B.tube, .145, .209, .034, .006, 4, F); });
  // Interlock: a rod with two ball joints from the end of the foot lever to the switch in the controller.
  local('interlock', () => { const a = [.375, 1.90, .262 + .018], b = [.33, 1.765, .85], u = unit(sub(b, a)); g.mat(PAINT); for (const p of [a, b]) ring(g, sub(p, [0, 0, .018]), [0, 0, 1], range(-90, 90, 6).map(t => [Math.max(.0005, .018 * Math.cos(t * RAD)), .018 + .018 * Math.sin(t * RAD)]), S); rod(g, a, b, .0095, T); rod(g, add(a, mul(u, .03)), add(a, mul(u, .20)), .017, S); ring(g, add(a, mul(u, .196)), u, [[.0095, 0], [.023, .002], [.023, .014], [.0095, .016]], S); });
  local('cut', () => { const [x, y, z] = B.cut; g.mat(STEEL); rod(g, [x - .10, y, z], [x + .016, y, z], .011, T); slab(g, 'x', [[y - .02, z - .016], [y - .02, z + .016], [1.779, z + .012], [1.779, z - .012]], x + .000, x + .010); rod(g, [x + .002, 1.765, z], [.33, 1.765, z], .008, T); });
  local('handle', () => { const [x, y, z] = [.13, 1.88, .90]; g.mat(STEEL); rod(g, [x, y - .03, z], [x, y + .040, z], .0115, S); g.mat(BRASS); slab(g, 'y', [...arc([x, z], .020, 180, 360, S / 2), [x + .010, z + .150], [x - .010, z + .150]], y + .016, y + .028); rod(g, [x, y + .020, z + .145], [x, y + .095, z + .145], .014, S); });
}
