// The electric deck cranes of Stothert & Pitt, Bath: six of 2 1/2 tons and two
// of 1 1/2. One drawing for all; the objects crane-* give the sizes.
//
// Axes: x along the jib, y to its left, z up from the top plate of the drum the
// crane stands on. The drum itself belongs to the deck: `pedestal` below.
// Everything is drawn as it lies at sea, jib down on its crutch. Sizes and
// evidence: crew/briefs/cargo.md and crew/props/crane-poop-starboard.md.
import {place, add, sub, mul, unit, cross, mix} from '../core.mjs';
import {works} from '../works.mjs';

const TAU = 2 * Math.PI, RAD = Math.PI / 180, FT = .3048, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const WHITE = 'store/gloss-white', ROPE = 'store/wire-rope', STEEL = 'store/steel-forged', IRON = 'store/black-paint', GREASE = 'store/iron-oily', GREY = 'store/grey-paint';

// --- sizes ------------------------------------------------------------------------
// Column, read from st0402 (72.4 px a metre on the starboard poop crane) and
// borne out by the camera of Fig. 129, 3 px off on eighteen readings.
export const COL = {back: -.38, foot: .54, neck: .33, wide: .64, top: 3.24, pin: [.555, 2.93], cheek: .305, hood: .30, stiff: .21, base: .745, low: .17};
export const FOOT = [.53, .35];          // pin of the jib
const SHEAVE = {head: .27, tip: .265};   // to the middle of the rope
const DRUM = {r: .29, x: .574, z: -1.0}; // hoist barrel, inferred: so that its rope rises inside the column
// Teeth, inferred. They give the speeds of the text: 160 ft a minute on the
// rope and 500 ft a minute at the pulley, with motors of 675 and 465 turns.
const Z = {barrel: 96, mid: 16, midWheel: 68, motor: 17, ring: 88, pinion: 14, worm: 54}, M = {low: .010, high: .008, slew: .015, worm: .008};
const MID = [DRUM.x + .28, DRUM.z - Math.sqrt(.56 ** 2 - .28 ** 2)], MOTOR = [MID[0] + .26, MID[1] + Math.sqrt(.34 ** 2 - .26 ** 2)];
const PINION = -(Z.ring - Z.pinion) * M.slew / 2, WORM = {r: .036, x: PINION - Z.worm * M.worm / 2 - .036, z: -.52};
const RY = {low: .305, high: .400};      // planes of the two pairs of wheels

// What differs from pair to pair. `lies`: slope of the jib on its crutch, up
// positive. `lift`: how far the hook goes down here, to the deck.
export const SIZES = {
  // No. 6 pair, poop: radius 29 ft, pulley 26 ft over the deck. st0402 bears it out.
  poopStarboard: {jib: 10.03, radius: 29 * FT, pivot: 2.308, lies: 2.1, lash: .46, k: 1},
  poopPort: {jib: 10.03, radius: 29 * FT, pivot: 2.308, lies: 0, lash: .46, k: 1},
  // The same crane on Olympic, as the camera of Fig. 129 has it: some .7 shorter.
  olympic: {jib: 9.02, radius: 8.409, pivot: 2.308, lies: 0, lash: .46, k: 1, olympic: true},
  // No. 5 pair, after well: radius 28 ft, pulley 27 ft over the deck.
  // Slope from st0402: with the column at its right height (photo-places.mjs) the head pin
  // of the starboard jib lies .57 and the saddle of its trestle .7 over where -3.3 put them.
  well: {jib: 9.23, radius: 28 * FT, pivot: 3.093, lies: .8, lash: .46, k: 1},
  // No. 3 pair, fore well: radius 27 ft, pulley 29 ft over the deck.
  fore: {jib: 9.85, radius: 27 * FT, pivot: 2.308, lies: 1, lash: .46, k: 1},
  // No. 4 pair, A deck, 1 1/2 tons: radius 21 ft, pulley 20 ft over the deck.
  promenade: {jib: 7.09, radius: 21 * FT, pivot: 2.232, lies: 0, lash: .46, k: .86, bar: true},
};
// At sea the weight and hook were hauled back under the jib and lay by its foot
// (st0402, both poop cranes): so far from the middle of the crane.
const HOOKED = 2.2, BACK = 89.6;
// The working slope of the jib follows from its length and the radius.
export const slope = q => Math.acos((q.radius - SHEAVE.tip - FOOT[0]) / q.jib) / RAD;

// --- the machine --------------------------------------------------------------------
const rot = ([x, z], a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c - z * s, x * s + z * c]; };
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]], minus = (a, b) => [a[0] - b[0], a[1] - b[1]], far2 = a => Math.hypot(...a), deg = a => Math.atan2(a[1], a[0]) / RAD;
// The middle of the beams lies over the line from the pin to the pulley: .09 at
// the foot, .03 at the head (Fig. 129). `f` is the part of the way out.
export const ride = f => mix(.09, .03, f);
const CROSS = {back: 1.05, up: .265};    // crosshead, behind the head and over that line
const STAYPIN = COL.pin;

export function geometry(q) {
  const tip = th => plus(FOOT, rot([q.jib, 0], th)), A = COL.pin, high = slope(q);
  // The rope leaves both sheaves on their upper side: the line that touches both.
  const over = (p, a, r) => plus(p, rot([0, r], a)), along = th => { const d = minus(tip(th), A); return deg(d) - Math.asin((SHEAVE.head - SHEAVE.tip) / far2(d)) / RAD; };
  const from = th => over(A, along(th), SHEAVE.head), to = th => over(tip(th), along(th), SHEAVE.tip);
  // At sea it is slack and lashed down on the jib a third of the way out
  // (st0402, both poop cranes and No. 5); raising the jib first takes that up.
  const knee = th => { const a = from(th), b = to(th), u = q.lash, straight = [mix(a[0], b[0], u), mix(a[1], b[1], u)], down = plus(FOOT, rot([q.jib * u, ride(u) + .145], th)), k = Math.min(1, Math.max(0, (th - q.lies) / 7)), s = k * k * (3 - 2 * k); return [mix(down[0], straight[0], s), mix(down[1], straight[1], s)]; };
  // Each length touches its sheave: which way it runs to the knee, and how long.
  const touch = (c, r, k, side) => { const d = minus(k, c), l = Math.sqrt(far2(d) ** 2 - r * r), a = deg(d) - side * Math.atan2(r, l) / RAD; return {a, l, p: over(c, a, side * r)}; };
  const runA = th => touch(A, SHEAVE.head, knee(th), 1), runB = th => touch(tip(th), SHEAVE.tip, knee(th), -1);
  const a0 = runA(q.lies).p, b0 = runB(q.lies).p, k0 = knee(q.lies), rope = th => runA(th).l + runB(th).l;
  const hub = plus(FOOT, rot([q.jib - CROSS.back, CROSS.up], q.lies)), stay = far2(minus(STAYPIN, plus(FOOT, rot([q.jib - CROSS.back, CROSS.up], high))));
  return {tip, runA, runB, knee, rope, high, a0, b0, k0, hub, stay, sag: Math.asin((CROSS.up - ride(0) - .145) / stay) / RAD, slack: FOOT[0] + q.jib - HOOKED - .05};
}

