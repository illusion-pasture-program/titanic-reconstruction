// Engelhardt collapsible boat of McAlister and Sons, four of them: A, B, C, D.
// A low decked float, clinker, filled with cork; round its deck a rail that is
// lifted on hinged supports and draws canvas sides up after it. Sizes, sources
// and what is inferred: crew/props/lifeboat-collapsible.md.
//
// Bow +x, port +y, z up from the foot of the keel, origin amidships. Drawn raised
// and slung, as she hung in the falls. `main` goes from 0, folded, to 1, raised.
import {works} from '../works.mjs';
import {place} from '../core.mjs';
import {Lines, side, run, cap, board, plate, evenly, add, sub, mul, cross, unit, clamp, mix, RAD, TAU} from './_lifeboat.mjs';

// McAlister's order book, no. 401: 28 ft by 8 ft 6 by 3 ft 1. Deck: 14 in of float
// (Read) on 2 in of keel. `wide`: over the fender. `folded`: to the top of the rail.
export const SIZE = {long: 8.534, beam: 2.591, depth: .940, deck: .410, folded: .525, wide: 2.86, hooks: 3.5, ring: 1.12};
const SHEER = .24, END = SIZE.long / 2, STEM = .07, KEEL = .05, STRAKES = 8;

// --- lines: the section and plan of Fig. 7 in Schiffbau 1913, brought to 28 ft --------
class Float extends Lines {
  constructor() {
    super({L: SIZE.long, B: 2.508, D: SIZE.deck - KEEL, keel: KEEL, fore: SHEER, aft: SHEER});
    this.mid = this.even([[.032, 0], [.40, .004], [.78, .014], [.96, .040], [1.09, .090], [1.175, .165], [1.226, .245], [1.248, .31], [1.254, this.D]]);
    const r = .27, x = END - STEM, foot = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 90 * RAD; foot.push([x - .015 - r + r * Math.sin(a), r - r * Math.cos(a)]); } foot.push([x, this.D + SHEER]);
    this.bow = this.even(foot); this.stern = this.even(foot.map(([a, b]) => [-a, b]));
  }
  at(u, v) {
    const a = Math.abs(u), [ym, zm] = this.on(this.mid, v), [xe, ze] = this.on(u > 0 ? this.bow : this.stern, v), full = (1 - a ** mix(2.6, 3.1, v)) ** mix(1.30, .85, v);
    return [xe * a, .029 + Math.max(0, ym - .029) * full, KEEL + mix(zm, ze, a ** mix(2.6, 2, v))];
  }
}
const F = new Float(), X1 = END - STEM, uOf = x => clamp(x / X1, -1, 1);
const wide = x => F.at(uOf(x), 1)[1], deck = x => F.at(uOf(x), 1)[2]; // edge and height of her deck
const slant = x => Math.abs(wide(x + .035) - wide(x - .035)) / 2; // how much a thing 7 cm wide must stand in, where her side runs aslant
export const LINES = F;

// --- the sides --------------------------------------------------------------------------
// Heights over the deck. The supports: two leaves of one length, joined at the
// knee, which goes inward; side by side where they meet, so they fold into one plane.
const TOP = SIZE.depth - SIZE.deck, RAIL = .085, FOOT = .012, PIN = TOP - RAIL + .005, UPRIGHT = 88, FLAT = 3;
const LEAF = (PIN - FOOT) / 2 / Math.sin(UPRIGHT * RAD), span = a => 2 * LEAF * Math.sin(a * RAD), KNEE = FOOT + (PIN - FOOT) / 2, DOWN = PIN - FOOT - span(FLAT); // how far the rail comes down
const SEAT = KNEE + .040, THICK = .024; // top of the seats raised, and how thick
const IN = .022, STANDS = [.34, 1.01, 1.60, 2.28, 3.00, 3.55].flatMap(x => [x, -x]), THWARTS = [0, .89, 1.80, 2.66].flatMap(x => x ? [x, -x] : [x]);
const BEAM = 2.42, PROP = {foot: .70, up: .022, top: .055}, PROPTOP = TOP - .046 - .012, LEAN = Math.atan2(PROPTOP - PROP.up, PROP.foot - PROP.top) / RAD;
const BANDS = 6, LOW = -.018, HIGH = TOP - RAIL + .030, STEP = (HIGH - LOW) / BANDS; // of canvas, one over the other when folded
// The order of it: Schiffbau 1904. The cross beams are lifted and take rail,
// canvas and seats with them; the seats go down on their catches and lock the
// knees; the props are pressed in under the beams.
const T1 = .62, T2 = .80, soft = t => { const k = clamp(t); return k * k * (3 - 2 * k); }, stage = evenly(0, 1, 100);
const lean = r => FLAT + (UPRIGHT - FLAT) * (.5 * soft(r / T1) + .5 * clamp(r / T1)), rise = r => span(lean(r)) - span(UPRIGHT);
const seatAt = r => rise(r) + PIN + .009 - (SEAT - THICK), law = f => stage.map(r => [r, +f(r).toFixed(6)]);