// `held`: the same machine with the crane held and the ring turned under it. The
// parts move against each other exactly as when it slews, and works-check.mjs,
// which looks for the teeth where they met at rest, can then judge the pairs
// that ride on the crane. For the test only.
export function drive(q, {held = false} = {}) {
  const G = geometry(q), steps = range(q.lies, G.high, 160), v0 = q.lies, wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
  const {l: La, a: aimA} = G.runA(v0), {l: Lb, a: aimB} = G.runB(v0);
  const law = f => steps.map(th => [th - v0, f(th)]);
  // Turns of the barrel for each slope: the rope that has been wound in.
  // Counted with it: what lies round the two sheaves, which grows less as the jib rises.
  const hang = d => (lies(q) - d) * ease((d - 6) / 4), round = th => (SHEAVE.head * wrap(G.runA(v0).a - G.runA(th).a) + SHEAVE.tip * (wrap(G.runB(th).a - G.runB(v0).a - (th - v0)) - hang(th - v0))) * RAD;
  const pulled = th => G.rope(v0) - G.rope(th) - round(th) + (G.slack - HOME) * ease((th - v0) / 6), wound = steps.map(th => [pulled(th) / DRUM.r / RAD, th - v0]);
  const stayAt = th => { const h = plus(FOOT, rot([q.jib - CROSS.back, CROSS.up], th)), want = wrap(deg(minus(STAYPIN, h)) - th - 180 - G.sag), k = (th - v0) / (G.high - v0); return want * k * k * (3 - 2 * k); };
  const [tx, tz] = G.tip(v0), drop = q.pivot + tz - FOOT[1] - HOME - .71, half = SHEAVE.tip;
  const parts = {
    post: {turn: [0, 0, 1], at: [0, 0, 0]},
    ring: {turn: [0, 0, 1], at: [0, 0, 0], still: 'bolted under the top plate of the drum: the crane walks round it by its own pinion'},
    jib: {turn: [0, -1, 0], at: [FOOT[0], 0, FOOT[1]], on: 'post'},
    barrel: {turn: [0, -1, 0], at: [DRUM.x, 0, DRUM.z], on: 'post'},
    mid: {turn: [0, -1, 0], at: [MID[0], 0, MID[1]], on: 'post'},
    'hoist-motor': {turn: [0, -1, 0], at: [MOTOR[0], 0, MOTOR[1]], on: 'post'},
    'slew-pinion': {turn: [0, 0, 1], at: [PINION, 0, 0], on: 'post'},
    'slew-motor': {turn: [0, 1, 0], at: [WORM.x, 0, WORM.z], on: 'post'},
    'head-sheave': {turn: [0, -1, 0], at: [COL.pin[0], 0, COL.pin[1]], on: 'post'},
    'tip-sheave': {turn: [0, -1, 0], at: [tx, 0, tz], on: 'jib'},
    // The rope from the column to the jib in two lengths, each turning and drawn out or in.
    'aim-a': {turn: [0, -1, 0], at: [COL.pin[0], 0, COL.pin[1]], on: 'post', hidden: true}, 'rope-a': {stretch: [Math.cos(aimA * RAD), 0, Math.sin(aimA * RAD)], at: [G.a0[0], 0, G.a0[1]], length: La, on: 'aim-a'},
    'aim-b': {turn: [0, -1, 0], at: [tx, 0, tz], on: 'jib', hidden: true}, 'rope-b': {stretch: [Math.cos(aimB * RAD), 0, Math.sin(aimB * RAD)], at: [G.b0[0], 0, G.b0[1]], length: Lb, on: 'aim-b'},
    // What hangs from the head stays upright whatever the slope.
    // At rest it lies back along the jib.
    plumb: {turn: [0, -1, 0], at: [tx, 0, tz], on: 'jib', hidden: true},
    'fall-rope': {stretch: hangs(q)([0, -1]), at: hung(q, tx, tz)([half, 0]), length: G.slack, on: 'plumb'},
    hook: {slide: hangs(q)([0, 1]), on: 'plumb'},
    // The two suspension ropes lie in the jib at sea and are carried up to the
    // pins on the column when the jib is raised.
    stays: {turn: [0, -1, 0], at: [G.hub[0], 0, G.hub[1]], on: 'jib'},
  };
  // Out of sight in the drum: drawn only with `inside`.
  for (const k of ['ring', 'barrel', 'mid', 'hoist-motor', 'slew-pinion', 'slew-motor']) parts[k].hidden = true;
  const links = [
    {name: 'high', gear: ['hoist-motor', 'mid'], teeth: [Z.motor, Z.midWheel], module: M.high, width: .05},
    {name: 'low', gear: ['mid', 'barrel'], teeth: [Z.mid, Z.barrel], module: M.low, width: .06},
    {name: 'haul', cam: ['barrel', 'jib'], law: wound},
    {name: 'over-head', cam: ['barrel', 'head-sheave'], law: [[-1e5, -1e5 * DRUM.r / SHEAVE.head], [1e5, 1e5 * DRUM.r / SHEAVE.head]]},
    {name: 'fall', rope: ['barrel', 'hook'], radius: DRUM.r, winds: 1},
    {name: 'over-tip', cam: ['hook', 'tip-sheave'], law: [[-100, -100 / SHEAVE.tip / RAD], [100, 100 / SHEAVE.tip / RAD]]},
    {name: 'pays-out', cam: ['hook', 'fall-rope'], law: [[-100, 100], [100, -100]]},
    {name: 'a-aims', cam: ['jib', 'aim-a'], law: law(th => wrap(G.runA(th).a - aimA))},
    {name: 'a-length', cam: ['jib', 'rope-a'], law: law(th => G.runA(th).l - La)},
    {name: 'b-aims', cam: ['jib', 'aim-b'], law: law(th => wrap(G.runB(th).a - aimB - (th - v0)))},
    {name: 'b-length', cam: ['jib', 'rope-b'], law: law(th => G.runB(th).l - Lb)},
    // The hook is first drawn out to the head, then swings free and hangs.
    {name: 'hangs', cam: ['jib', 'plumb'], law: law(th => hang(th - v0))},
    {name: 'drawn-out', cam: ['jib', 'hook'], law: law(th => (G.slack - HOME) * ease((th - v0) / 6))},
    {name: 'carried-up', cam: ['jib', 'stays'], law: law(stayAt)},
    {name: 'slew', gear: ['ring', 'slew-pinion'], teeth: [Z.ring, Z.pinion], module: M.slew, width: .07, type: 'internal'},
    {name: 'worm', worm: ['slew-motor', 'slew-pinion'], teeth: Z.worm, module: M.worm, radius: WORM.r, starts: 2, width: .06},
  ];
  const ratio = Z.midWheel / Z.motor * Z.barrel / Z.mid, up = wound.at(-1)[0] / 360 * ratio, down = drop + G.tip(G.high)[1] - tz, turns = -down / DRUM.r / TAU * ratio;
  const free = ['haul', 'drawn-out'], hoistRate = 160 * FT / 60;
  const touch = [['post', 'jib', 'pin'], ['post', 'barrel', 'bearings'], ['post', 'mid', 'bearings'], ['post', 'hoist-motor', 'bearings'], ['post', 'slew-pinion', 'bearings'], ['post', 'slew-motor', 'bearings'], ['post', 'head-sheave', 'pin'], ['jib', 'tip-sheave', 'pin'],
    ['rope-a', 'head-sheave', 'in the groove'], ['rope-b', 'tip-sheave', 'in the groove'], ['fall-rope', 'tip-sheave', 'in the groove'], ['fall-rope', 'hook', 'made fast'], ['rope-a', 'rope-b', 'one rope'], ['rope-a', 'jib', 'lashed down at sea'], ['rope-b', 'jib', 'lashed down at sea'], ['stays', 'jib', 'round the crosshead, and lying in the jib at sea'], ['stays', 'post', 'pinned'], ['post', 'frame', 'path and foot bearing'], ['ring', 'frame', 'bolted'], ['post', 'ring', 'path'], ['rope-a', 'post', 'mouth of the hood'], ['stays', 'rope-a', 'side by side'], ['stays', 'rope-b', 'side by side'], ['jib', 'rope-b', 'through the head']];
  return works({
    driver: {part: 'hoist-motor', unit: 'turns', from: 0, to: up, rest: 0, secs: pulled(G.high) / (hoistRate / 2), without: ['fall'], by: 'raised by its own hoist rope, the hook hauled home; then the two suspension ropes are pinned to the column'},
    parts, links, touch,
    drives: {
      slew: {part: held ? 'ring' : 'post', unit: 'degrees', from: 0, to: held ? -120 : 120, rest: 0, after: 'main', also: {[held ? 'post' : 'ring']: [[0, 0], [1e4, 0]]}, without: ['haul', 'fall'], secs: 120 * RAD * q.radius / (500 * FT / 60), by: 'slewing motor of 5 horse power, 500 feet a minute at the pulley'},
      // The motor goes on from where topping the jib has left it.
      hoist: {part: 'hoist-motor', unit: 'turns', from: up, to: up + turns, rest: 0, after: 'main', without: free, secs: down / hoistRate, by: 'hoisting motor of 40 horse power, 160 feet a minute'},
    },
    ends: {jib: [0, G.high - v0]},
  });
}
const HOME = .94; // the ball of the hook hangs so far under the pulley when it is home
const ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
// How far the hanging gear is swung back at rest, as an angle about -y, and what
// that does to a direction or a point given as if it hung.
const lies = q => BACK - q.lies;
const hangs = q => ([x, z]) => { const [a, b] = rot([x, z], -lies(q)); return [a, 0, b]; };
const hung = (q, tx, tz) => v => { const [a, , b] = hangs(q)(v); return [tx + a, 0, tz + b]; };