// --- oars -------------------------------------------------------------------------------
const OAR = 3.96, INBOARD = .95, PULL = [1.35, .02, -1.32].flatMap(x => [1, -1].map(s => ({x, s, y: wide(x) + .004, z: deck(x) + TOP + .075}))), circle = f => evenly(0, 360, 24).map(a => [a, f(a * RAD)]);

const parts = {
  hull: {slide: [0, 0, 1], still: 'the whole boat: the falls and the sea carry her, launch.mjs'},
  raise: {slide: [0, 0, 1], hidden: true, zero: 1}, rail: {slide: [0, 0, 1]}, seats: {slide: [0, 0, 1]}, stowed: {slide: [0, 0, 1], on: 'seats', still: 'oars lashed on the seats'}, chocks: {slide: [0, 0, 1], still: 'stand on the deck'},
  stroke: {turn: [0, 0, 1], at: [0, 0, 1], hidden: true},
}, links = [{name: 'lifted by the beams', cam: ['raise', 'rail'], law: law(rise)}, {name: 'seats lifted, then down on the catches', cam: ['raise', 'seats'], law: law(r => r < T1 ? seatAt(r) : seatAt(1) * (1 - soft((r - T1) / (T2 - T1))))}], touch = [];
for (let k = 1; k < BANDS; k++) { parts['canvas-' + k] = {slide: [0, 0, 1]}; links.push({name: 'canvas ' + k, cam: ['raise', 'canvas-' + k], law: law(r => rise(r) / DOWN * STEP * k)}); for (let j = 1; j < k; j++) touch.push(['canvas-' + j, 'canvas-' + k, 'one cloth, fold upon fold']); }
const stand = STANDS.flatMap(x => [1, -1].map(s => ({x, s, y: wide(x) - IN - slant(x), z: deck(x)})));
stand.forEach(({x, s, y, z}, i) => {
  const n = i + 1; parts['leg-' + n] = {turn: [s, 0, 0], at: [x, s * y, z + FOOT]}; parts['arm-' + n] = {turn: [-s, 0, 0], at: [x, s * y, z + PIN], on: 'rail'};
  for (const k of ['leg-', 'arm-']) links.push({name: k + n, cam: ['raise', k + n], law: law(r => UPRIGHT - lean(r))});
  touch.push(['leg-' + n, 'arm-' + n, 'the knee', {at: [x, s * (y - LEAF * Math.cos(UPRIGHT * RAD)), z + KNEE], on: 'leg-' + n, r: .05}], ['leg-' + n, 'hull', 'hinge on the deck', {at: [x, s * y, z + FOOT], r: .06}], ['arm-' + n, 'rail', 'hinge under the rail', {at: [x, s * y, z + PIN], on: 'rail', r: .06}], ['leg-' + n, 'seats', 'the catch', {at: [x, s * (y - .02), z + KNEE], r: .06}]);
});
const props = [1, -1].flatMap(e => [1, -1].map(s => ({x: e * BEAM + s * .016, e, s, z: deck(BEAM)})));
props.forEach(({x, s, z}, i) => { const k = 'prop-' + (i + 1); parts[k] = {turn: [s, 0, 0], at: [x, s * PROP.foot, z + PROP.up]}; links.push({name: k, cam: ['raise', k], law: law(r => LEAN * (1 - soft((r - T2) / (1 - T2))))}); touch.push([k, 'hull', 'hinge on the deck', {at: [x, s * PROP.foot, z + PROP.up], r: .05}], [k, 'rail', 'its track under the beam', {at: [x, s * PROP.top, z + PROPTOP], on: 'rail', r: .06}]); });
const SLING = {y: .25, z: deck(SIZE.hooks) + .012}; for (const [n, e] of [['fore', 1], ['aft', -1]]) { parts['sling-' + n] = {stretch: [0, 0, 1], at: [e * SIZE.hooks, 0, SLING.z], length: SIZE.ring - SLING.z}; touch.push(['sling-' + n, 'hull', 'its eyes', {at: [e * SIZE.hooks, 0, SLING.z], r: .34}]); }
links.push({name: 'both slings', cam: ['sling-fore', 'sling-aft'], law: [[-1, -1], [1, 1]]});
PULL.forEach(({x, s, y, z}, i) => { const n = i + 1, at = [x, s * y, z]; parts['swing-' + n] = {turn: [0, 0, -s], at, hidden: true}; parts['oar-' + n] = {turn: [-s, 0, 0], at, on: 'swing-' + n}; links.push({name: 'sweep ' + n, cam: ['stroke', 'swing-' + n], law: circle(a => 31 * Math.sin(a)), round: true}, {name: 'dip ' + n, cam: ['stroke', 'oar-' + n], law: circle(a => 6 * (1 - Math.cos(a))), round: true}); touch.push(['oar-' + n, 'rail', 'crutch', {at, r: .12}]); });
parts['oar-steer'] = {slide: [0, 0, 1], still: 'held by the man who steers'}; touch.push(['oar-steer', 'rail', 'crutch over the stern', {at: [-X1 + .12, 0, deck(X1) + TOP + .06], r: .2}]);
for (const [k, q] of Object.entries(parts)) if (k !== 'hull' && !q.on) q.on = 'hull';
const gear = works({
  driver: {part: 'raise', unit: 'metres', from: 0, to: 1, rest: 1, secs: 60, by: 'four men at the cross beams, then at the seats and the props'},
  drives: {
    sling: {part: 'sling-fore', unit: 'metres', from: -(SIZE.ring - SLING.z) * .94, to: 0, rest: 0, secs: 2, by: 'hand, to the hook of the fall'},
    row: {part: 'stroke', unit: 'turns', from: 0, to: 1, rest: 0, secs: 2.6, runs: 23, by: 'the men at the oars'},
  }, parts, links, touch,
});

// --- drawing ----------------------------------------------------------------------------
const WHITE = 'store/gloss-white~1', DARK = 'store/brown-paint', CLOTH = 'store/canvas', FENDER = 'store/canvas-painted', PINE = 'store/pine-scrubbed', SEATWOOD = 'store/pine-varnished', ASH = 'store/ash', ZINC = 'store/galvanised', LINE = 'store/rope-tarred', MANILA = 'store/rope-manila', IRON = 'store/iron-scale';
const FORM = {near: {us: 44, tube: 10, n: 8, wave: 6, links: true, loop: 6}, plain: {us: 24, tube: 7, n: 5, wave: 3, links: false, loop: 4}, far: {us: 10, tube: 4, n: 3, wave: 1}};
const spread = n => evenly(-1, 1, n).map(t => Math.sin(t * Math.PI / 2 * .8) / Math.sin(Math.PI / 2 * .8)); // closer toward the ends
// A bar along her side, at a place given by [out from the edge of the deck, up from it].
// It runs on past the end of the deck, over the post, where a block closes it.
const OUT = .052, over = us => [-X1 - OUT, ...us.map(u => u * X1), X1 + OUT];
const bar = (g, us, s, sec) => { const at = x => { const y = wide(x), z = deck(x); return sec.map(([o, h]) => [x, s * Math.max(.004, y + o), z + h]); }; run(g, over(us), at, {flip: s < 0}); };
const endBlock = (g, z0, z1, w) => { for (const e of [1, -1]) { const x = [e * (X1 + OUT), e * (END + .001)].sort((a, b) => a - b), z = deck(X1); g.box([x[0], -w, z + z0], [x[1], w, z + z1], {step: 9}); } };
const box = (y0, y1, z0, z1) => [[y1, z1], [y0, z1], [y0, z0], [y1, z0]];