// --- drawing ------------------------------------------------------------------------
const FORM = {
  near: {arc: 20, small: 12, rope: 8, rivets: true, gear: 5, panels: true, bevel: .004, inside: true},
  plain: {arc: 12, small: 8, rope: 5, rivets: false, gear: 0, panels: true, bevel: 0, inside: false},
  far: {arc: 6, small: 5, rope: 3, rivets: false, gear: 0, panels: false, bevel: 0, inside: false},
};
const arc = (c, r, a, b, n) => range(a, b, n).map(t => [c[0] + r * Math.cos(t * RAD), c[1] + r * Math.sin(t * RAD)]);
// The same points with `n` steps between each two, on a curve through all of them.
const rounded = (p, n) => p.flatMap((b, i) => { const c = p[i + 1]; if (!c) return [b]; const a = p[i - 1] ?? b, d = p[i + 2] ?? c; return range(0, 1, n).slice(0, -1).map(t => [0, 1].map(k => Math.max(k ? -9 : .0005, .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)))); });
// A plate standing along x, its outline [x, z] going round to the left, from y = a to b.
export function plate(g, ring, a, b, {rims = true, sharp} = {}) {
  const [lo, hi] = a < b ? [a, b] : [b, a]; g.fill(ring, ([u, v]) => [u, lo, v], {step: 2}); g.fill(ring, ([u, v]) => [u, hi, v], {step: 2, flip: true});
  if (rims) g.loft([ring.map(([u, v]) => [u, hi, v]), ring.map(([u, v]) => [u, lo, v])], {closeU: true, creaseCol: sharp ?? corners(ring)});
}
// Which corners of an outline are sharp.
const corners = ring => { const n = ring.length, r = ring.flatMap((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], c = Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])); return Math.abs(c) > .6 ? [i] : []; }); return r.includes(0) ? [...r, n] : r; };
const onto = (g, p, z, draw, x) => { const Z = unit(z), X = unit(cross(x ?? (Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1]), Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, draw); };
const rod = (g, p, q, r, n) => onto(g, p, sub(q, p), () => { const l = Math.hypot(...sub(q, p)); g.turn([[.0005, 0], [r, 0], [r, l], [.0005, l]], n); });
const rivet = (g, p, out, r = .013) => onto(g, p, out, () => g.turn([[r, 0], [r * .72, r * .5], [.0005, r * .68]], 6));
const nut = (g, p, out, r = .022, h = .018) => onto(g, p, out, () => g.turn([[r, 0], [r, h], [.0005, h]], 6, {crease: 20}));
const bar = (g, p, q, w, t, up = [0, 0, 1]) => { const d = unit(sub(q, p)), s = unit(cross(d, up)), u = cross(s, d), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(mul(s, i * w / 2), mul(u, j * t / 2))), rows = [p, q].map(o => c.map(v => add(o, v))); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: false}); for (const [r, back] of [[rows[0], true], [rows[1], false]]) g.quad(r[0], sub(r[1], r[0]), sub(r[3], r[0]), {back, step: 9}); };
// A grooved wheel on y: `r` to the middle of the rope.
function sheave(g, F, r, wide, bore, x = 0, z = 0) {
  onto(g, [x, -wide / 2, z], [0, 1, 0], () => {
    const R = r + .030, W = wide; g.turn([[bore, 0], [R, 0], [R, W * .14], [r - .012, W * .42], [r - .012, W * .58], [R, W * .86], [R, W], [bore, W]], F.arc * 1.4 | 0, {crease: 25});
  });
}

export function draw(g, p, q, W) {
  const F = FORM[p.with.form], far = p.with.form === 'far', G = geometry(q);
  column(g, p, q, W, F, far);
  jib(g, p, q, W, F, far, G);
  ropes(g, p, q, W, F, far, G);
  gears(g, p, W, F);
}

function column(g, p, q, W, F, far) {
  p.move('post', () => {
    const {back, foot, wide, top, pin, cheek, stiff, base, low} = COL, h = wide / 2, t = .012;
    g.mat(WHITE);
    // Turntable: an open ring, for the rope passes down through it.
    g.turn([[.46, .015], [base - .05, .015], [base, .02], [base, low - .02], [base - .015, low], [.46, low], [.46, .015]], F.arc * 2);
    // Outline of a side: back, bend, crown, cheek about the pin, front edge.
    const bend = .44, n = F.arc / 2 | 0, side = [[back, low], [foot, low], [foot, FOOT[1] + .20], [COL.neck, pin[1] - cheek - .02], [pin[0] - .17, pin[1] - cheek * .9], ...arc(pin, cheek, -112, 90, n * 2), ...arc([back + bend, top - bend], bend, 90, 180, n)];
    for (const s of [-1, 1]) {
      const y = s * (h - .03); plate(g, side, y - t / 2, y + t / 2);
      if (far) continue;
      // Angles round the back and up the side; the panel between lies back from them.
      const o = s > 0 ? [y + t / 2, y + .075] : [y - .075, y - t / 2], ridge = pts => { const inner = pts.map((v, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [v[0] + (b[1] - a[1]) / l * -.016, v[1] + (b[0] - a[0]) / l * .016]; }); plate(g, [...pts, ...inner.reverse()], ...o); };
      ridge([[back + bend + .16, top - .001], ...arc([back + bend, top - bend], bend - .001, 90, 180, n), [back + .001, low]]);
      g.box([stiff - .008, o[0], low], [stiff + .008, o[1], top - .012]); g.box([stiff - .075, s > 0 ? o[0] : o[1] - .010, low], [stiff + .075, s > 0 ? o[0] + .010 : o[1], top - .02]);
      // Round cheek with the pin of the suspension ropes on a bracket.
      onto(g, [pin[0], s * (h - .03 + t / 2), pin[1]], [0, s, 0], () => g.turn([[cheek - .01, 0], [cheek - .01, .014], [.0005, .014]], F.arc * 2));
      onto(g, [pin[0], s * (h - .01), pin[1]], [0, s, 0], () => g.turn([[.070, 0], [.070, .02], [.045, .03], [.045, .115], [.062, .118], [.062, .135], [.0005, .140]], F.small));
      if (F.rivets) {
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; rivet(g, [pin[0] + .255 * Math.cos(a), s * (h - .008), pin[1] + .255 * Math.sin(a)], [0, s, 0]); }
        for (let z = low + .1; z < pin[1] - .35; z += .115) rivet(g, [stiff - .045, s * (h - .008), z], [0, s, 0]), rivet(g, [stiff + .045, s * (h - .008), z], [0, s, 0]), rivet(g, [mix(foot, COL.neck, Math.max(0, z - .55) / 2.05) - .035,s * (h - .018), Math.max(z, .6)], [0, s, 0]);
      }
      // Gussets on the turntable.
      for (const [x0, x1] of [[back - .36, back + .02], [stiff - .40, stiff + .02]]) if (s < 0 || x0 > back) plate(g, [[x0, low], [x1, low], [x1, low + .24], [x1 - .06, low + .24]], s * (h + .002), s * (h + .016));
      // Brackets of the jib's pin, outside the column.
      const by = s * (h + .028); plate(g, [[FOOT[0] - .16, low], [FOOT[0] + .14, low], ...arc(FOOT, .11, -10, 170, n)], by - .012, by + .012); rod(g, [FOOT[0], s * (h - .04), FOOT[1]], [FOOT[0], s * (h + .20), FOOT[1]], .038, F.small);
    }
    // Back plate, bent over the crown, and the front plate under the hood.
    const over = [[back, low], ...arc([back + bend, top - bend], bend, 180, 90, n), [pin[0] - .02, top]], w = h - .03;
    g.loft(over.map(([x, z]) => [[x, w, z], [x, -w, z]]), {}); g.loft(over.map(([x, z]) => [[x + .008, w, z - .008], [x + .008, -w, z - .008]]), {flip: true});
    // The front plate stands .05 before the edge of the sides below the hood.
    const front = [[foot - .02, low], [foot - .02, FOOT[1] + .20], [COL.neck - .015, pin[1] - cheek - .03], [pin[0] - .10, pin[1] - cheek + .02]]; g.loft(front.map(([x, z]) => [[x, -w, z], [x, w, z]]), {creaseRow: [1, 2]});
    // Hood round the sheave between the cheeks, with the mouth for the rope in front.
    const hood = COL.hood, H = [-62, 14, 34, 90], m = .11; g.loft(range(H[0], H[1], n).map(a => [[pin[0] + hood * Math.cos(a * RAD), -w, pin[1] + hood * Math.sin(a * RAD)], [pin[0] + hood * Math.cos(a * RAD), w, pin[1] + hood * Math.sin(a * RAD)]]), {});
    for (const s of [-1, 1]) g.loft(range(H[1], H[2] + 32, n).map(a => { const c = pin[0] + hood * Math.cos(a * RAD), z = pin[1] + hood * Math.sin(a * RAD); return s < 0 ? [[c, -w, z], [c, -m, z]] : [[c, m, z], [c, w, z]]; }), {});
    g.loft([...range(H[2] + 32, 84, 3)].map(a => { const c = pin[0] + hood * Math.cos(a * RAD), z = Math.min(pin[1] + hood * Math.sin(a * RAD), top + .02); return [[c, -w, z], [c, w, z]]; }), {});
    // Round cover on the plain side, painted over: st0402, starboard crane.
    if (!far) { plate(g, arc([-.12, 1.93], .10, 0, 330, 10).map(([x, z]) => [x, z]), -(h - .03) - .012, -(h - .03) - .006); }
    works_(g, F, far);
  });
}
// The driver's side: fuse boxes, controller, platform and rail. st0402, port poop crane.
function works_(g, F, far) {
  const y = COL.wide / 2 - .024, B = (a, b, wide, z0, z1, d0 = .0) => g.box([a, y + d0, z0], [b, y + d0 + wide, z1], {bevel: far ? 0 : .012});
  g.mat(WHITE); B(-.32, .10, .29, 2.32, 2.90); B(-.30, .17, .33, 1.70, 2.27); B(-.46, .32, .30, .80, 1.42, .04);
  g.mat(GREY); B(-.46, .20, .24, 1.50, 1.60);
  // Platform behind and at the driver's side, on brackets.
  const z = .50, B0 = -1.02, ring = [[B0, -.34], [-.42, -.34], [-.42, y + .03], [.22, y + .03], [.22, 1.16], [B0, 1.16]];
  g.mat(WHITE); g.fill(ring, ([u, v]) => [u, v, z], {step: 2}); g.fill(ring, ([u, v]) => [u, v, z - .012], {step: 2, flip: true});
  g.mould([[0, -.07], [.012, -.07], [.012, .03], [0, .03], [0, -.07]], ring.map(([x, v]) => [x, v, z]), {closed: true, step: 3});
  for (const v of [-.30, .30]) plate(g, [[B0 + .03, z - .06], [-.68, .19], [-.38, .17], [-.38, z - .012], [B0 + .03, z - .012]], v - .008, v + .008);
  g.mat(WHITE); for (const x of [-.40, .16]) onto(g, [x, y, .17], [0, 1, 0], () => g.fill([[0, 0], [.33 * 0 + .32, 0], [.32, .75], [.28, .75]], ([u, v]) => [0, u, v], {step: 2, flip: true}));
  if (far) return;
  // Rail: one bar on five stanchions, open where the driver steps up (st0402).
  g.mat(GREY); const post = [[B0 + .02, -.32], [B0 + .02, .42], [B0 + .02, 1.14], [-.46, 1.14], [.20, 1.14]], r = .013;
  for (const [x, v] of post) rod(g, [x, v, z], [x, v, z + .92], r, F.small);
  for (const h of [.92]) g.tube(post.map(([x, v]) => [x, v, z + h]), r, F.small, {caps: true});
  // Controller pillar with its handle, and the foot brake.
  g.mat(WHITE); onto(g, [-.20, .94, z], [0, 0, 1], () => g.turn([[.13, 0], [.12, .02], [.075, .05], [.07, .72], [.12, .76], [.12, .84], [.10, .87], [.0005, .88]], F.small + 4));
  g.mat(IRON); g.box([-.46, .92, z + .885], [-.18, .96, z + .905]); rod(g, [-.44, .94, z + .90], [-.44, .94, z + 1.0], .016, F.small); g.box([-.70, .62, z + .01], [-.50, .74, z + .05], {bevel: .01});
  // Cables from the boxes down to the controller.
  for (const [x, a] of [[-.20, .13], [-.02, .17], [.10, .15]]) g.tube([[x, y + a, 1.72], [x - .02, y + a + .02, 1.45], [x - .05, y + .36, 1.1], [x - .12, y + .37, .75], [x - .28, y + .30, .52]], .016, F.small);
}