function hull(g, f, far) {
  const us = spread(f.us), n = far ? 3 : STRAKES, lap = .013; g.mat(WHITE);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, row = (v, o) => us.map(u => side(s, F.off(u, v, o * (1 - Math.abs(u) ** 10)))), own = far ? 0 : lap;
    g.loft([row(a, own), ...(far || i > 5 && f.wave < 4 ? [] : [row((a + b) / 2, own * .5)]), row(b, 0)], {flip: s > 0}); if (i && !far) g.loft([row(a, 0), row(a, own)], {flip: s > 0});
  }
  // Keel and both posts, one outline; an iron band along the foot.
  const r = .30, out = [[-END, deck(X1) - .02], [-END, r]]; const bow = []; for (let i = 0; i <= (far ? 2 : 6); i++) { const a = i / (far ? 2 : 6) * 90 * RAD; bow.push([END - r + r * Math.cos(a), r - r * Math.sin(a)]); }
  const inner = [[X1 - .03, deck(X1) - .02], [X1 - .04, r + .06], [X1 - .16, .17], [X1 - .36, KEEL + .03]], ring = [...out, ...bow.map(([x, z]) => [-x, z]).slice(1), ...[...bow].reverse(), [END, deck(X1) - .02], ...inner, ...[...inner].reverse().map(([x, z]) => [-x, z])];
  plate(g, ring, -.029, .029); if (far) return;
  g.mat(IRON); g.box([-END + r + .02, -.024, -.003], [END - r - .02, .024, .004], {step: 9});
  g.mat('store/brass-dull'); for (const x of [2.05, -2.05]) { const y = .12, z = KEEL + .001; g.tube([[x, y, z - .012], [x, y, z + .02]], .022, f.n + 3, {caps: true}); }
}
// The deck: planks fore and aft with open seams, upon the cork cases.
function floor(g, f, far) {
  const us = spread(far ? 8 : f.us / 2), fit = (y0, y1, dz) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (wide(m * X1) - .012 > y0) a = m; else b = m; } return us.map(u => { const x = u * a * X1, w = Math.max(y0, wide(x) - .012); return [x, Math.min(y0, w), Math.min(y1, w), deck(x) + dz]; }); };
  g.mat(far ? PINE : DARK); for (const s of [1, -1]) { const q = fit(0, 9, far ? 0 : -.012); g.loft([1, 2].map(k => q.map(p => [p[0], s * p[k], p[3]])), {flip: s < 0}); }
  if (far) return; g.mat(PINE); const W = .127, GAP = .011;
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const y0 = i ? i * (W + GAP) - W / 2 : 0, y1 = i * (W + GAP) + W / 2, q = fit(y0, y1, 0); if (y0 > 1.2) break; g.loft([1, 2].map(k => q.map(p => [p[0], s * p[k], p[3]])), {flip: s < 0, uv: (k, j) => [s * q[j][k + 1], q[j][0] + i * .37]}); if (f.wave > 2 && i) g.loft([[-.012, 1], [0, 1]].map(([d, k]) => q.map(p => [p[0], s * p[k], p[3] + d])), {flip: s < 0}); }
}
const ROLL = {r: .078, down: -.102, end: X1 - .34}; // it ends short of the posts: D
const rollAt = x => { const u = uOf(x), thin = 1 - .55 * (Math.abs(x) / ROLL.end) ** 10; return {p: [x, F.off(u, .80, 0)[1] + ROLL.r * thin + .004, deck(x) + ROLL.down], r: ROLL.r * thin}; };
function edge(g, f, far) {
  // Dark batten over the edge of canvas and deck; the fender under it, in white
  // canvas, lashed round and round, with a line looped along it.
  g.mat(DARK); for (const s of [1, -1]) { bar(g, spread(f.us), s, box(.027, .044, -.030, .018)); if (!far) bar(g, spread(f.us), s, box(-.004, .027, -.030, -.020)); } endBlock(g, -.030, .018, .073);
  for (const s of [1, -1]) { g.mat(FENDER); const q = spread(f.us).map(u => rollAt(u * ROLL.end)); g.tube(q.map(k => side(s, k.p)), t => q[Math.round(t * (q.length - 1))].r, f.tube, {caps: !far}); if (far) continue;
    g.mat(LINE); const at = evenly(-3.72, 3.72, 12), hold = []; for (const x of at) { const {p, r} = rollAt(x), m = f.tube + 2, rr = r + .004; g.tube(Array.from({length: m + 1}, (_, i) => { const a = i / m * TAU; return side(s, [p[0], p[1] + rr * Math.cos(a), p[2] + rr * Math.sin(a)]); }), .006, 3 + (f.wave > 2 ? 2 : 0)); hold.push([p[0], p[1] + rr, p[2] + .01]); }
    g.mat(MANILA); for (let i = 1; i < hold.length; i++) g.tube(evenly(0, 1, f.loop).map(t => { const a = hold[i - 1], b = hold[i], x = mix(a[0], b[0], t), k = rollAt(x), dip = .075 * 4 * t * (1 - t); return side(s, [x, k.p[1] + (k.r + .008) * Math.cos(dip / k.r), k.p[2] - (k.r + .008) * Math.sin(dip / k.r) + .01]); }), .006, 3 + (f.wave > 2 ? 2 : 0)); }
}
function rail(g, f, far) {
  const us = spread(f.us); g.mat(DARK);
  for (const s of [1, -1]) { if (far) { bar(g, us, s, box(-.03, .0415, TOP - RAIL, TOP)); continue; } bar(g, us, s, box(.027, .0415, TOP - RAIL, TOP - .038)); bar(g, us, s, box(-.035, .0415, TOP - .038, TOP)); }
  endBlock(g, TOP - RAIL, TOP, .071); if (!far) for (const e of [1, -1]) { const x = [e * (X1 - .20), e * (X1 + OUT)].sort((a, b) => a - b), z = deck(X1) + TOP; g.box([x[0], -.022, z - .036], [x[1], .022, z - .003], {step: 9}); } // the ends, over the posts
  if (far) return;
  for (const e of [1, -1]) { // the beams she is raised by, their tracks, and the tie to the rail
    const x = e * BEAM, y = wide(BEAM) - .04, z = deck(BEAM) + TOP; g.mat(SEATWOOD); g.box([x - .055, -y, z - .040], [x + .055, y, z - .006], {step: 9, bevel: f.wave > 2 ? .005 : 0});
    g.mat(ZINC); for (const s of [1, -1]) { g.box([x - .035, Math.min(s * .03, s * .13), z - .052], [x + .035, Math.max(s * .03, s * .13), z - .045], {step: 9}); g.box([x - .03, Math.min(s * (y - .12), s * (y + .03)), z - .008], [x + .03, Math.max(s * (y - .12), s * (y + .03)), z + .003], {step: 9}); }
  }
  g.mat(ZINC); for (const {x, s, y, z} of PULL) { g.tube([[x, s * y, z - .10], [x, s * y, z - .035]], .009, f.n, {caps: true}); g.tube(evenly(-1, 1, f.n + 1).map(t => { const a = t * 100 * RAD; return [x + .034 * Math.sin(a), s * y, z - .001 - .034 * Math.cos(a)]; }), .007, f.n); }
}
function canvas(g, f, k) {
  // Its folds lie along her, as they do on D: each band hangs in from the last.
  const us = spread(f.us), rows = f.wave + 1, z0 = LOW + k * STEP; g.mat(CLOTH);
  // Every fold keeps within the 4 mm between one band and the next.
  // The inner face of a cloth lies .002 behind its outer one (loft, `both`): the lowest fold, which is
  // fast to the hull, stands in by as much, so that the next one slides over its slack and not through it.
  const lay = k ? .001 + .0036 * k : -.001, end = X1 + .026 + .0036 * k, xs = [-end, ...us.map(u => u * X1), end], high = STEP + (k < BANDS - 1 ? .006 : 0);
  const slack = (x, t, s) => f.wave < 2 ? 0 : Math.max(0, .003 * Math.max(0, .45 + .75 * Math.sin(x * 1.15 + k * 1.9 + 2 * s)) * Math.sin(Math.PI * t) * (.5 + .5 * Math.sin(3 * Math.PI * t + 1.3 * Math.sin(x * 1.7 + k * 2.3 + s) + .8 * Math.sin(x * 4.1 - k + 2 * s))));
  for (const s of [1, -1]) g.loft(evenly(0, 1, rows - 1).map(t => xs.map(x => [x, s * (wide(x) + lay + (k ? .0034 * t : 0) + slack(x, t, s)), deck(x) + z0 + high * t])), {flip: s > 0, both: true});
  for (const e of [1, -1]) { const y = wide(X1) + lay; for (const back of [false, true]) g.quad([e * end, -y, deck(X1) + z0], [0, 2 * y, 0], [0, 0, high], {step: 9, back}); }
}
function seats(g, f) {
  const us = spread(f.us).map(u => u * .955), IN1 = IN + .018, w = .27, z = x => deck(x) + SEAT; g.mat(SEATWOOD);
  for (const s of [1, -1]) run(g, us, u => { const x = u * X1, o = Math.max(.012, wide(x) - IN1 - 2 * slant(x)), i = Math.max(.004, o - w); return [[o, 0], [i, 0], [i, -THICK], [o, -THICK]].map(([y, d]) => [x, s * y, z(x) + d]); }, {flip: s < 0});
  for (const x of THWARTS) { const y = q => Math.max(.01, wide(q) - IN1 - w + .003), a = y(x - .115), b = y(x + .115); board(g, [[x - .115, -a, z(x - .115)], [x + .115, -b, z(x + .115)], [x + .115, b, z(x + .115)], [x - .115, a, z(x - .115)]], THICK, {under: true}); }
}
function oar(g, f, c, d, flat, inboard, far) {
  const at = l => add(c, mul(unit(d), l)), n = far ? 3 : f.n + 1, loom = [[-inboard, .014], [-inboard + .16, .016], [-inboard + .18, .024], [.1, .026], [OAR - inboard - .92, .020]]; g.mat(ASH);
  g.tube(loom.map(([l]) => at(l)), t => loom[Math.round(t * (loom.length - 1))][1], n, {caps: !far});
  const D = unit(d), A = unit(sub(flat, mul(D, D[0] * flat[0] + D[1] * flat[1] + D[2] * flat[2]))), N = cross(D, A), sec = [[OAR - inboard - .94, .021, .019], [OAR - inboard - .60, .062, .010], [OAR - inboard, .068, .006]].map(([l, a, b]) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([p, q]) => add(at(l), add(mul(A, p * a), mul(N, q * b)))));
  g.loft(sec, {closeU: true, both: true});
}
const EYE = .068; // height of the eyes in the deck for her gripes
// Where she stands on the deck: her chocks and the eyes of her gripes.
export const feet = () => ({chocks: [1.70, -1.70].flatMap(x => [.95, -.95].map(y => [x, y])), eyes: [2.05, -2.05].flatMap(x => [1, -1].map(s => [x, s * (rollAt(x).p[1] + rollAt(x).r + .02)]))});
function cover(g, f, far) {
  // Over the folded boat: up on seats and beams, down outside the rail, tied below.
  const us = spread(f.us), up = SIZE.folded - SIZE.deck, m = far ? 4 : f.wave > 2 ? 14 : 8, wave = u => -.011 + .011 * Math.cos(u * 23) + .007 * Math.cos(u * 9.1 + 1); g.mat(FENDER); // painted, as the covers of the 30 ft boats; it sags between the thwarts
  g.loft(evenly(-1, 1, m).map(v => us.map(u => { const x = u * (X1 + .045), w = wide(x) + .045; return [x, v * w, deck(x) + up + .012 + .055 * (1 - Math.abs(v) ** 2.2) * (1 - u ** 8) + wave(u) * (1 - v * v)]; })));
  for (const s of [1, -1]) g.loft([[.045, .012], [.052, -.03], [.055, -.115]].slice(far ? 1 : 0).map(([o, h], i, l) => us.map(u => { const x = u * (X1 + .045); return [x, s * (wide(x) + o + (i === l.length - 1 ? .006 * Math.cos(u * 41) : 0)), deck(x) + up + (far && !i ? .012 : h)]; })).reverse(), {flip: s > 0, both: false});
  for (const e of [1, -1]) { const x = e * (X1 + .045), w = wide(x) + .05, z = deck(x) + up; g.quad([x, -w, z - .115], [0, 2 * w, 0], [0, 0, .127], {step: 9, back: e < 0}); }
  if (far) return; g.mat(MANILA);
  for (const s of [1, -1]) for (const x of evenly(-3.85, 3.85, f.wave > 2 ? 14 : 10)) { const q = rollAt(x); g.tube([[x, s * (wide(x) + .057), deck(x) + up - .09], [x + .02, s * (q.p[1] + q.r * .9), deck(x) - .03], [x + .02, s * (q.p[1] + q.r + .008), q.p[2]]], .005, 3); }
  // Gripes: a rope over her at two places, set up to eyes in the deck.
  g.mat(LINE); for (const x of [2.05, -2.05]) for (const o of [-.02, .02]) { const w = wide(x), z = deck(x) + up, q = rollAt(x), half = [[0, z + .078], [w * .6, z + .062], [w + .05, z + .012], [w + .068, z - .11], [q.p[1] + q.r + .012, q.p[2] + .01], [q.p[1] + q.r + .02, .16], [q.p[1] + q.r + .02, EYE - .012]], lay = (y, h) => [x + (h < .1 ? o * .3 : h < .17 ? o * .5 : o), y, h]; g.tube([...half.map(([y, h]) => lay(-y, h)).reverse(), ...half.slice(1).map(([y, h]) => lay(y, h))], .011, f.n); }
  // Both parts go through the eye and are seized together over it.
  for (const x of [2.05, -2.05]) for (const s of [1, -1]) { const y = s * (rollAt(x).p[1] + rollAt(x).r + .02); g.tube([.090, .100, .150, .160].map(h => [x, y, h]), t => t > .1 && t < .9 ? .025 : .018, f.n + 2, {caps: true}); }
  g.mat(ZINC); for (const x of [2.05, -2.05]) for (const s of [1, -1]) { const y = s * (rollAt(x).p[1] + rollAt(x).r + .02); g.box([x - .05, y - .035, 0], [x + .05, y + .035, .010], {step: 9}); g.tube([[x - .035, y, .01], [x - .03, y, EYE - .018], [x, y, EYE], [x + .03, y, EYE - .018], [x + .035, y, .01]], .009, f.n); }
}
function chocks(g) { g.mat(WHITE); for (const x of [1.70, -1.70]) for (const s of [1, -1]) { const y = [.10, .50, .80, .95], under = q => F.floor(x, q) - .040; for (let i = 0; i < 3; i++) { const a = y[i], b = y[i + 1], q = [[a, 0], [b, 0], [b, Math.max(.02, under(b))], [a, Math.max(.02, under(a))]].map(([v, h]) => [s * v, h]), fr = q.map(([v, h]) => [x + .05, v, h]), bk = q.map(([v, h]) => [x - .05, v, h]); cap(g, fr, [1, 0, 0]); cap(g, bk, [-1, 0, 0]); cap(g, [fr[2], fr[3], bk[3], bk[2]], [0, 0, 1]); if (i === 2) cap(g, [fr[1], fr[2], bk[2], bk[1]], [0, s, 0]); if (!i) cap(g, [fr[0], fr[3], bk[3], bk[0]], [0, -s, 0]); } } }
function sling(g, f, e) {
  const n = f.n, x = e * SIZE.hooks, z = SLING.z, top = SIZE.ring; g.mat(ZINC);
  g.tube(Array.from({length: 2 * n + 1}, (_, i) => { const a = i / (2 * n) * TAU; return [x + .001, .045 * Math.sin(a), top + .035 - .045 + .045 * Math.cos(a) - .025]; }), .010, n);
  for (const s of [1, -1]) { const a = [x, s * SLING.y, z + .012], b = [x, s * .012, top - .075], d = sub(b, a), l = Math.hypot(...d), D = unit(d), N = [1, 0, 0], M = cross(D, N);
    if (!f.links) { g.tube([a, b], .010, 4); continue; }
    const k = Math.round(l / .052); for (let i = 0; i < k; i++) { const c = add(a, mul(D, l * (i + .5) / k)), W = i % 2 ? N : M, h = l / k / 2 + .007; g.tube(Array.from({length: 9}, (_, j) => { const t = j / 8 * TAU; return add(c, add(mul(D, h * Math.cos(t) * (Math.abs(Math.cos(t)) > .5 ? 1 : 1)), mul(W, .017 * Math.sin(t)))); }), .0055, 4); } }
}