function jib(g, p, q, W, F, far, G) {
  p.move('jib', () => {
    // Its own axes: x along the jib from the foot pin, z square to it.
    g.at(place(FOOT[0], 0, FOOT[1], 0, {tilt: -q.lies * RAD}), () => {
      // Fig. 129, sixteen edges at four stations through the solved camera, .6 px
      // left over: depth .249, flange .119, half width .315 at the foot falling
      // to .082; not under .124 here, for the cheeks and the wheel lie between.
      const L = q.jib, k = q.k, h = COL.wide / 2 + .075, beam = x => Math.max(.124, .315 - .233 * (x - .55) / (L - .55)), y = x => x < .35 ? h : x < 1 ? mix(h, beam(1), (x - .35) / .65) : beam(x), mid = x => ride(x / L), hi = x => mid(x) + .125 * k, lo = x => mid(x) - .125 * k;
      g.mat(WHITE);
      const xs = [-.10, .35, .60, 1, L * .4, L * .82, L - 1.15, L - .78, L - .35, L + .02];
      for (const s of [-1, 1]) {
        // A rolled channel with its flanges outward, the web whole: from below
        // the flanges show as dark bands over and under the bright web.
        const web = xs.map((x, i) => [x, s * y(Math.max(0, x)), i ? hi(x) : .09, i ? lo(x) : -.09]), fl = .115 * k, t = .012;
        const strip = (rows, flip) => g.loft(rows, {flip: s > 0 ? flip : !flip});
        strip(web.map(([x, v, a, b]) => [[x, v, b], [x, v, a]]), true); strip(web.map(([x, v, a, b]) => [[x, v - s * t, b], [x, v - s * t, a]]), false);
        const flange = web.slice(2);
        for (const e of [2, 3]) { const u = e === 2 ? 1 : -1, out = w => w[1] + s * (e === 2 && w[0] > L - .8 ? .028 : fl); // the upper one cut back where the links pass
strip(flange.map(w => [[w[0], w[1] - s * t, w[e]], [w[0], out(w), w[e]]]), u < 0); strip(flange.map(w => [[w[0], w[1], w[e] - u * t], [w[0], out(w), w[e] - u * t]]), u > 0); strip(flange.map(w => [[w[0], out(w), w[e] - (u > 0 ? t : 0)], [w[0], out(w), w[e] + (u > 0 ? 0 : t)]]), true); }
        if (far) continue;
        // Heel plate, lapped on the web and ending in a straight butt (Fig. 129).
        const heel = [[-.10, .09, -.09], [.35, hi(.35) - .016, lo(.35) + .016], [.60, hi(.6) - .016, lo(.6) + .016]].map(([x, a, b]) => [x, s * (y(Math.max(0, x)) + .009), a, b]);
        strip(heel.map(([x, v, a, b]) => [[x, v, b], [x, v, a]]), true); { const [x, v, a, b] = heel[2]; g.box([x - .008, Math.min(v, v - s * .012), b], [x + .001, Math.max(v, v - s * .012), a]); }
        // Eye at the foot, and one row of rivets along the middle of the web.
        onto(g, [0, s * y(0), 0], [0, s, 0], () => g.turn([[.095, -.014], [.095, .02], [.0005, .02]], F.small + 4)); nut(g, [0, s * (y(0) + .02), 0], [0, s, 0], .045, .03);
        if (F.rivets) for (let x = .2; x < L - .9; x += .15) rivet(g, [x, s * (y(x) + (x < .6 ? .009 : 0)), mid(x) - .012], [0, s, 0], .016);
        // Load plate a fifth of the way out.
        // Titanic only: Fig. 129 has none on the side it shows.
        const tag = (m, a, b, z, o) => { if (q.olympic) return; const c = mid((a + b) / 2) - z; g.mat(m); g.quad(s < 0 ? [a, s * (y(a) + o), c] : [b, s * (y(b) + o), c], s < 0 ? [b - a, y(a) - y(b), 0] : [a - b, y(a) - y(b), 0], [0, 0, 2 * z]); }, a = L * .22;
        // The plate stands .014 off for the rivets; its edge goes back to the web.
        const rim = o => [[a, -1], [a + .72, -1], [a + .72, 1], [a, 1]].map(([x, k]) => [x, s * (y(x) + o), mid(a + .36) + k * .062]);
        if (!q.olympic) { g.mat(IRON); g.loft([rim(-.002), rim(.014)], {closeU: true, flip: s > 0, crease: 20}); }
        tag(IRON, a, a + .72, .062, .014); tag('store/enamel-white', a + .012, a + .708, .050, .016); g.mat(WHITE);
      }
      // In Fig. 129 each bar was put back into the plane it fits: above, a bar
      // straight across every 1.07 (1.48, 2.63, 3.65) and one from corner to
      // corner; below, lighter ones the other way. Between them one sees through.
      const n = Math.round((L - 2.7) / 1.07), X = i => 1.48 + (L - 2.7) * i / n, top = x => hi(x) - .010, foot = x => lo(x) + .010, span = (a, b, z, wide) => bar(g, [a, -y(a) + .010, z(a)], [b, y(b) - .010, z(b)], wide, .010);
      for (let i = 0; i <= n; i++) { const x = X(i); span(x, x, top, .062); span(x + .08, x - .82, v => top(v) - .011, .050); span(x - .42, x + .86, foot, .038); }
      // Head: two cheeks, the pin, a guard over the sheave.
      const S = SHEAVE.tip, m = F.arc;
      for (const s of [-1, 1]) { const v = s * .102; plate(g, [[L - .75, lo(L)], [L + .05, lo(L)], ...arc([L, 0], .19, -40, 90, m / 2 | 0), [L - .45, hi(L) + .02], [L - .75, hi(L)]], v - .008, v + .008); }
      rod(g, [L, -.29, 0], [L, .29, 0], .04, F.small);
      if (!far) {
        for (const s of [-1, 1]) { nut(g, [L, s * .29, 0], [0, s, 0], .06, .035); 
          // Hood over the wheel: a sector of plate each side with a rib (st0402, crane of A deck; Fig. 129).
          const H = S + .05, v = s * .070, sector = [[L, 0], ...arc([L, 0], H, -14, 104, m)]; plate(g, sector, v - .004, v + .004); for (const a of [-14, 45, 104]) bar(g, [L + .15 * Math.cos(a * RAD), v + s * .012, .15 * Math.sin(a * RAD)], [L + H * Math.cos(a * RAD), v + s * .012, H * Math.sin(a * RAD)], .02, .03, [0, 1, 0]); }
        { const H = S + .05, hood = (r, flip) => g.loft(arc([L, 0], r, 30, 104, m).map(([x, z]) => [[x, -.07, z], [x, .07, z]]), {flip}); hood(H, false); hood(H - .008, true); for (const a of [-14, 26]) rod(g, [L + (H - .02) * Math.cos(a * RAD), -.09, (H - .02) * Math.sin(a * RAD)], [L + (H - .02) * Math.cos(a * RAD), .09, (H - .02) * Math.sin(a * RAD)], .013, F.small); }
        // Two flat links run back from the head pin to a crosshead; a sheave lies
        // in it, and round it goes the bight of the suspension rope.
        const c = L - CROSS.back, z = CROSS.up; for (const s of [-1, 1]) { bar(g, [L, s * .235, .0], [c + .05, s * .235, z], .022, .10, [0, 0, 1]); onto(g, [L, s * .224, 0], [0, s, 0], () => g.turn([[.085, 0], [.085, .022], [.0005, .022]], F.small + 4)); onto(g, [c, s * .224, z], [0, s, 0], () => g.turn([[.075, 0], [.075, .022], [.0005, .022]], F.small + 4)); }
        rod(g, [c, -.27, z], [c, .27, z], .035, F.small); g.box([c - .10, -.17, z - .075], [c + .16, .17, z - .05], {bevel: F.bevel}); g.box([c - .10, -.17, z + .05], [c + .16, .17, z + .07], {bevel: F.bevel});
        onto(g, [c + .03, 0, z - .05], [0, 0, 1], () => g.turn([[.03, 0], [.15, 0], [.15, .012], [.125, .036], [.125, .064], [.15, .088], [.15, .1], [.03, .1]], F.arc, {crease: 25})); rod(g, [c + .03, 0, z - .11], [c + .03, 0, z + .12], .028, F.small);
        // It rests on a saddle on the beams.
        for (const s of [-1, 1]) plate(g, [[c - .16, hi(c)], [c + .20, hi(c)], [c + .12, z - .06], [c - .06, z - .06]], s * (y(c) - .05), s * (y(c) - .04)); g.box([c - .06, -y(c) + .04, z - .085], [c + .12, y(c) - .04, z - .07]);
        // The after pair of 1 1/2 tons has a flat bar on a pin here (st0402); its use is not known.
        if (q.bar) { const b = L * .74, u = hi(b) + .03; rod(g, [b, -y(b) - .02, lo(b) - .04], [b, -y(b) - .02, u + .08], .022, F.small); bar(g, [b + .06, -y(b) - .02, u], [b - 2.6, y(b) - .02, u + .012], .10, .016); }
      }
    });
  });
}

function ropes(g, p, q, W, F, far, G) {
  const [tx, tz] = G.tip(q.lies), r = .0125, e = v => [v[0], 0, v[1]];
  p.move('head-sheave', () => { g.mat(IRON); sheave(g, F, SHEAVE.head, .085, .03, ...COL.pin); });
  p.move('tip-sheave', () => { g.mat(IRON); sheave(g, F, SHEAVE.tip, .085, .04, tx, tz); if (!far) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rivet(g, [tx + .16 * Math.cos(a), -.0425, tz + .16 * Math.sin(a)], [0, -1, 0], .02); rivet(g, [tx + .16 * Math.cos(a), .0425, tz + .16 * Math.sin(a)], [0, 1, 0], .02); } });
  g.mat(ROPE); p.move('rope-a', () => { g.mat(ROPE); g.tube([e(G.a0), e(G.k0)], r, F.rope); }); p.move('rope-b', () => { g.mat(ROPE); g.tube([e(G.b0), e(G.k0)], r, F.rope); });
  const swung = draw => { const X = hangs(q)([1, 0]), Z_ = hangs(q)([0, 1]); g.at({X, Y: [0, 1, 0], Z: Z_, o: [tx, 0, tz], flip: false}, draw); }, x = SHEAVE.tip;
  p.move('fall-rope', () => { g.mat(ROPE); swung(() => g.tube([[x, 0, 0], [x, 0, -G.slack]], r, F.rope)); });
  p.move('hook', () => swung(() => {
    // Socket, pear-shaped weight, swivel and hook: Fig. 129, 317 px a metre.
    onto(g, [x, 0, -G.slack], [0, 0, 1], () => {
      const pear = [[.0005, -.215], [.045, -.21], [.11, -.17], [.150, -.09], [.153, -.05], [.128, .03], [.075, .11], [.045, .15]];
      g.mat(IRON); g.turn([...(F.rivets ? rounded(pear, 4) : pear), [.040, .33], [.022, .35], [.0125, .36]], far ? F.arc : F.rivets ? 32 : 16);
      if (far) { g.box([-.02, -.02, -.60], [.02, .02, -.2]); return; }
      g.mat(STEEL); for (const s of [-1, 1]) bar(g, [s * .05, 0, -.20], [s * .062, 0, -.40], .05, .018, [1, 0, 0]); rod(g, [-.085, 0, -.385], [.085, 0, -.385], .022, F.small); g.turn([[.0005, -.45], [.035, -.45], [.045, -.42], [.045, -.35], [.03, -.33], [.0005, -.33]], F.small);
      const b = [0, -.545], pts = [[0, 0, -.44], [0, 0, -.475], ...range(90, -190, F.arc).map(a => [.065 * Math.cos(a * RAD) + 0, 0, b[1] + .065 * Math.sin(a * RAD)])]; g.tube(pts, t => t > .8 ? mix(.022, .008, (t - .8) * 5) : t > .35 ? .025 : .02, F.rivets ? 16 : 10, {caps: true});
    });
  }));
  // The two suspension ropes, lying along the jib toward its foot.
  p.move('stays', () => {
    g.at(place(G.hub[0], 0, G.hub[1], 0, {tilt: -(q.lies + G.sag) * RAD}), () => {
      g.mat(ROPE); const l = G.stay - .06, wide = COL.wide / 2 + .065;
      for (const s of [-1, 1]) { g.tube([[.03, s * .137, 0], [-.5, s * .15, 0], [-l * .5, s * mix(.15, wide, .5), 0], [-l, s * wide, 0]], .011, F.rope); if (!far) { g.mat(STEEL); onto(g, [-l, s * wide, 0], [0, s, 0], () => g.tube(range(0, 360, 12).map(a => [.052 * Math.cos(a * RAD), .052 * Math.sin(a * RAD), 0]), .010, 6)); g.mat(ROPE); } }
      if (!far) g.tube(range(-90, 90, F.arc / 2 | 0).map(a => [.03 + .137 * Math.cos(a * RAD), .137 * Math.sin(a * RAD), 0]), .011, F.rope);
    });
  });
}