export default {
  name: 'lifeboat-collapsible', label: 'Engelhardt collapsible boat, one of four',
  evidence: 'McAlister order book no. 4, Titanic, February 1912 (28 ft by 8 ft 6 by 3 ft 1); her own boats: D nearing Carpathia (NARA 278338), B upside down (Mackay-Bennett), A folded (Oceanic); Schiffbau 1904 and 1913 for the construction', status: 'maker',
  note: 'Length, breadth and depth are the maker’s order. Clinker bottom, white, canvas, dark rail, fender and lashings: the three photographs. Hinged supports, seats that lock them, beams and props: drawings of the same patent, of 20 and 30 ft boats. Number of supports and thwarts, cover, gripes and chocks, colours within are inferred.',
  photos: [
    {file: 'found/lifeboat-collapsible/hahn_05.jpg', crop: [40, 40, 600, 312], note: 'D nearing Carpathia, 15 April 1912', light: 'day'},
    {file: 'found/lifeboat-collapsible/hahn_06.jpg', crop: [0, 0, 600, 302], note: 'A hoisted by Oceanic, May 1912, folded', light: 'day'},
    {file: 'found/lifeboat-collapsible/b-mackay-bennett.gif', crop: [560, 600, 1720, 1340], note: 'B upside down, April 1912', light: 'day'}],
  mount: 'floor', budget: 18000, wear: 2, material: 'store/gloss-white',
  options: {form: 'plain', cover: true, trim: 0} /* degrees her bow is up, as the deck or roof under her rises: chocks and gripes go with her */, forms: {near: {with: {form: 'near'}, at: 2, budget: 43000}, far: {with: {form: 'far'}, at: 40, budget: 2900}},
  look: [2.9, 1.0, 1.25],
  works: gear, joints: {'hook-fore': [SIZE.hooks, 0, SIZE.ring], 'hook-aft': [-SIZE.hooks, 0, SIZE.ring]},
  draw(g, p) {
    if (p.with.trim) return g.at(place(0, 0, 0, 0, {tilt: -p.with.trim * RAD}), () => this.assemble(g, p));
    this.assemble(g, p);
  },
  assemble(g, p) {
    const o = p.with, far = o.form === 'far', near = o.form === 'near', f = FORM[near ? 'near' : far ? 'far' : 'plain'], covered = o.cover;
    // Covered she is still: folded, and drawn so.
    p.move('hull', () => { hull(g, f, far); edge(g, f, far); if (covered) { cover(g, f, far); if (!far) chocks(g); return; } floor(g, f, far); canvas(g, f, 0);
      if (!far) { g.mat(ZINC); for (const {x, s, y, z} of stand) g.box([x - .035, s * y - .02, z], [x + .035, s * y + .02, z + .005], {step: 9}); for (const {x, s, z} of props) g.box([x - .014, s * PROP.foot - .03, z], [x + .014, s * PROP.foot + .03, z + .008], {step: 9}); for (const e of [1, -1]) for (const s of [1, -1]) g.box([e * SIZE.hooks - .05, s * SLING.y - .05, deck(SIZE.hooks)], [e * SIZE.hooks + .05, s * SLING.y + .05, SLING.z], {step: 9}); } });
    // Every part is named, though covered or from afar not all of them are drawn.
    const open = (name, draw) => p.move(name, () => { if (!covered) draw(); }), close = (name, draw) => p.move(name, () => { if (!covered && !far) draw(); });
    close('chocks', () => chocks(g));
    open('rail', () => rail(g, f, far)); for (let k = 1; k < BANDS; k++) open('canvas-' + k, () => canvas(g, f, k)); open('seats', () => seats(g, f));
    PULL.forEach(({x, s, y, z}, i) => open('oar-' + (i + 1), () => oar(g, f, [x, s * y, z], [0, s, -.10], [1, 0, 0], INBOARD, far)));
    open('oar-steer', () => oar(g, f, [-X1 + .10, 0, deck(X1) + TOP + .10], [-1, .05, -.34], [0, 0, 1], 1.35, far));
    close('stowed', () => { const z = deck(1.8) + SEAT + .028; PULL.forEach((_, i) => { const e = i % 2 ? 1 : -1; oar(g, f, [e * .02, (i - 2.5) * .10 + (i > 2 ? .12 : -.12), z], [e, 0, 0], [0, 1, 0], OAR / 2); }); });
    stand.forEach(({x, s, y, z}, i) => {
      // As they stand raised: from the hinge on the deck to the knee, and on to the rail.
      const c = Math.cos(UPRIGHT * RAD), a = [x, s * y, z + FOOT], k = [x, s * (y - LEAF * c), z + KNEE], b = [x, s * y, z + PIN], strap = (p0, p1, x0, x1, w) => { const q = [p0, p1].map(p => [[x0, -w], [x1, -w], [x1, w], [x0, w]].map(([dx, dy]) => [p[0] + dx, p[1] + dy, p[2]])); for (let j = 0; j < 4; j++) { const r = [q[0][j], q[0][(j + 1) % 4], q[1][(j + 1) % 4], q[1][j]], m = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]][j]; cap(g, r, m); } cap(g, q[1], [0, 0, 1]); if (near) cap(g, q[0], [0, 0, -1]); };
      close('leg-' + (i + 1), () => { g.mat(WHITE); strap(a, k, -.017, .017, .005); g.mat(ZINC); if (near) g.tube([[x - .032, k[1], k[2]], [x + .032, k[1], k[2]]], .006, 5, {caps: true}); g.box([x - .017, Math.min(k[1], k[1] - s * .017), k[2] + .002], [x + .017, Math.max(k[1], k[1] - s * .017), k[2] + .011], {step: 9}); }); // with the catch for the seats
      close('arm-' + (i + 1), () => { g.mat(WHITE); for (const e of [1, -1]) strap(k, b, e > 0 ? .018 : -.032, e > 0 ? .032 : -.018, .005); });
    });
    props.forEach(({x, s, z}, i) => close('prop-' + (i + 1), () => { g.mat(ZINC); g.tube([[x, s * PROP.foot, z + PROP.up], [x, s * PROP.top, z + PROPTOP]], .011, f.n, {caps: true}); }));
    for (const [n, e] of [['fore', 1], ['aft', -1]]) close('sling-' + n, () => sling(g, f, e));
  },
};