// What stands inside the drum, out of sight. In full only when asked for (`inside`).
function gears(g, p, W, F) {
  const near = F.inside && p.with.inside, small = (r, z, draw) => draw;
  void small; const wheel = (part, link, r, y, wide, bore, pt) => { if (!near) return; const {inner} = W.teeth(g, part, {link, rim: .014, points: 3}); onto(g, [pt[0], y - wide * .3, pt[1]], [0, 1, 0], () => g.turn([[.0005, 0], [inner + .002, 0], [inner + .002, wide * .6], [.0005, wide * .6]], 16)); void r; void bore; };
  // Teeth lie about the plane through the axis point; so each wheel is drawn in its own plane.
  const plane = (y, draw) => g.at(place(0, y, 0), draw);
  if (!near) return; // `hidden` in the works: they turn all the same, as numbers
  p.move('ring', () => { g.mat(GREASE); plane(0, () => g.at(place(0, 0, -.10), () => W.teeth(g, 'ring', {rim: .035, points: 3}))); });
  p.move('barrel', () => {
    g.mat(GREY);
    onto(g, [DRUM.x, -.255, DRUM.z], [0, 1, 0], () => g.turn([[.045, 0], [.345, 0], [.345, .02], [DRUM.r - .012, .02], [DRUM.r - .012, .49], [.345, .49], [.345, .51], [.045, .51]], 28)); g.mat(STEEL); rod(g, [DRUM.x, -.40, DRUM.z], [DRUM.x, .385, DRUM.z], .045, 12);
    g.mat(ROPE); W.coil(g, 'barrel', {radius: DRUM.r, rope: .026, from: -.215, turns: 9, segments: 18}); g.mat(GREASE); plane(RY.low, () => wheel('barrel', 'low', 0, 0, .06, 0, [DRUM.x, DRUM.z]));
  });
  p.move('mid', () => { g.mat(GREASE); plane(RY.low, () => wheel('mid', 'low', 0, 0, .06, 0, MID)); plane(RY.high, () => wheel('mid', 'high', 0, 0, .05, 0, MID)); g.mat(STEEL); rod(g, [MID[0], -.38, MID[1]], [MID[0], .44, MID[1]], .032, 12); });
  p.move('hoist-motor', () => { g.mat(GREASE); plane(RY.high, () => wheel('hoist-motor', 'high', 0, 0, .05, 0, MOTOR)); g.mat(STEEL); rod(g, [MOTOR[0], .37, MOTOR[1]], [MOTOR[0], 1.03, MOTOR[1]], .026, 12); });
  p.move('slew-pinion', () => { g.mat(STEEL); rod(g, [PINION, 0, -.66], [PINION, 0, -.055], .032, 12); g.mat(GREASE); g.at(place(0, 0, -.10), () => W.teeth(g, 'slew-pinion', {link: 'slew', rim: .05, points: 3})); g.at(place(0, 0, 0), () => { const {inner} = W.teeth(g, 'slew-pinion', {link: 'worm', rim: .02, points: 3}); onto(g, [PINION, 0, WORM.z - .02], [0, 0, 1], () => g.turn([[.0005, 0], [inner + .002, 0], [inner + .002, .04], [.0005, .04]], 18)); }); });
  p.move('slew-motor', () => { g.mat(STEEL); W.teeth(g, 'slew-motor', {long: .20, segments: 14}); rod(g, [WORM.x, -.16, WORM.z], [WORM.x, .20, WORM.z], .020, 10); });
  if (!near) return;
  // Hung from the turntable: post, side plates, motors, foot bearing.
  p.move('post', () => {
    g.mat(GREY); onto(g, [0, 0, -1.93], [0, 0, 1], () => g.turn([[.0005, 0], [.06, 0], [.06, .1], [.15, .12], [.15, 1.92], [.0005, 1.92]], 18)); g.at(place(0, 0, -.045), () => g.turn([[.0005, 0], [.15, 0], [.47, .03], [.47, .06]], 24));
    for (const [y, a] of [[-.33, 1], [.352, 1]]) plate(g, [[.20, -1.05], [.70, -1.62], [1.0, -1.62], [1.0, -1.35], [.86, -.85], [.52, -.01], [.20, -.01]], y - .010 * a, y + .010 * a);
    motor(g, MOTOR, .50, .52, .22); g.box([.55, .50, -.99], [1.30, .92, -.975]); for (const y of [.52, .90]) plate(g, [[.42, -.012], [.58, -.012], [1.28, -.975], [.90, -.975]], y - .01, y + .01);
    motor(g, [WORM.x, WORM.z], .20, .40, .15); g.box([WORM.x - .16, .22, WORM.z + .145], [WORM.x + .20, .58, WORM.z + .16]); for (const y of [.24, .56]) plate(g, [[-.62, -.01], [-.96, WORM.z + .15], [-.60, WORM.z + .15], [-.40, -.01]], y - .008, y + .008);
    for (const y of [-.14, .15]) g.box([WORM.x - .05, y - .02, WORM.z - .05], [WORM.x + .05, y + .02, WORM.z + .30]); g.box([WORM.x - .05, -.16, WORM.z + .26], [-.20, .17, WORM.z + .30]);
  });
}
function motor(g, [x, z], y, long, r) { onto(g, [x, y, z], [0, 1, 0], () => g.turn([[.05, 0], [r * .7, .01], [r * .96, .06], [r, .10], [r, long - .1], [r * .96, long - .06], [r * .7, long - .01], [.0005, long]], 18)); }

// --- the drum it stands on ------------------------------------------------------------
// Drawn by the deck, about the middle of the crane, z up from the deck.
// `ways`: directions in degrees from x of ladder, door, port; `tear`: the two
// points of the wall behind it where a drum in a well deck runs out.
export function pedestal(g, {r, high, ladder, door, port, small = 13, laps = 0, tear, dado = 0, step = 48}) {
  const t = .012, at = (a, k = r) => [k * Math.cos(a * RAD), k * Math.sin(a * RAD)];
  let ring = range(0, 360, step).slice(0, -1).map(a => at(a));
  if (tear) { const [a, b] = tear.from; ring = [...range(b, a + 360, step * .7 | 0).map(v => at(v)), ...tear.to]; }
  const n = ring.length, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(ring[(i + 1) % n][0] - ring[i][0], ring[(i + 1) % n][1] - ring[i][1]));
  const band = (a, b, k, flip) => g.loft([a, b].map(z => ring.map(([x, y]) => [x * k, y * k, z])), {closeU: true, flip, creaseCol: tear ? corners(ring) : [], uv: (i, j) => [L[j], i ? b : a]});
  if (dado) { g.mat('store/dull-red-paint'); band(0, dado, 1); g.mat(WHITE); } else g.mat(WHITE);
  band(dado, high, 1); band(0, high, 1 - t / r, true);
  // Top plate with the hole for the turntable: nearly black, sunk within a pale lip (st0402).
  g.mat(IRON);
  const N = step, out = range(0, 360, N).map(a => { const d = at(a, 1); let k = r; if (tear) k = reach(ring, d); return [d[0] * k, d[1] * k, high]; }), hole = range(0, 360, N).map(a => [...at(a, .70), high]); g.loft([hole, out], {flip: true, creaseCol: []}); g.loft([hole, out].map(q => q.map(([x, y, z]) => [x, y, z - t])), {});
  g.loft([hole, hole.map(([x, y, z]) => [x, y, z - .03])], {});
  g.mat(WHITE); g.mould([[-.016, -.05], [.02, -.05], [.02, .035], [-.016, .035], [-.016, -.05]],ring.map(([x, y]) => [x, y, high]).reverse().reverse(), {closed: true, step: 9});
  // Upright laps of the plates.
  for (let a = laps; a < laps + 359; a += 45) { if (tear && inSpan(a, tear.from)) continue; const [x, y] = at(a), d = at(a + 90, 1); g.at(place(x, y, 0, a * RAD), () => g.box([-.004, -.030, .02], [.005, .030, high - .055], {step: 3})); void d; }
  if (ladder !== undefined) g.at(place(...at(ladder), 0, ladder * RAD), () => {
    // Five rungs between two irons bent back to the drum, black on the white: st0402.
    g.mat(IRON); for (const s of [-1, 1]) g.tube([[.0, s * .15, high - .06], [.10, s * .15, high - .03], [.13, s * .15, high - .10], [.13, s * .15, .20], [.0, s * .15, .14]], .014, 6, {caps: true}); for (let i = 0; i < 5; i++) { const z = .36 + i * (high - .58) / 4; rod(g, [.13, -.15, z], [.13, .15, z], .011, 6); }
    const w = high; g.ladder && void w; });
  if (door !== undefined) g.at(place(0, 0, 0, door * RAD), () => {
    // Hinges on the left of whoever stands before it: Fig. 129.
    const w = .48, z0 = .12, z1 = high - .20, R = r + .014; g.mat(tear ? WHITE : GREY); const a = w / r / RAD, S = range(-a, a, 8).map(v => [R * Math.cos(v * RAD), R * Math.sin(v * RAD)]); g.loft([z0, z1].map(z => S.map(([x, y]) => [x, y, z])), {}); for (const z of [z0, z1]) g.loft([S.map(([x, y]) => [x * (1 - .02 / R), y * (1 - .02 / R), z]), S.map(([x, y]) => [x, y, z])], {flip: z === z1});
    g.mat(IRON); for (const z of [.3, (z0 + z1) / 2, z1 - .16]) { g.at(place(R * Math.cos(-a * RAD), R * Math.sin(-a * RAD), z, -a * RAD), () => { g.box([-.004, -.06, -.022], [.012, .07, .022], {step: 3}); rod(g, [.012, -.06, -.05], [.012, -.06, .05], .018, 8); }); g.at(place(R * Math.cos(a * RAD), R * Math.sin(a * RAD), z, a * RAD), () => rod(g, [.01, .03, 0], [.045, -.13, -.01], .011, 6)); }
  });
  if (port !== undefined) { g.at(place(...at(port), high - .28, port * RAD), () => { onto(g, [0, 0, 0], [1, 0, 0], () => { g.mat('store/brass-cast'); g.turn([[.115, -.002], [.115, .018], [.105, .025], [.085, .025], [.08, .008], [.08, .004]], 20); g.mat('store/void'); g.turn([[.081, .006], [.0005, .006]], 16); }); }); const [x, y] = at(port + small); g.at(place(x, y, high - .31, (port + small) * RAD), () => { g.mat(GREY); onto(g, [0, 0, 0], [1, 0, 0], () => g.turn([[.05, 0], [.05, .03], [.035, .045], [.0005, .05]], 12)); }); }
}
const inSpan = (a, [x, y]) => { const w = v => ((v % 360) + 360) % 360, s = w(x), e = w(y), b = w(a); return s < e ? b > s - 4 && b < e + 4 : b > s - 4 || b < e + 4; };
// How far the outline lies from the middle, in one direction.
function reach(ring, d) { let best = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], e = [q[0] - p[0], q[1] - p[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-9) return; const t = (p[0] * e[1] - p[1] * e[0]) / k, u = (p[0] * d[1] - p[1] * d[0]) / k; if (t > 0 && u > -1e-6 && u < 1 + 1e-6) best = Math.max(best, t); }); return best; }

export const common = {
  evidence: 'Shipbuilder 1911, p0306 (makers, loads, radii, speeds, motors) and Fig. 129 (Olympic, poop); st0402 (Titanic, 11 April 1912), st0343; NARA 5722336',
  status: 'photograph', mount: 'floor', wear: 1, material: WHITE, up: 0,
  // `inside`: the motors, wheels and barrel in full. The drum is shut, so the
  // ship has them as numbers only; the bench and the test draw every tooth.
  options: {form: 'plain', pedestal: false, inside: false},
  forms: {near: {with: {form: 'near'}, at: 9, budget: 18000}, far: {with: {form: 'far'}, at: 45, budget: 2500}},
  look: [.6, 0, 1.6],
};
