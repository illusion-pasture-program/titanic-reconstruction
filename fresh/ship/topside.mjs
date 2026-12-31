// What stands on the open decks: rails, the solid breastwork, ventilators,
// trunks, gratings and skylights. Every fitting with its place, size and source
// is in crew/briefs/topside.md. Walls belong to the houses, funnels to
// funnels.mjs, and the fan itself, scroll and motor, is `prop/sirocco-fan`.
import {place, mix, sub} from './core.mjs';
import {plan, deckZ, inside, afterEdge, ENTRANCE} from './plan.mjs';
import {HEADS} from './photo-places.mjs'; // before anything reads a place from the plan
import {opening} from './funnels.mjs';
import {readings} from './readings.mjs';
import {sheet, edgeHalf} from './sheets.mjs';
import {middle} from './steel.mjs';
import {binnacle, foreTop} from './front.mjs';
import {NEW} from './bridge/switch.mjs';
import {berth} from './boats.mjs';
import {SETS} from './props/_davit-welin.mjs';
import {LEAN} from './props/deck-chair.mjs';
import {NEW as WINCHES} from './winch-places.mjs';

const NARA = 'NARA 5722336', BOOK = 'modern model book, b122 to b142', TAU = Math.PI * 2;
const WHITE = 'store/gloss-white~1', TEAK = 'store/teak-scrubbed', DARK = 'store/teak', VOID = 'store/void', IRON = 'store/iron-japanned~2', GLASS = 'glass', BRONZE = 'store/bronze-dark';
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const z = x => deckZ('boat', x), house = plan.houses.boat;
const twice = (s, draw) => { const m = s.material; draw(s, -1); s.material = m; s.at(place(0, 0, 0, 0, {mirror: true}), () => draw(s, 1)); s.material = m; };

// The roof over the forward staircase is higher than the plan's room says: the
// ceiling is at 2.87 (board #2416). front.mjs draws it so.
const RISE = {'grand-entrance': ENTRANCE};
// The height of whatever lies uppermost at a point: deck, raised roof or house.
export function surface(x, y) {
  const on = house.platforms.filter(p => !p.interior && p.id !== 'compass-platform' && inside(p.ring, x, y)).map(p => p.rise);
  const roof = house.roofs.filter(r => x >= r.a && x <= r.b && y >= r.lo && y <= r.hi).map(r => (RISE[r.id] ?? r.rise) + .06);
  return z(x) + Math.max(0, ...on, ...roof);
}

// A kind with a plainer form for the distance. `draw(g, far)` draws both; the
// page changes over where the thing looks as it does `at` metres away on a
// screen 1080 high with a view of 60 degrees, as for the objects of props/.
export function twoForms(s, name, about, at, draw) {
  s.kind(name, about, g => draw(g, false)); s.kind(name + '.far', {...about, label: `${about.label ?? name}, from afar`}, g => draw(g, true));
  const near = s.kinds?.byId.get('kind/' + name), far = s.kinds?.byId.get(`kind/${name}.far`); if (!near || !far || near.forms) return name;
  near.forms = {far: {kind: name + '.far', px: +(Math.hypot(...near.hi.map((v, i) => v - near.lo[i])) * 935.3 / at).toFixed(1)}};
  return name;
}

// ---------------------------------------------------------------- rails

// Evenly spaced: .31, .63 and .96 in st0394.
const levels = (h, bars) => Array.isArray(bars) ? bars : Array.from({length: bars}, (_, k) => (k + 1) / bars * h);
// One stanchion: palm on the deck, tapered post, a ball where each rod passes.
// `bare`: it goes down the face of a coaming and has no palm.
// `down`: how far under the measured foot of the rail the deck lies that it stands on.
// `stout`: radius at the foot where it is not the common .019. Rau's plate has post, ball and rod of the
// boat deck in the proportions of these (1.7 rods, 2.8, 1); the posts of the poop are another pattern.
function stanchion(s, h, bars, wood, bare, down = 0, stout = .019) {
  const at = levels(h, bars), name = `topside/stanchion-${Math.round(h * 100)}-${Array.isArray(bars) ? at.map(v => Math.round(v * 100)).join('-') : bars}${wood ? 'w' : ''}${bare ? 'b' : ''}${down ? 'd' + Math.round(down * 1000) : ''}${stout > .019 ? 's' + Math.round(stout * 1000) : ''}`;
  return twoForms(s, name, {label: 'Rail stanchion', material: WHITE, evidence: 'st0394 and st0402: ball joints; sizes by proportion', status: 'inferred'}, 16, (g, far) => {
    if (far) { g.tube([[0, 0, -down], [0, 0, h - (wood ? .03 : 0)]], stout, 4); return; }
    if (!bare) g.turn([[stout + .033, -down], [stout + .033, .012 - down], [stout + .007, .03 - down], [stout, .06 - down]], 7);
    const ball = Math.max(.0295, stout + .005);
    g.tube([[0, 0, bare ? 0 : .05 - down],[0, 0, h - (wood ? .03 : 0)]], t => stout > .019 ? stout : mix(.019, .014, t), 6);
    for (const v of at) if (!(wood && v === at.at(-1))) g.at(place(0, 0, v), () => g.turn([[.015, -.027], [ball, -.011], [ball, .011], v === at.at(-1) ? [.008, .0185] : [.015, .027]], 7)); // open where post or rod fills it
    if (wood) g.turn([[.014, h - .1], [.03, h - .045], [.036, h - .03]], 8);
  });
}
// A path with its corners rounded to radius `r`, or less where a run is short.
export function rounded(path, r, n = 6) {
  return path.flatMap((p, i) => {
    const a = path[i - 1], b = path[i + 1]; if (!a || !b) return [p];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2), A = p.map((v, j) => mix(v, a[j], k / la)), B = p.map((v, j) => mix(v, b[j], k / lb));
    return range(0, 1, n).map(t => p.map((v, j) => A[j] * (1 - t) ** 2 + 2 * v * t * (1 - t) + B[j] * t ** 2));
  });
}
// Rail along a path of [x, y, z]. `bars` counts the top one, or gives their
// heights. `wood` gives it the heavy round top of the after ends, or names the
// wood; `toe` a plate along its foot; `curved` sets the stanchions evenly along
// the whole path and not at each corner; `back` keeps the posts so far from a corner,
// where the rods meet bare; `bare` posts have no palm.
export function rail(g, path, {h = .96, bars = 3, every = 1.45, wood = false, thick = .04, toe = 0, curved = false, back = 0, bare = false, only, posts, down = 0, stout} = {}) {
  // `only`: 'rods' without the posts, 'posts' without the rods, 'far' the rods from afar.
  const at = levels(h, bars), post = only === 'rods' || only === 'far' ? null : stanchion(g, h, bars, !!wood, bare, down, stout);
  if (only !== 'posts') at.forEach((v, i) => {
    const top = i === at.length - 1;
    g.mat(top && wood ? wood === true ? TEAK : wood : WHITE);
    g.tube(path.map(p => [p[0], p[1], p[2] + v]), top ? wood ? thick : .019 : .011, only === 'far' ? top && wood ? 5 : 3 : top && wood ? 10 : 6, {caps: only !== 'far'});
  });
  if (toe && only !== 'posts') { g.mat(WHITE); g.mould([[-.006, .02], [.006, .02], [.006, toe], [-.006, toe], [-.006, .02]], path); }
  if (!post) return;
  // `posts`: their feet, one by one, where a photograph shows each.
  if (posts) { for (const p of posts) g.put(post, ...p); return; }
  let last = null;
  const stand = p => { if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < .3) return; last = p; g.put(post, ...p); };
  if (curved) {
    const far = [0]; for (let i = 1; i < path.length; i++) far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const n = Math.max(1, Math.round(far.at(-1) / every));
    for (let j = 0; j <= n; j++) { const d = far.at(-1) * j / n; let i = 1; while (i < path.length - 1 && far[i] < d) i++; stand(path[i - 1].map((v, k) => mix(v, path[i][k], (d - far[i - 1]) / (far[i] - far[i - 1])))); }
    return;
  }
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (back && l < 2.2 * back) continue;
    const t0 = back && i > 1 ? back / l : 0, t1 = back && i < path.length - 1 ? 1 - back / l : 1, n = Math.max(1, Math.round(l * (t1 - t0) / every));
    for (let j = i === 1 || back ? 0 : 1; j <= n; j++) stand(a.map((v, k) => mix(v, b[k], mix(t0, t1, j / n))));
  }
}

// The solid breastwork between the two banks of boats. In Stuart its dark cap lies
// .90 to .92 over the deck, tied to the paint line below as #1770 asks, and 1.00 on
// the wall further forward. Both within .1, so one height: the cap's middle at .95.
// It ends where the frames of boats 9 and 7 begin. Read when it is drawn, not at
// load: boats.mjs comes here again by way of front.mjs.
export const BREAST = {get a() { return foot(9, 1)[1] + CLEAR; }, get b() { return foot(7, -1)[0] - CLEAR; }, y: 14.24, h: .94};
// The same abaft the wing cabs, both sides: Stuart to starboard, st0333 to port,
// st0391 from below a day later. One straight dark line, white under it, no rod,
// no sag: plate, not canvas. At the bow of boats 3 and 4 the head sweeps down
// (st0333) and the plate ends upright, x 185.1 in Stuart: at the frame that boats
// 1 and 3 share. It passes outside the foot of boat 1's forward davit without a
// gap: Stuart, boat inboard, and st0386, boat swung out, both show it whole there.
// The davit reaches .028 beyond the edge of the deck, through her whole travel, so
// the plate stands .052 outside the edge; there the cap has no inner lip and the
// wall no knee (`cut`; inferred, no picture shows the inside).
export const FORE_BREAST = {get a() { return foot(1, -1)[1] + CLEAR; }, get b() { return readings.boat.rooms.find(r => r.id === 'starboard-cab').a - .02; }, get y() { return edgeHalf(berth(1).ends[0].o[0]) + .052; }, h: .94, sweep: 1.05, drop: .17, lean: .22, sole: .14, toe: .35, get cut() { const [a, b] = foot(1, 1); return [a - CLEAR, b + CLEAR]; }};
// The after end, Stuart enlarged (px 2176 to 2201, 1853 to 1900): the dark cap comes straight down over
// `sweep` by `drop`, breaks, and the edge goes down from there leaning aft by `lean` to the hollow round of
// its foot. The cap falls 7 dots more than the run of the deck, at 42 to the metre: .17. It had one round
// shoulder, was .33 lower at the end and upright below it (note 5).
function breastwork(g, {a, b, y, h: H, sweep = 0, drop = 0, lean = 0, sole = .05, toe = 0, cut = [0, 0]}) {
  const bare = x => x > cut[0] && x < cut[1];
  const xs = sweep ? [...range(a, a + sweep, 7).slice(0, -1), ...range(a + sweep, b, 8)] : range(a, b, 38);
  const h = x => x < a + sweep ? H - drop * (1 - (x - a) / sweep) : H, slant = (x, w) => x < a + sweep ? x + lean * (1 - (x - a) / sweep) * Math.max(0, Math.min(1, w / h(x))) : x, row = (v, t) => xs.map(x => [slant(x, t(h(x))), v, z(x) + t(h(x))]);
  g.mat(WHITE);
  // Light is baked at the corners, and both edges of the plate are covered, by the
  // deck and by the cap: without rows between them the whole wall goes black.
  // The last two rows lie close under the cap: there Stuart shows a sharp dark line.
  const up = [k => 0, k => .1, k => k * .5, k => k - .11, k => k - .05, k => k];
  g.loft(up.map((t, i) => row(-y - .012, i ? t : () => -sole)), {uv: (i, j) => [xs[j], up[i](H)]});
  g.loft(up.map(t => row(-y + .012, t)), {flip: true, uv: (i, j) => [xs[j], up[i](H)]});
  g.quad([a, -y + .012, z(a) - sole], [0, -.024, 0], [0, 0, sole], {}); g.quad([a, -y + .012, z(a)], [0, -.024, 0], [lean, 0, h(a) - .005], {}); g.quad([b, -y + .012, z(b) - sole], [0, -.024, 0], [0, 0, h(b) + sole - .02], {back: true});
  // The after end runs out along the edge of the deck in a hollow round (Stuart, owner's note 5).
  if (toe) {
    const c = range(0, Math.PI / 2, 8).map(t => [a - toe + toe * Math.sin(t), toe * (1 - Math.cos(t))]), ring = [...c, [a + .01, toe], [a + .01, -sole], [a - toe, -sole]];
    for (const [v, flip] of [[-y - .012, false], [-y + .012, true]]) g.fill(ring, ([x, w]) => [x, v, z(x) + w], {step: 1, flip});
    g.loft([-.012, .012].map(v => c.map(([x, w]) => [x, -y + v, z(x) + w])), {both: true}); g.quad([a - toe, -y + .012, z(a) - sole], [0, -.024, 0], [0, 0, sole], {});
  }
  // Where it stands outside the deck, a flat closes the slit between the two.
  if (y - .012 > edgeHalf((a + b) / 2)) g.loft([.011, y - edgeHalf((a + b) / 2) - .001].map(v => xs.map(x => [x, -y + v, z(x) + .004])), {both: true});
  // Laps of the plates outside, knees within.
  for (let x = a + 5.5; x < b - 1; x += 5.5) g.box([x - .035, -y - .017, z(x) - .02], [x + .035, -y - .01, z(x) + H - .06]);
  for (let x = a + 1.2; x < b; x += 2.44) if (!bare(x)) for (const flip of [false, true]) g.fill([[.012, 0], [.2, 0], [.04, h(x) - .1], [.012, h(x) - .1]], ([v, w]) => [x + (flip ? -.006 : .006), -y + v, z(x) + w], {step: 2, flip});
  // From above the cap is broad, round at the shoulder and as pale as the wall
  // (st0397, st0313, st0338: 202 to 194, 157 to 157, 135 to 131), without grain or
  // joint, with a dark band below the shoulder. From abeam, against the grey of
  // funnel 2 in Stuart, grey 148 goes straight into a dark line of 92: no pale face.
  // So a thin cap, pale on top and dark along its edges. Teak is inferred.
  const roll = (from, to, n) => range(from, to, n).map(t => { const f = (v, k) => Math.sign(v) * Math.abs(v) ** k; return [CAP.in + CAP.half * f(Math.cos(t), .9), CAP.up + CAP.thick / 2 * f(Math.sin(t), .9)]; });
  const cs = [...xs, ...(cut[1] ? cut.flatMap(x => [x - .001, x + .001]) : [])].sort((p, q) => p - q);
  const strip = list => g.loft(cs.map(x => list.map(([v, w]) => [slant(x, h(x)), -y +(bare(x) ? Math.min(v, .012) : v), z(x) + h(x) + w])), {uv: (i, j) => [j * .04, cs[i]]});
  strip(roll(.6, Math.PI - .6, 6));
  g.mat(DARK); strip(roll(Math.PI - .6, TAU + .6, 7));
  for (const [x, flip] of [[a, true], [b, false]]) g.fill(roll(0, TAU, 20).slice(0, -1), ([v, w]) => [slant(x, h(x)), -y + v, z(x) + h(x) + w], {step: 1, flip});
}
// The dark line in Stuart is under .08 high with the blur of the plate in it. The
// breadth is judged by eye from st0397 and st0313; it cannot be measured.
export const CAP = {half: .135, thick: .075, up: .01, in: .035};

// Boats and davits come first; what runs along the edge gives way to them.
const CLEAR = .05;
// The run of the deck edge under the foot of a boat's davit: end 1 fore, -1 aft.
const foot = (id, end) => { const q = berth(id).ends.find(q => q.e === end), half = SETS[q.single ? 'single' : 'twin'].foot; return [q.o[0] - half, q.o[0] + half]; };
const AFTER_BOATS = [9, 11, 13, 15];
// Three rods with leaning posts once stood in the walk inside every boat. That form came
// from the left foreground of st0394, which is the near corner of the raised roof's own
// rail, bent by the camera's turn. Neither st0393, st0394 nor Rau has a rail there.

// The bar between the classes: three rods across the walk from the house to the boats,
// with a dark notice board that faces aft. The sheet has a broken line at x 96; Rau has
// rail and board at 95.8, st0393 the same dark board there. .95 high by Rau.
export const CLASS_BAR = {x: 95.8, h: .95, in: 6.72, out: 11.9, board: {y: 10.5, w: .35, h: .34, top: .90}};
export function classBar(s) {
  s.part({id: 'upper/class-bar', name: 'Rails that parted the first class from the second', parent: 'deck/boat', material: WHITE, evidence: `Rau, Olympic, June 1911, for the form; st0393 for board and place; ${NARA}: broken line across the walk at x 96`, status: 'sister', ship: 'Olympic', note: 'To port by the like and by the line on the sheet. The words on the board cannot be read. Shown closed, as in the photographs.'}, g => twice(g, k => {
    const {x, h, in: from, out: to} = CLASS_BAR, zz = z(x);
    rail(k, [[x, -from, zz], [x, -to, zz]], {h, bars: 3, every: 1.3});
  }));
  // The boards are set by themselves, so that neither is mirrored.
  s.part({id: 'upper/class-boards', name: 'Notice boards on the rails between the classes', parent: 'upper/class-bar', material: 'store/teak-dark', evidence: 'Rau; st0393', status: 'sister', ship: 'Olympic'}, g => {
    const {x, board: b} = CLASS_BAR, zz = z(x); for (const k of [-1, 1]) g.box([x - .05, k * b.y - b.w / 2, zz + b.top - b.h], [x - .022, k * b.y + b.w / 2, zz + b.top], {bevel: .005});
  });
}

// -------------------------------------------------- fans and ventilators

const DIR = {f: [1, 0], p: [0, 1], a: [-1, 0], s: [0, -1]};
// Number in the book, kind, middle of the scroll, side of the motor, side to
// which the casing discharges or carries its cowl: fore, port, aft, starboard.
export const FANS = [
  // No 7 stands .6 forward of its place in the list, its bed against its hood.
  ['7', 'big', 189.5, -3.9, 'a', 's'], ['8', 'cowl30', 190.51, 3.06, 'f', 'p'], ['8A', 'hot', 189.2, 4.2, 'a', 'p'],
  ['9', 'big', 178.3, 3.8, 'f', 'p'], ['10', 'big', 177.6, -3.9, 'a', 's'], ['11', 'cowl30', 175.9, -2.4, 'a', 's'], ['25', 'tank', 175.2, 3.85, 'f', 's', [175.6, 2.4]],
  ['12', 'cowl30', 156.3, 2.3, 'f', 'p'], ['13', 'cowl30', 154.9, -3.9, 's', 'a'], ['14', 'hot', 153.9, 4, 'a', 'p'],
  ['16b', 'big', 143.3, -3.95, 'a', 's'], ['16a', 'big', 143.15, 4.0, 'a', 'p'], ['17', 'big', 140.4, -3.1, 's', 'a'], ['19', 'cowl30', 140.7, 2.5, 'a', 'p'],
  ['15', 'cowl20', 147.5, 7.3, 'f', 's'], ['18', 'cowl20', 136.6, -6.1, 's', 'a'], ['47', 'cowl20', 137.9, 3.8, 'p', 'a'],
  ['20', 'cowl20', 124.4, -8.5, 'p', 'a'], ['21', 'cowl20', 124.8, .5, 'p', 'a'], ['22', 'cowl20', 124.6, 8.5, 's', 'a'],
  ['23', 'cowl30', 119.4, -3.8, 's', 'a'], ['24a', 'hot', 119.5, 4.2, 'f', 'p'], ['24b', 'hot', 118.0, -4.1, 'a', 's'], ['46', 'tank', 118.15, 4.05, 'p', 's', [118.15, 3.5], 3.12],
  ['28', 'cowl30', 106.7, 3.8, 'p', 'f'], ['26', 'hot', 106.9, -5, 'a', 's'], ['24c', 'hot', 105.2, 2.3, 'p', 'a'],
  ['48a', 'tank', 103.3, 1.3, 'a', 's', [103.3, -.3]], ['29', 'hot', 103.6, -2.7, 'a', 's'], ['32', 'ducted', 101.4, 5.4, 'f', 'p'],
  ['34', 'big', 83.7, 0, 's', 'a'], ['33a', 'cowl20', 81.8, 1.4, 'f', 's'], ['33b', 'cowl20', 81.8, -1.5, 'f', 'p'], ['36', 'cowl20', 80.9, -3.45, 's', 'a'],
  // No 49 by st0394: fan outboard, tank beside the wall. No 48b is its mirror.
  ['48b', 'tank', 78.1, -4.05, 's', 'p', [78.1, -3.42], -3.06], ['49', 'tank', 78.1, 4.05, 'p', 's', [78.1, 3.42], 3.06], ['37', 'cowl20', 67, -1.35, 'f', 's'],
].map(([no, kind, x, y, motor, to, tank, wall]) => ({no, kind, x, y, motor, to, tank, wall}));
// How high each cowl stands over the roof it is on, fan and all. Read in the
// broadside of 11 April (st0386) and in Stuart, a day before, against the cap of
// the wall beside it; nos 22, 31 and 36 in st0393 and st0394 too. The heights
// were once laid on from the head of the fan and came out .3 to 1.5 too tall.
export const HEAD = {cowl20: 3.5, 'cowl20-mid': 3.05, 'cowl20-low': 2.68, cowl30: 2.8, 'cowl30-fore': 2.95, 'cowl-free': 2.75};
const LOW = {8: '-fore', 21: '-low', '33a': '-low', '33b': '-low', 37: '-low', 47: '-mid'};
export const cowlOf = f => f.kind + (LOW[f.no] ?? '');
export const SCALE = {cowl20: .8, cowl30: 1, hot: 1.15, big: 1.2, ducted: 1.2, tank: .77};
const PIPE = .32, SPOUT = 1.27; // of a fan of size 1: how far out the trunk stands, and how high it begins

function kinds(s) {
  // `far` is the distance at which the plainer form takes over.
  const K = (name, label, evidence, draw, {far, ...more} = {}) => { const about = {label, evidence, status: 'inferred', material: WHITE, ...more}; if (far) twoForms(s, 'topside/' + name, about, far, draw); else s.kind('topside/' + name, about, draw); };
  // Only until the maker of prop/sirocco-fan is done: shaft along x, motor at +x.
  K('fan', 'STAND-IN: electric Sirocco fan with its motor', 'H1526 (Olympic); size by eye', (g, far) => {
    if (far) {
      const ring = range(0, TAU, 9).slice(0, -1).map(t => [.56 * Math.cos(t), .68 + .56 * Math.sin(t)]);
      g.loft([-.22, .22].map(x => ring.map(([y, v]) => [x, y, v])), {closeU: true}); for (const x of [-.22, .22]) g.fill(ring, ([y, v]) => [x, y, v], {step: 2, flip: x < 0});
      g.box([-.34, -.5, 0], [.95, .5, .05], {skip: '-z', step: 2}); g.box([.3, -.24, .05], [.9, .24, .4], {skip: '-z', step: 2}); g.tube([[.34, 0, .68], [.84, 0, .68]], .25, 8, {caps: true}); return;
    }
    const n = 20, C = .68, ring = range(0, 1, n).map(t => { const q = -Math.PI / 2 + t * TAU, r = mix(.46, .62, t); return [r * Math.cos(q), C + r * Math.sin(q)]; });
    ring[0] = [0, .1]; const face = ring.slice(0, -1);
    // Light is baked at the corners, so no corner may lie inside the rim bars.
    for (const x of [-.234, .234]) g.fill(face, ([y, v]) => [x, y, v], {step: .6, flip: x < 0});
    g.loft([-.2, .2].map(x => face.map(([y, v]) => [x, y, v])), {closeU: true});
    for (const x of [-.22, .22]) g.loft([[-.012, 0], [-.012, .03], [.012, .03], [.012, 0]].map(([u, k]) => face.map(([y, v]) => { const l = Math.hypot(y, v - C); return [x + u, y * (1 + k / l), C + (v - C) * (1 + k / l)]; })), {closeU: true});
    g.box([-.34, -.5, 0], [.95, .5, .05], {bevel: .01}); g.box([.3, -.24, .05], [.9, .24, .4], {bevel: .03});
    g.tube([[.22, 0, C], [.34, 0, C]], .09, 8); g.tube([[.34, 0, C], [.40, 0, C], [.78, 0, C], [.84, 0, C]], t => t < .05 || t > .95 ? .2 : .26, 14, {caps: true});
    g.box([.45, .2, .5], [.62, .36, .66], {bevel: .02});
    g.tube([[.6, -.04, C + .25], [.6, -.04, C + .32], [.6, .04, C + .32], [.6, .04, C + .25]], .012, 5);
  }, {status: 'sister', ship: 'Olympic', solid: true, far: 28});
  // A trunk that turns over into a bell, its mouth towards +x. `swell` below 1
  // makes the head bulge early, as on the poop.
  // No ring stands on the trunk: st0393, st0394 and st0402 show it smooth. `wide` is the
  // breadth to which it opens under the head; on the poop it opens in one curve (st0402).
  const cowl = (r, H, R, swell = 1.4, wide = r) => (g, far) => {
    const top = H - R - .02 - 1.02 * (wide - r), N = far ? 9 : 18, b = wide, T = .012;
    const neck = b > r ? range(0, 1, far ? 2 : 6).map(t => [r + (b - r) * t ** 2, top - .55 + .55 * t]) : [[r, top]];
    g.turn([[r + (far ? .05 : .07), 0], ...(far ? [] : [[r + .07, .02]]), [r, .03], ...neck], N);
    const ring = (q, k, d = 0) => { const c = [b * 1.02 * (1 - Math.cos(q)) + d * Math.sin(q), top + b * 1.02 * Math.sin(q) + d * Math.cos(q)]; return range(0, TAU, N).slice(0, N).map(p => [c[0] - k * Math.cos(p) * Math.cos(q), k * Math.sin(p), c[1] + k * Math.cos(p) * Math.sin(q)]); };
    const bend = range(0, 1, far ? 3 : 6), rows = [...bend.map(t => ring(t * Math.PI / 2, mix(b, R * .9, t ** swell))), ...(far ? [] : [ring(Math.PI / 2, R * .97, .06)]), ring(Math.PI / 2, R, .12), ...(far ? [] : [ring(Math.PI / 2, R + .014, .12), ring(Math.PI / 2, R + .014, .10)])];
    // White without, one even grey within that is lost in the dark of the trunk: st0393 and
    // st0394. Two skins .012 apart, joined at the mouth. The inner one goes down the trunk
    // as far as an eye at the mouth can follow it, so that nothing stands up in the bowl.
    const m = g.material, down = (q, k) => range(0, TAU, N).slice(0, N).map(p => [-k * Math.cos(p), k * Math.sin(p), top - q]), deep = Math.min(.9, top - .1), lining = [down(deep, r - T), ...(b > r ? [down(.35, r + (b - r) * .13 - T)] : []), ...bend.map(t => ring(t * Math.PI / 2, mix(b, R * .9, t ** swell) - T)), ...(far ? [] : [ring(Math.PI / 2, R * .97 - T, .06)]), ring(Math.PI / 2, R - T, .119), ring(Math.PI / 2, R, .121)];
    g.loft(rows, {closeU: true, flip: true}); g.mat('store/grey-paint'); g.loft(lining, {closeU: true}); g.material = m;
    g.mat(VOID); g.fill(down(deep, r - T).map(p => [p[0], p[1]]).reverse(), ([x, y]) => [x, y, top - deep], {step: 2});
  };
  // The lip of the bell rises above the bend: H is so chosen that it, and not
  // the bend, stands at HEAD over the roof.
  const tall = (kind, foot, r, R) => cowl(r, HEAD[kind] - foot - r * 1.02 + .006, R);
  for (const [k, note] of [['cowl20', 'nos 15, 18, 20, 22, 36'], ['cowl20-mid', 'no 47'], ['cowl20-low', 'nos 21, 33a, 33b; 37 by its likeness']]) K(k, 'Cowl of a 20 in fan', `st0394 for the mouth, .69 across; st0386 and Stuart for the height, ${note}`, tall(k, SPOUT * SCALE.cowl20, .255, .345), {far: 40});
  K('cowl30', 'Cowl of a 30 in fan', 'st0394 for the bell; st0386 for the height, nos 11, 12, 13 and 23, and Stuart for no 23', tall('cowl30', SPOUT, .33, .5), {far: 40});
  K('cowl30-fore', 'Cowl of the 30 in fan behind the wheelhouse', 'no 8: st0261, 2.95 over the roof; st0386, 3.1; the shadow of its mouth in Stuart at px 2910 to 2920, 1718 to 1732', tall('cowl30-fore', SPOUT, .33, .5), {far: 40});
  K('cowl-free', 'Cowl ventilator without a fan', 'st0394: mouth .96 across, trunk .57; its head by st0386, st0393 and st0394', tall('cowl-free', 0, .285, .48), {far: 40});
  // Casing turned over outboard, mesh under the lip. Goes on the scroll, to +y.
  K('lip', 'Turned-over hood of a hot-air fan', 'H1526 (Olympic)', g => {
    // Starts on the drum and stays clear of its faces.
    const w = .2, arc = range(.2, 1, 7).map(t => { const q = Math.PI / 2 * (1 - t); return [.12 + .72 * Math.cos(q), .72 + .62 * Math.sin(q)]; }), out = [[.2, 1.23], ...arc, [.84, .55]];
    g.loft(out.map(([y, v]) => [[-w, y, v], [w, y, v]]));
    for (const x of [-w, w]) g.fill([...out, [.66, .55], [.64, .8], [.5, 1.06]],([y, v]) => [x, y, v], {step: .6, flip: x < 0});
    g.box([-w, .5, .02], [w, .56, .55]); for (const x of [-w + .02, w - .02]) g.box([x - .02, .8, .02], [x + .02, .84, .55]);
    g.mat(VOID); g.quad([-w + .01, .57, .06], [0, .26, 0], [0, 0, .48], {back: true}); g.quad([w - .01, .57, .06], [0, .26, 0], [0, 0, .48]);
    g.quad([-w + .02, .83, .06], [2 * w - .04, 0, 0], [0, 0, .48], {back: true});
    g.mat(WHITE); mesh(g, (u, v) => [mix(-w + .02, w - .02, u), .846, mix(.06, .54, v)], .44, .48, .06, .003);
  }, {status: 'sister', ship: 'Olympic'});
  // The box beside a big Sirocco: mesh band all round under a lid.
  K('hood', 'Hood of a big Sirocco fan', 'b122 and b132; the band of mesh as on the hood of st0388', (g, far) => {
    // The lid is a plate .2 deep over a black band of .46: st0386, no 17, 8.65 dots to the metre; Stuart has the
    // band alone, black to its upper edge. It was .43 deep, and grey behind the mesh from afar (stuart#28, broadside#21).
    const [a, b] = [.62, .84], LID = 2.65;
    if (far) { g.box([-a, -b, 0], [a, b, 1.95], {skip: '-z', step: 3}); g.box([-a - .06, -b - .06, 2.45], [a + .06, b + .06, LID], {step: 3, bevel: .05}); g.mat(VOID); g.box([-a + .02, -b + .02, 1.95], [a - .02, b - .02, 2.45], {skip: '-z+z', step: 3}); return; }
    g.box([-a, -b, 0], [a, b, 1.95], {bevel: .03}); g.box([-a - .06, -b - .06, 2.45], [a + .06, b + .06, LID], {bevel: .05});
    g.mat(VOID); g.box([-a + .06, -b + .06, 1.95], [a - .06, b - .06, 2.45]);
    g.mat(WHITE); for (const x of [-1, 1]) for (const y of [-1, 0, 1]) g.box([x * a - .025, y * (b - .025) - .025, 1.95], [x * a + .025, y * (b - .025) + .025, 2.45]);
    for (const k of [-1, 1]) { mesh(g, (u, v) => [k * a, mix(-b, b, u), mix(1.95, 2.45, v)], 2 * b, .5, .1, .004); mesh(g, (u, v) => [mix(-a, a, u), k * b, mix(1.95, 2.45, v)], 2 * a, .5, .1, .004); }
  }, {solid: true, far: 45});
  // The poop: heads that bulge, and no mouth to be seen from forward.
  // Trunk and head are one smooth curve.
  K('poop-cowl', 'Tall cowl at the fore end of the poop', 'st0402: trunk .49 and head .92 across, 2.7 high', cowl(.245, 2.72, .46, .6, .33), {far: 45});
  K('poop-cowl-side', 'Lower cowl at the fore end of the poop', 'st0402: trunk .5 and head .95 across, 2.25 high', cowl(.265, 2.25, .46, .6, .34), {far: 45});
  K('poop-cowl-mid', 'Middle cowl at the after end of the poop', 'st0402: head 1.17 across, top 2.2 over the deck', cowl(.3, 2.2, .585, .6, .42), {far: 45});
  K('poop-cowl-low', 'Low cowl before the middle one', 'st0402: head .85 across, top 1.65 over the deck; its place along the ship is good to 1.5', cowl(.22, 1.42, .425, .6, .30), {far: 45});
  K('poop-cowl-small', 'Small cowl at the after end of the poop', 'st0402: head .66 across, top 2.2 over the deck', cowl(.19, 2.2, .33, .6, .24), {far: 45});
  K('chair-folded', 'STAND-IN: deck chair, folded', 'st0394: .50 by 1.15, arched head board, six slats above and six below a rail, two pairs of legs', folded, {material: 'store/teak-bare', far: 14, status: 'inferred'});
  K('chair-open', 'STAND-IN: deck chair, open', 'st0312 and st0399 for form; surviving chairs for size', opened, {material: 'store/teak-bare', far: 14, status: 'inferred'});
  K('bench', 'STAND-IN: deck bench with iron scrolls', 'st0393: 2.37 long, back .79 high, three castings; st0394 and st0402 for the scrolls', bench, {material: DARK, far: 18, status: 'inferred'});
  K('lifebuoy', 'STAND-IN: lifebuoy', 'st0402: .76 across', (g, far) => {
    const n = far ? 10 : 24; g.loft(range(0, TAU, n).map(t => range(0, TAU, far ? 5 : 10).slice(0, -1).map(u => { const r = .305 + .072 * Math.cos(u); return [.06 - .05 * Math.sin(u), r * Math.cos(t), r * Math.sin(t)]; })), {closeU: true}); // it was wound inside out, and so dark
    if (far) return; g.mat('rope'); for (let k = 0; k < 4; k++) g.tube(range(0, 1, 6).map(v => { const t = (k + v) / 4 * TAU + .4, r = .385 + .03 * Math.sin(v * Math.PI); return [.06, r * Math.cos(t), r * Math.sin(t)]; }), .007, 4);
  }, {far: 25});
  K('ceiling-lamp', 'STAND-IN: saucer lamp under the deck', 'H1580 and Shipbuilder 1911, p0273 Fig. 84 (Olympic); st0399 shows one as a dark ring round a pale glass', (g, far) => {
    g.turn(far ? [[.10, -.115], [.17, -.075], [.12, 0]] : [[.10, -.115], [.155, -.10], [.17, -.075], [.165, -.03], [.12, -.005], [.12, 0]], far ? 8 : 18); g.mat('bulkhead'); g.turn(far ? [[0, -.135], [.105, -.112]] : [[0, -.135], [.06, -.13], [.105, -.112]], far ? 8 : 16);
  }, {far: 18, status: 'sister', ship: 'Olympic'});
  K('mushroom', 'Mushroom ventilator', 'b123, drawn 1:12', g => {
    g.turn([[.15, 0], [.15, .012], [.106, .02], [.106, .12]], 12); g.turn([[.11, .115], [.178, .115], [.185, .125], [.172, .19], [.13, .245], [.07, .272], [0, .28]], 16);
  });
  K('gibbs', 'Gibbs extractor', 'b123, drawn 1:48', g => {
    g.turn([[.2, 0], [.2, .015], [.12, .03], [.12, .58], [.14, .59], [.14, .62], [.25, .75], [.25, .78]], 16);
    for (let i = 0; i < 6; i++) g.at(place(0, 0, 0, i / 6 * TAU), () => g.quad([.25, -.05, .78], [-.07, .17, 0], [0, 0, .5], {})), g.at(place(0, 0, 0, i / 6 * TAU), () => g.quad([.25, -.05, .78], [-.07, .17, 0], [0, 0, .5], {back: true}));
    g.turn([[.26, 1.27], [.26, 1.3], [.2, 1.33], [0, 1.35]], 16); g.mat(VOID); g.turn([[.12, .78], [.12, 1.27]], 10);
  });
}

// The wire in the mouth of hood 7, black in Stuart from side to side. The fan trunks beside it keep
// their grey wire: their mouths are mid grey there, not black.
const MESH = 'store/black-paint';
// Wire mesh between two flat edges: `P(u, v)` over 0..1, seen from both sides.
function mesh(g, P, W, H, pitch, wire) {
  for (const dir of [1, -1]) for (let c = -H; c < W; c += pitch) {
    const t0 = Math.max(0, -c), t1 = Math.min(H, W - c); if (t1 - t0 < .02) continue;
    const at = (t, w) => { const u = (c + t + w) / W; return P(Math.min(1, Math.max(0, dir > 0 ? u : 1 - u)), t / H); };
    const [a, b, d, e] = [at(t0, 0), at(t0, wire * 1.4), at(t1, wire * 1.4), at(t1, 0)];
    g.loft([[a, b], [e, d]], {both: true});
  }
}

// Everything of one fan. The fan itself is an object of its own.
function fan(g, f) {
  // H1527: tank and fan are one machine there, the motor on its foot, away from the wall. So where the plan
  // has the two within a metre. Its middle stands .85 off the wall of the house, f.wall.
  if (f.wall) { const [mx, my] = DIR[f.motor], x = f.tank[0], y = f.wall + my * .85; g.put('prop/thermotank', x, y, surface(x, y), Math.atan2(my, mx), {with: {wall: .85}}); return; }
  const [mx, my] = DIR[f.motor], [tx, ty] = DIR[f.to], q = SCALE[f.kind], turn = Math.atan2(my, mx), side = tx * -my + ty * mx, z0 = surface(f.x, f.y);
  const at = (along, across, up = 0) => [f.x + mx * along + tx * across, f.y + my * along + ty * across, z0 + up];
  // Pale bed plate, then the fan with its scroll opening towards `to`.
  g.mat(WHITE); { const p = at(-.5 * q, -.62 * q), r = at(1.02 * q, .72 * q); g.box([p[0], p[1], z0 - .005], [r[0], r[1], z0 + .025], {skip: '-z'}); }
  // Of the hand that puts its mouth on the side of `to`, where the trunk or cowl stands.
  g.put('prop/sirocco-fan', f.x, f.y, z0 + .02, turn, {scale: [q, q, q], stand: 'topside/fan', with: {scale: q, hand: side < 0 ? -1 : 1}});
  if (f.kind.startsWith('cowl')) {
    // The trunk stands on a short spout over the casing, not in the casing.
    const p = at(0, PIPE * q, SPOUT * q); g.put('topside/' + cowlOf(f), p[0], p[1], p[2], Math.PI);
    g.mat(WHITE); for (const [near, low, out] of [[.28, 1.05, .21], [.02, 1.22, .24]]) g.box(at(-out * q, near * q, low * q), at(out * q, .62 * q, SPOUT * q + (near < .1 ? .012 : -.01)), {bevel: .012});
  }
  // The lip is drawn to +y, so it turns with `to` and not with the motor.
  if (f.kind === 'hot') g.put('topside/lip', f.x, f.y, z0 + .02, Math.atan2(ty, tx) - Math.PI / 2, {scale: [q, q, q]});
  if (f.kind === 'big' && f.no !== '7') { const p = at(-.26 * q - .64, 0); g.put('topside/hood', p[0], p[1], z0, turn); }
  if (f.kind === 'tank') {
    // The plan has these two 1.5 apart: the drum alone, its duct towards the fan.
    g.put('prop/thermotank', f.tank[0], f.tank[1], surface(...f.tank), Math.atan2(ty, tx), {with: {wall: .65, motor: false}});
    const p = at(-.16, .2, .22), r = [f.tank[0], f.tank[1]], along = Math.abs(tx) > .5;
    const xs = along ? [p[0], r[0]].sort((q, t) => q - t) : [f.x - .13, f.x + .13], ys = along ? [f.y - .13, f.y + .13] : [p[1], r[1]].sort((q, t) => q - t);
    g.mat(WHITE); g.box([xs[0], ys[0], z0 + .22], [xs[1], ys[1], z0 + .55], {bevel: .02});
  }
}

// No 32: a flat lid on posts over a casing that slopes down to the skylight.
function ducted(g) {
  // Its fan stands forward of it: none is seen from aft in st0394.
  const [a, b] = [99.7, 100.95], z0 = surface(101.5, 5), out = [[6.32, 0], [6.32, 1.35], [6.21, 1.59], [5.74, 1.73], [4.46, 1.73], [2.83, .60], [2.4, .32], [2.4, .12], [3.2, .12], [3.2, 0]];
  g.mat(WHITE);
  for (const [x, flip] of [[a, true], [b, false]]) g.fill(out, ([y, v]) => [x, y, z0 + v], {step: .8, flip});
  g.loft([a, b].map(x => [...out, out[0]].map(([y, v]) => [x, y, z0 + v])), {creaseCol: out.map((_, i) => i)});
  // Under the slope it is open, and dark.
  const gap = [[5.02, .29], [5.02, 1.17], [3.43, .29]];
  g.mat(VOID); g.fill(gap, ([y, v]) => [a - .008, y, z0 + v], {step: 1, flip: true});
  // The lid from y 5.43 to 6.87, on white legs, its top .1 over what an older reading gave: st0394.
  g.mat(WHITE); g.box([a - .1, 5.43, z0 + 2.05], [b + .1, 6.87, z0 + 2.54], {bevel: .03});
  for (const x of [a + .04, b - .04]) for (const y of [5.55, 6.18]) g.box([x - .03, y - .03, z0 + 1.55], [x + .03, y + .03, z0 + 2.07]);
}

function fans(s, id, parent, list) {
  s.part({id, name: 'Fans, cowls and thermotanks', parent, material: WHITE, evidence: `${BOOK}, for place and direction; H1526 (Olympic), st0394 and st0261 for form`, status: 'inferred', note: 'crew/briefs/topside.md. The fan itself has a maker of its own.'}, g => {
    for (const f of list) fan(g, f);
    if (list.some(f => f.no === '32')) ducted(g);
    // y by st0394 and st0393, the two within .02 of each other.
    if (id.startsWith('upper')) for (const y of [3.46, -3.46]) g.put('topside/cowl-free', 94.6, y, surface(94.6, y), Math.PI);
  });
}

// -------------------------------------------------- stokehold mouths, gratings

// A trunk with a curved back, its mouth closed by wire mesh between uprights.
// Each is a kind of its own, about the foot of its mouth, for the sake of the far
// form: there the mesh, whose wires are 4.5 mm, is left to the dark behind it.
// Not so where the mouth hangs down the wall: a kind takes its light at the middle
// of its box, there that lies inside the casing, and the sides came out dark.
function trunk(g, {id, z0, ...t}) {
  if (t.mouth[0] < 0) { trunkShape(g, {...t, z0}); return; }
  g.put(twoForms(g, 'topside/trunk-' + id.replace('/', '-'), {label: 'Stokehold fan trunk', material: WHITE, evidence: `${NARA}; Stuart and st0386 for the height`, status: 'inferred'}, 26, (k, far) => trunkShape(k, {...t, back: t.back - t.face, face: 0, z0: 0, far})), t.face, 0, z0);
}
function trunkShape(g, {dir, face, back, half: w, h, mouth, z0, far}) {
  g.step = .5;
  const prof = [...range(0, 1, far ? 4 : 10).map(t => [back + dir * .9 * (1 - Math.cos(t * Math.PI / 2)), z0 + h * Math.sin(t * Math.PI / 2)]), [face, z0 + h]], low = z0 + Math.min(0, mouth[0] - .05);
  g.mat(WHITE);
  if (h > .1) {
    g.loft(prof.map(([x, v]) => range(-w, w, far ? 1 : 6).map(t => [x, t, v])), {flip: dir > 0});
    for (const k of [-1, 1]) g.fill([...prof, [face, z0], [back, z0]], ([x, v]) => [x, k * w, v], {step: far ? 2 : .6, flip: k > 0});
    // Angle iron round the edge of the mouth, and the lap across the back.
    if (!far) for (const k of [-1, 1]) g.box([face - dir * .05, k * w - .012, z0], [face, k * w + .012, z0 + h], {});
  }
  const lap = low < z0 ? .03 : 0, f = k => face + dir * (k + lap), top = Math.max(z0 + h, z0 + mouth[1] + .05), lo = z0 + mouth[0], hi = z0 + mouth[1];
  g.fill([[-w, low], [w, low], [w, top], [-w, top]], ([t, v]) => [f(0), t, v], {holes: [[-w + .1, lo, w - .1, hi]], step: far ? 2 : .6, flip: dir < 0});
  g.mat(VOID); g.quad([f(lap ? -.02 : -.2), -w + .08, low], [0, 2 * w - .16, 0], [0, 0, top - low - .04], {back: dir < 0});
  if (!far) g.mat('store/grey-paint'), mesh(g, (u, v) => [f(.004), mix(-w + .1, w - .1, u), mix(lo, hi, v)], 2 * w - .2, hi - lo, .1, .0045);
  g.mat(WHITE); for (const t of range(-w + .1, w - .1, 4)) g.box([f(-.03), t - .022, lo], [f(.02), t + .022, hi], {});
  for (const v of [lo, hi]) g.box([f(-.02), -w + .06, v - .025], [f(.02), w - .06, v + .025], {});
}

// Open bars over the head of the fidley, fore and aft of a funnel.
export function gratings(n) {
  const o = opening(n).map(p => p[0]), lo = Math.min(...o), hi = Math.max(...o), t = plan.roofVents.trunks.filter(q => q.parent === 'uptake-' + n);
  const aft = t.find(q => q.dir < 0), fore = t.find(q => q.dir > 0), list = [];
  for (const [a, b] of [[Math.max(lo - 1.45, aft.back + .05), lo - .2], [hi + .2, Math.min(hi + 1.45, fore.back - .05)]]) if (b - a > .35) for (const k of [-1, 1]) list.push({n, a, b, k, y0: .5, y1: 2.85});
  // The tank of the officers' fresh water stands on this one.
  return list.filter(g => !(n === 1 && g.k < 0 && g.b < lo));
}
function grating(g, {a, b, k, y0, y1}) {
  const zz = surface((a + b) / 2, k * (y0 + y1) / 2), [c, d] = k > 0 ? [y0, y1] : [-y1, -y0];
  g.mat(VOID); g.quad([a, c, zz + .008], [b - a, 0, 0], [0, d - c, 0], {step: 3});
  g.mat(IRON); for (const [p, q] of [[[a, c], [b, c + .04]], [[a, d - .04], [b, d]], [[a, c], [a + .04, d]], [[b - .04, c], [b, d]]]) g.box([...p, zz - .01], [...q, zz + .07], {});
  const n = Math.round((d - c) / .085); for (let i = 1; i < n; i++) { const y = mix(c, d, i / n); g.box([a + .04, y - .011, zz + .02], [b - .04, y + .011, zz + .06], {skip: '-z-x+x'}); }
}

// -------------------------------------------------------------- skylights

// Lights set in plate: `P(u, v)` over 0..1. `rim` is the plate round a light, as
// a share of its cell; `out` lifts a point off the plate.
const THICK = .04;
function lights(g, P, nu, nv, [ru, rv], out) {
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = (u, v, k = 0) => { const p = P((i + u) / nu, (j + v) / nv); return k ? p.map((t, m) => t + out[m] * k) : p; }, [a, b, d, e] = [ru, 1 - ru, rv, 1 - rv];
    // Raised frame round the light, then the glass. The frame has no back: nobody sees it.
    const o = c(a, d), p = c(b, d), q = c(a, e), r = c(b, e), n = out, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const right = (p[0] - o[0]) * ((q[1] - o[1]) * n[2] - (q[2] - o[2]) * n[1]) - (p[1] - o[1]) * ((q[0] - o[0]) * n[2] - (q[2] - o[2]) * n[0]) + (p[2] - o[2]) * ((q[0] - o[0]) * n[1] - (q[1] - o[1]) * n[0]) > 0;
    // The plate is two skins with THICK between. In one plane the outer would
    // take the light of the lamps within, and the whole box shone by night.
    g.mat(WHITE); for (const [u0, u1, v0, v1] of [[0, 1, 0, d], [0, 1, e, 1], [0, a, d, e], [b, 1, d, e]]) for (const k of [0, -THICK]) g.loft([[c(u0, v0, k), c(u1, v0, k)], [c(u0, v1, k), c(u1, v1, k)]], {flip: right === (k < 0)});
    const loop = (k, h) => [[a - k, d - k], [b + k, d - k], [b + k, e + k], [a - k, e + k]].map(([u, v]) => c(u, v, h)); g.loft([loop(.035, 0), loop(.035, .03), loop(0, .03), loop(0, -THICK)], {closeU: true, flip: !right});
    g.mat(GLASS); const v4 = [o, p, r, q].map((t, m) => g.vertex(t, n, uv[m]));
    if (right) { g.tri(v4[0], v4[1], v4[2]); g.tri(v4[0], v4[2], v4[3]); } else { g.tri(v4[0], v4[2], v4[1]); g.tri(v4[0], v4[3], v4[2]); }
  }
}
// Flat-topped box over a dome: plate sides with a row of small lights, and a top
// slightly arched across the ship.
// `slot`: instead of the row of small lights under the eave, one long low row close to the roof, from x0
// to x1, its foot and head over the roof, in n panes with narrow bars. st0386 has it so.
function cover(g, {a, c, lo, hi, zz, h, nx, ny, slot}) {
  const crown = .16, Y = v => mix(lo, hi, v), top = v => zz + h - crown * (2 * v - 1) ** 2;
  lights(g, (u, v) => [mix(a, c, u), Y(v), top(v)], nx, ny, [.2, .24], [0, 0, 1]);
  for (const [y, n] of [[lo, -1], [hi, 1]]) {
    if (slot) {
      const {x0, x1, foot, head, n: panes} = slot, up = h - crown, wall = (p, q, u, v) => { for (const k of [0, -THICK]) g.quad([p, y + n * k, zz + u], [q - p, 0, 0], [0, 0, v - u], {back: (n > 0) === !k, step: .75}); };
      g.mat(WHITE); wall(a, c, -.08, foot); wall(a, c, head, up); wall(a, x0, foot, head); wall(x1, c, foot, head);
      lights(g, (u, v) => [mix(x0, x1, u), y, zz + mix(foot, head, v)], panes, 1, [.03, .06], [0, n, 0]); continue;
    }
    g.mat(WHITE); for (const k of [0, -THICK]) g.quad([a, y + n * k, zz - .08], [c - a, 0, 0], [0, 0, h - crown - .44], {back: (n > 0) === !k, step: .75});
    lights(g, (u, v) => [mix(a, c, u), y, mix(zz + h - crown - .52, zz + h - crown, v)], nx, 1, [.3, .2], [0, n, 0]);
  }
  const end = [[lo, -.08], [hi, -.08], ...range(1, 0, 10).map(v => [Y(v), top(v) - zz])];
  g.mat(WHITE); for (const x of [a, c]) for (const inner of [false, true]) g.fill(end, ([y, v]) => [x + (inner ? THICK : 0) * (x === a ? 1 : -1), y, zz + v], {step: .75, flip: (x === a) !== inner});
  g.mould([[0, -.05], [.03, -.05], [.045, -.02], [.035, .015], [0, .02], [0, -.05]], [[a, lo, top(0)], [c, lo, top(0)]]);
  g.mould([[0, -.05], [.03, -.05], [.045, -.02], [.035, .015], [0, .02], [0, -.05]], [[c, hi, top(1)], [a, hi, top(1)]]);
}
function small(g, x, y, w) {
  const zz = surface(x, y), h = w / 2, H = .34;
  g.mat(WHITE); for (const [p, q] of [[[-h, -h], [h, -h + .05]], [[-h, h - .05], [h, h]], [[-h, -h], [-h + .05, h]], [[h - .05, -h], [h, h]]]) g.box([x + p[0], y + p[1], zz - .02], [x + q[0], y + q[1], zz + H], {bevel: .01});
  lights(g, (u, v) => [mix(x - h, x + h, u), mix(y - h, y + h, v), zz + H + .05 - .05 * Math.abs(2 * v - 1)], 2, 2, [.1, .1], [0, 0, 1]);
  g.mat(VOID); g.quad([x - h + .05, y - h + .05, zz + .02], [w - .1, 0, 0], [0, w - .1, 0], {});
}

// ------------------------------------------------------------------ parts

const OPEN = {status: 'inferred'};
// On the officers' house and the forward entrance.
export function frontRoof(s) {
  kinds(s);
  const rise = 2.476, base = x => z(x) + rise, x1 = 194.931, y = 6.79, casing = readings.boat.rooms.find(r => r.id === 'uptake-1');
  s.part({id: 'front/roof-rail', name: 'Railing on the quarters roof', parent: 'front/quarters-roof', material: WHITE, evidence: 'Stuart and st0261; st0403 for the two rods and the after end', ...OPEN}, g => twice(g, k => {
    const v = y - .12, x = x1 - .12, up = t => base(t) + .06;
    // Two rods, and the last post aft at x 190.25: st0403.
    rail(k, [[190.25, -v, up(190.25)], [x - .45, -v, up(x)], [x - .13, -v + .13, up(x)], [x, -v + .45, up(x)], [x, -3.3, up(x)]], {h: .95, bars: 2, every: 1.45});
  }));
  s.part({id: 'front/fan-trunks', name: 'Stokehold fan trunks', parent: 'front/quarters-roof', material: WHITE, net: ['air/duct/stoke-5/trunk', 'air/duct/stoke-6/trunk'], evidence: `${NARA}, profile and plan, for the form; wire mesh by a photograph of the roof of Olympic, June 1911 (b133)`, status: 'sister', ship: 'Olympic'}, g => {
    for (const t of plan.roofVents.trunks.filter(q => q.parent === 'uptake-1').map(read)) trunk(g, {...t, h: t.rise, z0: base(t.face) + .06});
  });
  s.part({id: 'front/hood', name: 'Starboard ventilator hood', parent: 'front/quarters-roof', material: WHITE, evidence: 'Stuart, st0384, st0388', ...OPEN}, g => photographed(g, casing.b, base(casing.b) + .06));
  fans(s, 'front/cowl', 'front/quarters-roof', FANS.filter(f => f.x > 165.96));
  s.part({id: 'front/roof-gear', name: 'Gratings, small skylights and vents of the quarters roof', parent: 'front/quarters-roof', material: WHITE, evidence: `${BOOK}: b122, b123`, ...OPEN}, g => {
    for (const q of gratings(1)) grating(g, q);
    small(g, 171.9, -.82, 1.35); small(g, 174.8, .82, 1.35);
    g.put('topside/mushroom', 171.0, 3.9, surface(171, 3.9)); g.put('topside/gibbs', 167.0, 0, surface(167, 0));
    g.at(place(171.5, 3.5, surface(171.5, 3.5)), () => { g.mat(WHITE); g.turn([[.24, 0], [.24, .015], [.17, .03], [.17, .75], [.2, .76], [.2, .8], [0, .82]], 14); g.mat('store/porcelain'); g.turn([[.09, .82], [.05, .86], [.08, .89], [.05, .93], [.07, .96], [.03, 1.0], [0, 1.02]], 10); });
  });
}
// The hood of fan 7, measured from photographs: sloping shoulders, rounded head,
// mouth ahead.
function photographed(g, fore, z0) {
  // Depth .9: its side is half as wide in Stuart as one of 1.7 comes out, and
  // st0386 shows it from abeam. Head and mouth .15 and .2 lower than once read.
  const a = fore - .95, b = fore - .05, c = -3.033, neck = [c - 1.67, c + .23], head = [c - 1.82, c + .63], H = 2.45;
  const out = [[neck[0] - .12, 0], [neck[1] + .3, 0], [neck[1] + .1, .5], [neck[1], .88], [head[1] - .08, 1.2], [head[1] - .02, 1.55]];
  for (const t of range(0, Math.PI / 2, 5)) out.push([head[1] - .02 - .28 * (1 - Math.cos(t)), H - .28 + .28 * Math.sin(t)]);
  for (const t of range(0, Math.PI / 2, 5)) out.push([head[0] + .28 - .28 * Math.sin(t), H - .28 + .28 * Math.cos(t)]);
  out.push([head[0], 1.47], [neck[0], .92], [neck[0], .45]);
  const m = [head[0] + .22, 1.39, head[1] - .24, 1.94], at = x => ([y, v]) => [x, y, z0 + v];
  g.mat(WHITE); g.fill(out, at(b), {holes: [m], step: .3}); g.fill(out, at(a), {step: .5, flip: true});
  const ring = [...out, out[0]]; g.loft([a, b].map(x => ring.map(([y, v]) => [x, y, z0 + v])), {creaseCol: [1, out.length - 1]});
  // A flat bar round the fore edge.
  g.loft([[-.03, 0], [-.03, .018], [.004, .018], [.004, 0]].map(([d, k]) => ring.map(([y, v], i) => { const p = ring[(i + ring.length - 2) % (ring.length - 1)], q = ring[(i + 1) % (ring.length - 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [b + d, y + (q[1] - p[1]) / l * k, z0 + v - (q[0] - p[0]) / l * k]; })), {both: true});
  // Close behind the mesh and lower than the mouth: no one looks under it from above.
  g.mat(VOID); g.quad([b - .12, m[0] - .1, z0 + m[1] - .3], [0, m[2] - m[0] + .2, 0], [0, 0, m[3] - m[1] + .4], {});
  // Black wire and no posts: in Stuart the mouth is one black field from side to side. Three white
  // posts and a grey mesh stood in it, which no photograph of this hood shows.
  g.mat(MESH); mesh(g, (u, v) => [b - .02, mix(m[0], m[2], u), z0 + mix(m[1], m[3], v)], m[2] - m[0], m[3] - m[1], .08, .004);
}

// At the edge of the boat deck, forward of x 150.
export function frontRail(s) {
  s.part({id: 'front/boat-rail', name: 'Breastwork abaft the wing cabs', parent: 'front/boat-deck', material: WHITE, evidence: 'Stuart (st0343), st0333, st0391: solid white plate from the wing cab to boats 3 and 4', ...OPEN}, g => twice(g, k => breastwork(k, FORE_BREAST)));
}

// From the breastwork aft.
export function boatRail(s) {
  s.part({id: 'upper/boat-rail', name: 'Rail and breastwork at the edge of the boat deck', parent: 'deck/boat', material: WHITE, evidence: 'st0397, st0338, st0313 for the breastwork; st0393 and st0394 for the rail; Rau (Olympic) for the bar between the classes', ...OPEN}, g => twice(g, k => {
    breastwork(k, BREAST);
    const taken = AFTER_BOATS.map(id => [foot(id, -1)[0] - CLEAR, foot(id, 1)[1] + CLEAR]).sort((a, b) => a[0] - b[0]), A = plan.weather.boat.a + .1;
    let at = A; for (const [a, b] of taken) { if (a - at > .5) rail(k, [[at, .126 - edgeHalf(at), z(at)], [a, .126 - edgeHalf(a), z(a)]], {h: 1.07, bars: 4, wood: at === A, every: 1.5}); at = b; }
    // The heavy top is white, and the rods meet bare in the corners: foreground of st0393 and st0394.
    rail(k, [[A, .126 - edgeHalf(A), z(56)],[A, -9.75, z(56)], [51.55, -9.6, z(51.6)], [51.55, 0, z(51.6)]], {h: 1.07, bars: 4, wood: WHITE, every: 1.7, back: .45});
  }));
  classBar(s);
}

// The edge of a raised roof: an upright plate from .07 under the planks to .07 over them,
// `thick` through, with a nosing and a dark line under it. Rau: .13 high with a nosing
// of .08; st0393 and st0394 show the same on Titanic. upper.mjs draws it.
// The floor of the after roof came down by .089 (plan.mjs RAISED) and its top edge did not: in both
// photographs only the floor stood too high (#2651). So .159 over the planks. Round the roof of
// the lounge nobody has read it; it is taken to be the same.
export const COAMING = {up: .159, down: .07, thick: .012, post: .036};
// Posts of the rail on the house of funnel 4, which goes round its after corners only. To
// port in st0394 at x 75.37, 73.96, 72.61, the corner, y 1.65 and .41; to starboard in st0393
// at 75.28, 73.78, 72.39, the corner, -1.64 and -.37: the same on both sides.
export const HOUSE4 = [[75.33, 2.96], [73.87, 2.96], [72.50, 2.96], [71.55, 2.88], [71.42, 1.645], [71.42, .39]];
export function platformRails(s) {
  s.part({id: 'upper/platform-rails', name: 'Rails round the raised roofs', parent: 'upper/platforms', material: WHITE, evidence: `${NARA} for the runs; st0394 for the form`, ...OPEN}, g => {
    let run = null; const runs = [];
    for (const r of house.rails) { if (run && Math.hypot(run.at(-1)[0] - r.a[0], run.at(-1)[1] - r.a[1]) < .02) run.push(r.b); else runs.push(run = Object.assign([r.a, r.b], {rise: r.rise})); }
    // The posts stand within the coaming and are riveted to it, their feet on its ledge,
    // without palms: Rau, st0394. Rods .38, .66 and .97 over the ledge.
    // An end beside the steps moves in from the edge only, not along it.
    const beside = (p, j) => HEADS.some(h => h.j === j && Math.abs(p[1 - j] - h.at[1 - j]) < .01 && Math.abs(Math.abs(p[j] - h.at[j]) - h.half) < .01);
    for (const r of runs) { const cx = r.reduce((t, p) => t + p[0], 0) / r.length, d = COAMING.post; rail(g, r.map(p => [p[0] + (beside(p, 0) ? 0 : Math.sign(cx > 100 ? 130 - p[0] : 75 - p[0]) * d), p[1] - (beside(p, 1) ? 0 : Math.sign(p[1]) * d), z(p[0]) + r.rise - COAMING.down]), {h: .97, bars: [.38, .66, .97], bare: true}); }
    compass(g);
  });
  // One bar only, on stanchions 1.23 apart: st0394, on the house of funnel 4.
  s.part({id: 'upper/casing-rails', name: 'Rails on the casings', parent: 'upper/roofs', material: WHITE, evidence: 'st0394 for the house of funnel 4; b137 and b139 for the others', ...OPEN}, g => {
    const run = (list, posts) => rail(g, list.map(([x, y]) => [x, y, surface(x, y)]), {h: .95, bars: 1, every: 1.23, posts: posts?.map(([x, y]) => [x, y, surface(x, y)])});
    run([[HOUSE4[0][0], 2.96], [71.75, 2.96], [71.55, 2.88], [71.42, 2.6], [71.42, -2.6], [71.55, -2.88], [71.75, -2.96], [HOUSE4[0][0], -2.96]], [1, -1].flatMap(k => HOUSE4.map(([x, y]) => [x, k * y])));
    // Right across the after edge of the engine house: posts at y 4.16, 2.76 and 1.82 (st0394).
    // The roof falls away under its after edge: the posts reach .025 down to it.
    rail(g, [[102.3, 6.58], [94.5, 6.58], [94.27, 6.35], [94.27, -6.35], [94.5, -6.58], [102.3, -6.58]].map(([x, y]) => [x, y, surface(x, y)]), {h: .95, bars: 1, every: 1.23, down: .025});
    run([[120.1, 3.02], [114.95, 3.02], [114.95, 5.03], [112.13, 5.03], [112.13, 3.02], [106.45, 3.02], [106.24, 2.8], [106.24, -2.8], [106.45, -3.02], [107.65, -3.02], [107.65, -4.97], [110.35, -4.97], [110.35, -5.9], [114.95, -5.9], [114.95, -3.02], [120.1, -3.02]]);
  });
}
// A small plated box on four splayed legs, held by crossed rods.
// Its floor by two photographs of Titanic: the under side in st0386 gives 4.18
// over the boat deck, the dark cap of the sides in Stuart (px 1760, 1842) 5.2,
// which is a floor at 4.1. The plan has 3.51. With the camera of crew/photos the
// under side in st0386 stands .2 higher: 4.3. The legs spread as in st0386, where
// a stair stands abaft it too, down to x 129.15. Its place: photo-places.mjs.
export const COMPASS = {floor: 4.30, spread: 1.67, run: 2.0, awning: 1.62};
function compass(g) {
  const {a, b, lo, hi} = house.platforms.find(p => p.id === 'compass-platform'), m = [(a + b) / 2, (lo + hi) / 2], roof = house.platforms.find(p => p.id === 'boat-lounge-raised-roof').rise, zz = z(m[0]) + COMPASS.floor, foot = z(m[0]) + roof, F = COMPASS.spread;
  g.mat(TEAK); g.box([a, lo, zz - .06], [b, hi, zz], {bevel: .01});
  const corner = [[a, lo], [b, lo], [b, hi], [a, hi]], legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j], k) => [[...corner[k], zz - .1], [m[0] + i * F, m[1] + j * F, foot]]);
  g.mat(WHITE); g.box([a - .03, lo - .03, zz - .16], [b + .03, hi + .03, zz - .05], {bevel: .01});
  // Plated sides, open aft in the middle where the stair arrives.
  const H = 1.07, door = .4, w = .02;
  for (const [p, q] of [[[a, lo - w], [b, lo]], [[a, hi], [b, hi + w]], [[b, lo - w], [b + w, hi + w]], [[a - w, lo - w], [a, m[1] - door]], [[a - w, m[1] + door], [a, hi + w]]]) { g.mat(WHITE); g.box([...p, zz - .02], [...q, zz + H], {}); g.mat(TEAK); g.box([p[0] - .03, p[1] - .03, zz + H], [q[0] + .03, q[1] + .03, zz + H + .035], {bevel: .01}); }
  g.mat(WHITE); for (const [x, y] of corner) g.tube([[x, y, zz + H], [x, y, zz + COMPASS.awning]], .016, 6, {caps: true});
  // Awning laced to the four posts, hanging hollow between its ends, .3 deep at the
  // edge: st0386, u 1499 to 1515, v 889 to 892. Dark there against the light: its cloth is inferred.
  { const N = 8, top = (i, j) => { const t = i / N; return [mix(a - .05, b + .05, t), mix(lo - .05, hi + .05, j / N), zz + COMPASS.awning - .30 * Math.sin(Math.PI * t) * .55]; }, rows = range(0, N, N).map(i => range(0, N, N).map(j => top(i, j)));
    g.mat('store/canvas-painted'); for (const flip of [false, true]) g.loft(rows, {flip});
    for (const j of [0, N]) for (const flip of [false, true]) g.loft([0, -.26].map(d => rows.map(r => [r[j][0], r[j][1], r[j][2] + d])), {flip});
    for (const i of [0, N]) for (const flip of [false, true]) g.loft([0, -.26].map(d => rows[i].map(p => [p[0], p[1], p[2] + d])), {flip});
    g.mat(WHITE); }
  for (const [top, end] of legs) { g.tube([top, end], .05, 10); g.at(place(...end), () => g.turn([[.2, 0], [.2, .02], [.07, .04], [.055, .1]], 12)); }
  for (let k = 0; k < 4; k++) { const [t0, e0] = legs[k], [t1, e1] = legs[(k + 1) % 4]; if (k === 3) continue; g.tube([t0, e1], .011, 5); g.tube([t1, e0], .011, 5); }
  // The stair, .62 wide: strings, open treads, a hand rail on each side.
  const x0 = a - .05, x1 = a - COMPASS.run, low = surface(x1, m[1]), n = 12, on = t => [mix(x1, x0, t), mix(low, zz, t)];
  for (const k of [-1, 1]) {
    const y = m[1] + k * .31, [p, q] = [on(0), on(1)]; g.mat(DARK);
    g.loft([y - .018, y + .018].map(v => [[p[0] - .09, p[1]], [p[0] + .09, p[1]], [q[0], q[1] - .17], [q[0], q[1]], [q[0] - .06, q[1]]].map(([u, w]) => [u, v, w])), {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4]});
    for (const v of [y - .018, y + .018]) for (const flip of [false, true]) g.fill([[p[0] - .09, p[1]], [p[0] + .09, p[1]], [q[0], q[1] - .17], [q[0], q[1]], [q[0] - .06, q[1]]], ([u, w]) => [u, v, w], {step: 2, flip});
    g.mat(WHITE); g.tube([[...on(.08)], [...on(.98)]].map(([u, w]) => [u, y + k * .03, w + .86]), .016, 6, {caps: true});
    for (const t of [.08, .53, .98]) { const [u, w] = on(t); g.tube([[u, y + k * .03, w - .02], [u, y + k * .03, w + .86]], .013, 6); }
  }
  g.mat(TEAK); for (let i = 1; i < n; i++) { const [u, w] = on(i / n); g.box([u - .1, m[1] - .292, w - .028], [u + .1, m[1] + .292, w], {}); }
  if (!NEW) binnacle(g, m[0], m[1], zz);
}

// Read in photographs of Titanic: funnel 3 in Stuart and st0386, .5 to .6 under
// the profile; funnel 2 in st0386 only, its curved back .5 under it; the forward
// one of funnel 1 in both, .55 and .6. The after one of funnel 1 is taken to be
// like the three: st0386 shows sky where the profile has its head.
const read = t => TRUNKS[t.id] ? {...t, ...TRUNKS[t.id]} : t;
export const TRUNKS = {'uptake-1/fore-fan-trunk': {rise: 1.57, mouth: [.05, 1.42]}, 'uptake-1/aft-fan-trunk': {rise: 1.86, mouth: [.05, 1.65]},'uptake-3/fore-fan-trunk': {rise: .46, mouth: [-1.72, .36]}, 'uptake-2/fore-fan-trunk': {rise: 2.36, mouth: [.68, 1.96]}};
export function roofGear(s) {
  kinds(s);
  const L = house.afterLight, hall = z(161.7) + RISE['grand-entrance'] + .05, cx = (L.a + L.b) / 2;
  s.part({id: 'upper/grand-dome-light', name: 'Skylight over the forward grand staircase', parent: 'upper/roofs', material: WHITE, evidence: `${NARA}, profile: a flat-topped box, 157.47 to 165.60 long and about 1.5 high; ${BOOK}, b122, for nine lights by five`, ...OPEN},
    // st0386, from abeam and 8.8 dots to the metre: top 1.78 over the roof, and in its side one dark row 5.6 long
    // and .2 high, parted in five, .46 to .65 over the roof. Eight small lights under the eave stood here. NARA's
    // "about 1.5" is a scaled height. The other side is taken to be alike.
    g => cover(g, {a: 157.47, c: 165.60, lo: -3.15, hi: 3.15, zz: hall, h: 1.78, nx: 9, ny: 5, slot: {x0: 158.86, x1: 164.42, foot: .46, head: .65, n: 5}}));
  s.part({id: 'upper/after-dome-light', name: 'Skylight over the after grand staircase', parent: 'upper/roofs', material: WHITE, evidence: `${NARA}, “Dome over 1st Cl Ent”, for its place and size; ${BOOK}, b139, for seven lights by five`, ...OPEN},
    g => cover(g, {a: L.a, c: L.b, lo: L.lo, hi: L.hi, zz: z(cx), h: 1.35, nx: 7, ny: 5}));
  s.part({id: 'upper/fan-trunks', name: 'Stokehold fan trunks', parent: 'upper/roofs', material: WHITE, net: [1, 2, 3, 4].map(n => `air/duct/stoke-${n}/trunk`), evidence: `${NARA}, profile and boat deck, for the form; wire mesh by a photograph of the roof of Olympic, June 1911 (b133)`, status: 'sister', ship: 'Olympic'}, g => {
    for (const t of plan.roofVents.trunks.filter(q => q.parent !== 'uptake-1').map(read)) trunk(g, {...t, h: Math.max(0, t.rise), z0: z(t.face) + house.rooms.find(r => r.id === t.parent).rise + .06});
  });
  fans(s, 'upper/roof-fans', 'upper/roofs', FANS.filter(f => f.x < 165.96));
  s.part({id: 'upper/roof-gear', name: 'Gratings and vents of the casings', parent: 'upper/roofs', material: WHITE, evidence: `${BOOK}: b122, b137`, ...OPEN}, g => {
    for (const n of [2, 3]) for (const q of gratings(n)) grating(g, q);
    for (const [x, y] of [[113.2, 4.1], [113.3, -4.3], [108.2, -3.6]]) g.put('topside/mushroom', x, y, surface(x, y));
  });
}

// ------------------------------------------------------- seats and chairs

// A strip of even thickness `t` along [x, z] points, from y0 to y1.
function stick(g, pts, y0, y1, t) {
  const off = k => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * k, p[1] + (b[0] - a[0]) / l * k]; });
  let ring = [...off(-t / 2), ...off(t / 2).reverse()]; const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) ring = ring.reverse();
  g.loft([y0, y1].map(y => ring.map(([x, v]) => [x, y, v])), {closeU: true, flip: true, creaseCol: ring.map((_, i) => i)});
  const n = pts.length; for (const [y, flip] of [[y0, false], [y1, true]]) for (let i = 1; i < n; i++) { const a = off(-t / 2), b = off(t / 2); g.fill([a[i - 1], a[i], b[i], b[i - 1]], ([x, v]) => [x, y, v], {step: 3, flip}); }
}
// Six slats side by side with light between them.
const slats = (g, pts, w, far) => { const n = far ? 3 : 6, one = 2 * w / n; for (let i = 0; i < n; i++) stick(g, pts, -w + one * (i + .2), -w + one * (i + .8), .012); };
// Folded and stood on end, as in st0394: arched head board, short slats, a rail,
// long slats, and under the lower rail two pairs of legs, one within the other.
function folded(g, far) {
  const W = .24, bar = (z0, z1, x0 = 0, w = W) => g.box([x0, -w, z0], [x0 + .024, w, z1], {bevel: far ? 0 : .005, step: 3});
  for (const k of [-1, 1]) g.box([0, k * W - .016, .02], [.026, k * W + .016, 1.05], {step: 3});
  // The head board: its upper edge is arched.
  const head = [[-W, 1.03], [W, 1.03], ...range(1, -1, far ? 4 : 10).map(t => [W * t, 1.16 - .06 * t * t])];
  for (const [x, flip] of [[0, true], [.026, false]]) g.fill(head, ([y, v]) => [x, y, v], {step: 3, flip});
  g.loft([0, .026].map(x => head.map(([y, v]) => [x, y, v])), {closeU: true, creaseCol: [0, 1, 2]});
  slats(g, [[.012, .885], [.012, 1.035]], W - .03, far); bar(.855, .89); slats(g, [[.012, .35], [.012, .86]], W - .03, far); bar(.315, .35);
  // Seat frame and inner legs, folded behind it.
  const V = W - .055; for (const k of [-1, 1]) g.box([-.05, k * V - .014, .02], [-.024, k * V + .014, .80], {step: 3});
  bar(.40, .435, -.05, V); bar(.76, .795, -.05, V); bar(.08, .11, -.05, V);
  if (far) return;
  for (const k of [-1, 1]) g.box([-.09, k * (W + .004) - .02, .34], [-.055, k * (W + .004) + .02, .92], {bevel: .008, step: 3});
  g.mat('store/cane-woven'); g.quad([-.038, -V, .435], [0, 2 * V, 0], [0, 0, .325], {step: 3}); g.quad([-.038, -V, .435], [0, 2 * V, 0], [0, 0, .325], {step: 3, back: true});
}
// Open, back to the wall at x 0, leg rest forward: st0312 and st0399.
function opened(g, far) {
  const W = .265, bar = (x, z) => g.box([x - .014, -W, z - .014], [x + .014, W, z + .014], {step: 3}), back = [[.05, .92], [.30, .60], [.55, .33]], rest = [[.98, .42], [1.12, .36], [1.26, .22], [1.40, .05]];
  for (const k of [-1, 1]) { const y = k * W, on = (pts, w = .014, t = .032) => stick(g, pts, y - w, y + w, t);
    if (far) { for (const p of [[back[0], back[2]], [back[2], rest[0]], [rest[0], rest[2]], [rest[2], rest[3]], [[.30, .60], [.86, .585]], [[.36, .53], [.92, .015]], [[.86, .40], [.40, .015]]]) g.loft(p.map(([x, z]) => [[x, y, z - .016], [x, y, z + .016]]), {both: true}); continue; }
    on([[.05, .92], [.55, .33]]); on([[.50, .335], [1.0, .42]]); on(rest); on([[.30, .60], [.86, .585]], .026, .022);
    // Legs crossed under the seat, and the prop of the arm.
    on([[.36, .53], [.92, .015]], .012); on([[.86, .40], [.40, .015]], .012); on([[.80, .585], [.80, .40]], .012, .028); }
  if (far) { for (const [p, q] of [[back[0], back[2]], [rest[0], rest[2]], [rest[2], rest[3]]]) for (const v of [-.16, 0, .16]) g.loft([p, q].map(([x, z]) => [[x, v - .05, z], [x, v + .05, z]]), {both: true}); }
  else { slats(g, back, W - .03, far); slats(g, rest, W - .03, far); }
  bar(.05, .92); bar(.98, .42); bar(.44, .05); bar(.88, .05); bar(1.39, .06);
  g.mat('store/cane-woven'); for (const b of [false, true]) g.quad([.54, -W + .014, .35], [.42, 0, .066], [0, 2 * W - .028, 0], {step: 3, back: b});
}
// Slats on three scrolled castings, 2.37 long.
function bench(g, far) {
  const L = 1.185, e = far ? 0 : .006;
  // Narrow slats set close, seat and back: from afar they are one dark board.
  for (const [x, z] of far ? [[.04, .435], [.2, .435]] : [[-.055, .425], [.01, .435], [.075, .44], [.14, .44], [.205, .437], [.27, .425]]) g.box([x - (far ? .08 : .027), -L, z - .012], [x + (far ? .08 : .027), L, z + .012], {bevel: far ? 0 : .005, step: 3});
  for (const [x, z] of far ? [[-.14, .56], [-.19, .71]] : [[-.105, .475], [-.128, .54], [-.151, .605], [-.173, .67], [-.193, .735], [-.21, .795]]) g.box([x - .011, -L, z - (far ? .07 : .027)], [x + .011, L, z + (far ? .07 : .027)], {bevel: e && .005, step: 3});
  g.mat(IRON);
  const curl = (c, r, a, b, n = 8) => range(a, b, n).map((t, i) => [c[0] + r * (1 - .55 * i / n) * Math.cos(t), c[1] + r * (1 - .55 * i / n) * Math.sin(t)]);
  for (const y of [-L + .1, 0, L - .1]) {
    const t = (pts, r) => g.tube(pts.map(([x, z]) => [x, y, z]), r, far ? 3 : 6, {caps: !far});
    if (far) { t([[.32, 0], [.27, .41], [-.1, .41], [-.215, .79]], .016); t([[-.24, 0], [-.1, .41]], .016); continue; }
    t([[.33, .012], [.27, .10], [.25, .22], [.31, .33], [.30, .40], [.1, .41], [-.1, .41], [-.14, .52], [-.215, .79]], .017); t([[-.27, .012], [-.19, .10], [-.13, .24], [-.10, .41]], .017);
    // Arm with its scroll, and the scroll between the legs.
    t([[-.16, .62], [0, .66], [.16, .64], ...curl([.25, .58], .075, 1.7, -3.4)], .013); t([[.22, .41], [.20, .52], [.19, .60]], .012);
    t([...curl([.12, .24], .11, -2.6, 2.4), ], .010); t(curl([-.03, .25], .09, 5.6, .6), .010);
    // A bar from foot to foot, bent up in the middle: st0402.
    t(range(-1, 1, 6).map(v => [.03 + .26 * v, .16 - .06 * v * v]), .011);
    for (const x of [.33, -.27]) g.box([x - .035, y - .03, 0], [x + .035, y + .03, .014], {});
  }
}

// The nests of folded chairs abaft the raised roof to port: five of them side by
// side in st0394, one chair behind another. Places and lean of the front row were fitted
// in the camera of deck-port-large together with the form of the chair: rear feet at x 62.3
// to 62.9, middles at y 7.95, 7.34, 6.72, 6.17 and 5.58, seats leaning back 108 degrees. So
// each lies on the next, and the last on the edge of the raised roof at x 64.93. At .31
// each, the least our chair can do in that lean, that makes six. The depth is not seen.
// Another row, dark, on the raised roof. Its height in both prints, against ours drawn from
// the same places, puts it at about x 67.6, not by the bench at the casing. There the bed and
// motor of fan 37 stand, to x 67.82; so it is set at 68.15, just before them, which makes it
// 3 per cent lower in the prints, within what the height can be read to. On the same lines
// of sight its port end is then at y 2.03, its starboard end at -2.28. Upright our chair
// needs .262, so 15 fill it; hers cannot be counted.
// The first and the fifth of the front row have a white card and no star. Behind
// them the two makes are mixed by guess.
export const NEST = .31, PACK = .278, FRONT = 62.75;
export const CHAIRS = [
  ...range(7.93, 5.59, 4).flatMap((y, i) => range(0, 5, 5).map(j => ({x: FRONT + j * NEST, y, turn: Math.PI, lean: LEAN, holman: j ? (i + 2 * j) % 3 === 0 : i % 4 === 0, covered: j > 0 && i > 0}))),
  ...range(0, 14, 14).map(i => ({x: 68.15, y: -2.05 + i * PACK, turn: Math.PI / 2, holman: i % 3 === 1, covered: i % 14 > 0})),
];
// A chair covered by its neighbours, or by the steps beside the last nest, shows
// edges only: it takes the plain form from
// afar at every distance. Star and card are in the front row alone.
const folds = c => ({folded: true, ...(c.lean && {lean: c.lean}), ...(c.covered ? {form: 'far'} : c.holman && {maker: 'holman', card: true})});
// Benches read from the photographs, in place of the two the plan puts there. The
// crest reaches .327 behind the origin, so against a wall it stands .34 off.
export const BENCHES = [
  {x: 64.45, y: -6.72, turn: Math.PI}, {x: 62.98, y: 3.50, turn: Math.PI / 2},
  // On the raised roof, both st0393: end on at the starboard rail, near foot at x 72;
  // and against the after wall of the casing, its starboard end at y -1.86.
  {x: 73.10, y: -7.90, turn: Math.PI / 2}, {x: 70.974, y: -.715, turn: Math.PI},
];
// Beside the starboard rail of A in st0402, 3 m abaft the plan's mark.
export const A_BENCH = {plan: [42.335, -2.606], x: 38.48, y: -2.66}; // its near foot at x 39.68
// An angle of 0 in the plan's list faces port. Our things face +x, so each needs
// a quarter turn more. Without it benches stood through the walls (#507).
const FACE = Math.PI / 2;
export function seats(s) {
  const z0 = i => { const d = deckZ(i.d, i.x); return d + (i.z - d > .4 ? i.z - d : 0); };
  for (const c of CHAIRS) s.put('prop/deck-chair', c.x, c.y, surface(c.x, c.y), c.turn, {with: folds(c), stand: 'topside/chair-folded'});
  for (const b of BENCHES) s.put('prop/deck-bench', b.x, b.y, surface(b.x, b.y), b.turn, {stand: 'topside/bench'});
  for (const i of plan.promDeck.items) {
    const turn = (i.angle ?? 0) + FACE;
    if (i.kind === 'deckSettee' && !(i.d === 'boat' && i.x > 60)) { const own = i.d === 'A' && Math.hypot(i.x - A_BENCH.plan[0], i.y - A_BENCH.plan[1]) < .05 ? A_BENCH : i; s.put('prop/deck-bench', own.x, own.y, own === i ? z0(i) : deckZ('A', own.x), turn, {stand: 'topside/bench'}); }
    if (i.kind === 'boatWinch' && !WINCHES) s.put('boatWinch', i.x, i.y, z0(i), turn); // else winches.mjs
    // On A they stood open in rows, backs to the wall, on 10 and 11 April. The
    // plan's mark is .46 clear of the wall.
    if (i.kind === 'stowedChair' && i.d === 'A') s.put('prop/deck-chair', i.x - Math.cos(turn) * .44, i.y - Math.sin(turn) * .44, z0(i), turn, {with: {rest: 'down'}, stand: 'topside/chair-open'}); // foot rests hanging: st0312, st0285
  }
}

// ------------------------------------------------- steps to the raised roofs

// Dark strings and open treads between bent hand rails: st0369 (*Titanic*, 11
// April 1912) and st0393, and Rau near. Their places and breadth: photo-places.mjs.
const BLACKENED = 'store/teak-dark', CORD = 'store/cord-white';
// The hand rail in the plane of a string, [along, up], from the post down.
export const hand = (H, l) => [[l + .02, H + .84], [l - .08, H + .66], [.44 * l, 1.04 * H], [.32 * l, .82 * H], [.265 * l, .66 * H], [.28 * l, .53 * H], [.36 * l, .46 * H], [.46 * l, .445 * H], [.52 * l, .45 * H]];
export function roofSteps(s) {
  s.part({id: 'upper/roof-steps', name: 'Steps to the raised roofs', parent: 'upper/ladders', material: DARK, evidence: 'st0369, st0393 and st0394 for form; NARA 5722336 for the places, but st0393 for the starboard one aft', status: 'photograph'}, g => {
    // The one to the compass platform is drawn with the platform.
    for (const t of house.stairs) if (!t.base) {
      const a = t.start, b = t.finish, cm = v => Math.round(v * 100) / 100, w = cm(t.width / 2);
      const foot = z(a[0]), H = cm(z(b[0]) + t.treads.at(-1).lift - foot), l = cm(Math.hypot(b[0] - a[0], b[1] - a[1])), n = t.treads.length + 1;
      // One kind for each size, to the centimetre, with a plainer form for the distance.
      const name = twoForms(g, `topside/steps-${[H, l, 2 * w].map(v => Math.round(v * 100)).join('-')}`, {label: 'Steps to a raised roof', material: DARK, evidence: 'st0369, st0393, st0394', status: 'photograph'}, 18, (g, far) => {
        // `w` is half the breadth over all, `s` the middle of a string.
        const s = w - .016, dz = H / n, D = l / n; g.mat(BLACKENED);
        for (let i = 1; i < n; i++) g.box([D * (i - .55), -w + .03, dz * i - .032], [D * (i + .62), w - .03, dz * i], far ? {skip: '-y+y'} : {bevel: .008});
        if (far) {
          // A string is a plank .032 thick, a hand rail five straight runs.
          for (const k of [-1, 1]) {
            for (const [v, flip] of [[k * s - .016, false], [k * s + .016, true]]) g.fill([[-.16, .02], [.06, .02], [l + .02, H - .22], [l - .06, H - .03]], ([x, q]) => [x, v, q], {step: 2, flip});
            g.loft([-.016, .016].map(o => [[-.16, .02], [l - .06, H - .03]].map(([x, q]) => [x, k * s + o, q])), {both: true});
          }
          g.mat(CORD); for (const k of [-1, 1]) g.tube(hand(H, l).filter((_, i) => i % 2 === 0).map(([x, h]) => [x, k * w, h]), .014, 4);
          return;
        }
        // Strings, rounded at the head.
        const out = [[-.14, .02], [.06, .02], [l + .02, H - .22], ...range(0, 2.3, 7).map(q => [l - .05 + .07 * Math.cos(q), H - .10 + .07 * Math.sin(q)]), [-.15, .09], [-.16, .05]];
        for (const k of [-1, 1]) { for (const [v, flip] of [[k * s - .016, false], [k * s + .016, true]]) g.fill(out, ([x, q]) => [x, v, q], {step: 1, flip}); g.loft([-.016, .016].map(o => out.map(([x, q]) => [x, k * s + o, q])), {closeU: true, flip: true, creaseCol: [0, 1, 2]}); }
        // Small shoes, as dark as the strings.
        for (const k of [-1, 1]) g.box([-.15, k * s - .028, 0], [.05, k * s + .028, .02], {bevel: .005});
        // A thin iron rod served with cord and painted pale. It springs from the post under
        // its head, hangs nearly straight, swings out abaft the string and comes back to an
        // eye on the outer face of it: Rau, near; st0393 and st0394 show the same bow.
        g.mat(CORD); for (const k of [-1, 1]) { g.tube(bend(hand(H, l), 3).map(([x, h]) => [x, k * (w + (x < l * .7 ? .02 : 0)), h]), .014, 8, {caps: true}); }
        g.mat(IRON); for (const k of [-1, 1]) { const [x, h] = hand(H, l).at(-1); g.at(place(x, k * w, h), () => g.turn([[.001, -.022], [.020, -.014], [.020, .014], [.001, .022]], 8)); }
      });
      g.put(name, ...a, foot, Math.atan2(b[1] - a[1], b[0] - a[0]));
    }
  });
}
// ------------------------------------------- after decks, wells and the poop

// Six bars evenly spaced, .92 high, stanchions 1.28 apart: st0402 for the front
// of the poop, st0311 for the break of the forecastle.
export const SIX = {h: .92, bars: 6, every: 1.28};
// The after end of A deck: a heavy round wooden top, four rods, a high toe plate and
// rounded corners, all read from st0402. The rods lie closer below.
// The numbers were read again when the camera of st0402 was put right: they were .27 to
// 1.0, and the toe .15. The top is as pale as the planks where the light falls on it.
export const AFTER = {h: 1.05, bars: [.33, .50, .67, .88, 1.05], every: 1.25, wood: 'store/teak-weathered' /* #2694 */, thick: .045, toe: .22, curved: true};
export function afterRail(s) {
  const zA = x => deckZ('A', x), a0 = plan.weather.A.a, y1 = edgeHalf(a0) - .1;
  s.part({id: 'upper/a-end-rail', name: 'Rail at the after end of A deck', parent: 'deck/A', material: WHITE, evidence: 'st0402: heavy round wooden top, pale on its upper side, four rods, toe plate, rounded corners', status: 'photograph'}, g => {
    // .10 out from the walls below, .09 within the edge of the deck.
    const one = [[a0 + .1, -y1], ...afterEdge(.10).slice(6).reverse().map(([x, y]) => [x === a0 ? a0 + .1 : x, y])], run = [...one, ...one.map(([x, y]) => [x, -y]).reverse()].map(([x, y]) => [x, y, zA(Math.max(x, plan.strips.A[0].a))]);
    // In lengths, cut in the middle of a straight, so that only the corners near
    // the eye are drawn in full and those behind it not at all.
    const lengths = [[run[0]]]; let gone = 0;
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > 2 && gone + l / 2 > 6 && i < run.length - 1) { const m = a.map((v, j) => mix(v, b[j], .5)); lengths.at(-1).push(m); lengths.push([m]); gone = -l / 2; }
      lengths.at(-1).push(b); gone += l;
    }
    // Each has a far form, drawn about its middle. The posts have one of their own.
    lengths.forEach((part, n) => {
      const O = [0, 1, 2].map(j => (Math.min(...part.map(p => p[j])) + Math.max(...part.map(p => p[j]))) / 2);
      g.put(twoForms(g, `topside/a-end-rods-${n + 1}`, {label: 'Rods of the rail at the after end of A deck', material: WHITE, evidence: 'st0402', status: 'photograph'}, 22, (k, far) => {
        const path = rounded(part, .5, far ? 2 : 9).map(p => p.map((v, i) => v - O[i]));
        rail(k, path, {...AFTER, only: far ? 'far' : 'rods'});
        // Pale raised margin along the foot.
        k.mat(WHITE); k.mould([[-.09, 0], [-.09, .03], [.09, .03], [.09, 0]], path);
      }), ...O);
    });
    rail(g, rounded(run, .5, 9), {...AFTER, only: 'posts'});
  });
}
// Used by hull.mjs for the poop and by whoever draws the forecastle.
export const sixBars = (g, path, more = {}) => rail(g, path, {...SIX, ...more});

// Low sides and two slopes of flaps, shut, each with one light. `n` to a side.
function skylight(g, {a, b, lo, hi, z0, n}) {
  const m = (a + b) / 2, H = .6, top = 1.0; g.mat(WHITE);
  // The lid lies on the body, whose top was in one plane with its own.
  g.box([a, lo, z0 - .02], [b, hi, z0 + H - .03], {bevel: .015, skip: '-z+z'}); g.box([a - .03, lo - .03, z0 + H - .06], [b + .03, hi + .03, z0 + H], {bevel: .01});
  for (const k of [-1, 1]) { const w = (b - a) / 2, l = Math.hypot(w, top - H); lights(g, (u, v) => [m + k * w * (1 - v), mix(lo, hi, u), z0 + mix(H, top, v)], n, 1, [.16, .16], [k * (top - H) / l, 0, w / l]); }
  g.mat(WHITE); g.box([m - .06, lo - .02, z0 + top - .03], [m + .06, hi + .02, z0 + top + .05], {bevel: .015});
  for (const [y, flip] of [[lo, false], [hi, true]]) g.fill([[a, H - .01], [b, H - .01], [m, top]], ([x, v]) => [x, y, z0 + v], {step: 1, flip});
}
// The heads are seen from behind in st0402, so their mouths look aft. Inferred.
export const COWLS = [['poop-cowl', 22.0, 2.4], ['poop-cowl', 22.0, -2.4], ['poop-cowl-side', 20.75, 4.26], ['poop-cowl-side', 20.75, -5.12], ['poop-cowl-small', 9.06, -3.8], ['poop-cowl-mid', 9.06, -.35], ['poop-cowl-low', 10.2, 0],['poop-cowl-small', 9.06, 3.43]].map(([kind, x, y]) => ({kind, x, y}));
export function poop(s) {
  const zB = x => deckZ('B', x), items = plan.moorings.items;
  s.part({id: 'upper/poop-cowls', name: 'Cowl ventilators of the poop', parent: 'deck/B', material: WHITE, evidence: 'st0402 for place, height and form; that the mouths look aft is inferred', status: 'photograph'}, g => { for (const c of COWLS) g.put('topside/' + c.kind, c.x, c.y, zB(c.x), Math.PI); });
  s.part({id: 'upper/poop-skylights', name: 'Skylights and covered fittings of the poop', parent: 'deck/B', material: WHITE, evidence: `${NARA}, poop deck, for place and size; st0402 for the height of the covers`, status: 'measured', note: 'Height and glazing of the skylights are inferred.'}, g => {
    for (const i of items) {
      if (i.kind === 'skylight') skylight(g, {a: i.a, b: i.b, lo: i.lo, hi: i.hi, z0: zB(i.x), n: 4});
      // Something 1.42 high under laced canvas. What it was is not known.
      if (i.kind === 'covered fitting') {
        const z0 = zB(i.x), H = 1.42, ring = k => range(0, TAU, 20).slice(0, -1).map(t => { const f = v => Math.sign(v) * Math.abs(v) ** .45; return [i.x + i.w / 2 * k * f(Math.cos(t)), i.y + i.h / 2 * k * f(Math.sin(t))]; });
        g.mat('canvas'); g.loft([[1.04, .02], [1, .3], [.97, 1.0], [.9, 1.28], [.7, 1.39], [.35, H], [.01, H + .01]].map(([k, v], j) => ring(k).map(([x, y], q) => [x + (j < 4 ? .012 * Math.sin(q * 2.6 + j) : 0), y, z0 + v])), {closeU: true});
        g.mat('rope'); for (const v of [.22, .8]) g.tube([...ring(1.02), ring(1.02)[0]].map(([x, y]) => [x, y, z0 + v]), .010, 4);
      }
    }
  });
  s.part({id: 'upper/fore-skylight', name: 'Skylight on the forecastle, port', parent: 'hull', material: WHITE, evidence: `${NARA}, forecastle, for place and four lights; height inferred`, status: 'measured'}, g => skylight(g, {a: 224.1, b: 225.7, lo: 7, hi: 9, z0: Math.min(foreTop(224.1), foreTop(225.7)) - .12, n: 2}));
}

// The bridge across the poop, from st0402 taken from the boat deck. The fittings
// stand where the plan has them, and there they fall in the photograph too.
export const BUOYS = [-8.83, -6.61, 5.48, 9.12];
// The two legs under each wing, at the fore edge.
const WING = {x: 2.95, leg: 9.95, thin: 9.4};
// The instruments, much smaller and darker than those of the navigating bridge. Seen
// from forward in st0402: a low pillar with a dark head between two spheres, .72 to the
// foot of the head, and close behind it a pale wheel about .65 across; two telegraphs
// 1.24 high, .5 over their handles. Which was the compass is judged from the spheres.
function dockWheel(g, x, y, z0) {
  const r = .30, h = .87, ring = q => range(0, TAU, 28).map(t => [x - .16, y + q * Math.cos(t), z0 + h + q * Math.sin(t)]);
  g.mat(BRONZE); g.at(place(x, y, z0), () => g.turn([[.15, 0], [.15, .02], [.075, .06], [.06, .70]], 14)); g.box([x - .10, y - .09, z0 + .70], [x + .12, y + .09, z0 + 1.0], {bevel: .03}); g.tube([[x - .20, y, z0 + h], [x - .08, y, z0 + h]], .035, 10, {caps: true});
  g.mat('store/oak-plain'); g.tube(ring(r), .018, 8); for (const t of range(0, TAU, 8).slice(1)) { const at = q => [x - .16, y + q * Math.cos(t), z0 + h + q * Math.sin(t)]; g.tube([at(.03), at(r - .01)], .010, 6); g.tube([at(r + .01), at(r + .09)], .012, 6, {caps: true}); }
}
function dockCompass(g, x, y, z0) {
  g.mat(BRONZE); g.at(place(x, y, z0), () => g.turn([[.14, 0], [.14, .02], [.088, .05], [.085, .72], [.16, .78], [.165, .95], [.15, 1.0], [.001, 1.0]], 18));
  g.mat('store/brass-dull'); g.at(place(x, y, z0 + 1.0), () => g.turn([[.145, 0], [.135, .07], [.09, .13], [.001, .155]], 18));
  g.mat(IRON); for (const k of [-1, 1]) { g.at(place(x, y + k * .235, z0 + 1.02), () => g.turn(range(-Math.PI / 2, Math.PI / 2, 8).map(t => [Math.max(.001, .062 * Math.cos(t)), .062 * Math.sin(t)]), 14)); g.tube([[x, y + k * .15, z0 + .93], [x, y + k * .235, z0 + .96]], .014, 6, {caps: true}); }
}
function dockTelegraph(g, x, y, z0) {
  const c = z0 + 1.05, across = {X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, c], flip: false};
  g.mat(BRONZE); g.at(place(x, y, z0), () => g.turn([[.19, 0], [.19, .02], [.10, .05], [.075, .12], [.062, .80], [.085, .90]], 16));
  // The drum lies athwart, a dial on each face; the handles stand up outside of them.
  g.at(across, () => g.turn([[.15, -.12], [.175, -.12], [.18, -.10], [.17, -.08], [.17, .08], [.18, .10], [.175, .12], [.15, .12]], 22));
  g.mat('store/porcelain'); for (const k of [-1, 1]) g.fill(range(0, TAU, 20).slice(0, -1).map(t => [x + .15 * Math.cos(t), c + .15 * Math.sin(t)]), ([u, v]) => [u, y + k * .117, v], {step: 1, flip: k > 0});
  g.mat(BRONZE); for (const k of [-1, 1]) { g.tube([[x, y + k * .10, c], [x, y + k * .16, c]], .03, 10, {caps: true}); g.tube([[x, y + k * .155, c - .10], [x, y + k * .165, c + .06], [x, y + k * .21, c + .19]], .018, 8, {caps: true}); g.tube([[x, y + k * .19, c + .14], [x, y + k * .235, c + .22]], .028, 8, {caps: true}); }
}
export function dockingBridge(s) {
  const b = plan.moorings.bridge, zz = b.z, D = zz + .06, zB = x => deckZ('B', x), fit = k => b.fittings.filter(f => f[0] === k).map(f => f.slice(1)), aft = 1.61;
  s.part({id: 'upper/docking-bridge', name: 'Docking bridge', parent: 'deck/B', material: WHITE, evidence: `st0402; ${NARA} for the outline and the fittings`, status: 'photograph', note: 'crew/briefs/topside.md'}, g => {
    g.mat(s.planked ? 'deckUnder' : 'teakDeck'); sheet(g, b.ring, {lift: ([x, y]) => [x, y, D - (s.planked ? .05 : 0)]}); // planks: trades/deck-wood.mjs
    g.mat(WHITE); sheet(g, b.ring, {lift: ([x, y]) => [x, y, zz], normal: () => [0, 0, -1], flip: true});
    const area = b.ring.reduce((t, p, i) => { const q = b.ring[(i + 1) % b.ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), R = area < 0 ? [...b.ring].reverse() : b.ring;
    // A narrow grey-white band under a dark edge that stands out over it: st0402.
    const rim = R.map(([x, y]) => [x, y, zz]); g.mould([[0, -.14], [.03, -.14], [.03, -.03], [0, -.03]], rim, {closed: true});
    g.mat(BLACKENED); g.mould([[0, -.03], [.045, -.03], [.055, .02], [.045, .07], [0, .07]], rim, {closed: true}); g.mat(WHITE);
    // Beams across and one along each edge.
    for (const y of [-7.35, -4.6, -2.25, 0, 2.25, 4.6, 7.35]) g.box([1.6, y - .03, zz - .13], [3.08, y + .03, zz], {step: 1.5});
    const post = (x, y, r = .055) => { const f = zB(x); g.tube([[x, y, f], [x, y, zz]], r, 10); g.at(place(x, y, f), () => g.turn([[r + .075, 0], [r + .075, .02], [r + .01, .06]], 10)); };
    // The plan's outermost pairs of posts are closed white boxes in st0402.
    for (const [x, y] of b.supports) if (Math.abs(y) < 8) post(x, y);
    for (const y of [-2.25, 2.25]) post(4.4, y, .04);
    for (const [, y] of fit('telegraph')) g.tube([[3.46, y, zB(3.46)], [3.46, y, zz]], .035, 8);
    for (const k of [-1, 1]) {
      g.mat(WHITE); g.box([1.7, k * 8.45, zB(2.3) - .03], [3.0, k * 8.93, zz], {bevel: .015}); g.box([3.0, k * 8.51, zB(3) + .15], [3.012, k * 8.87, zB(3) + 1.95], {bevel: .004});
      // Outboard of the box a stout leg and a thin one, crossed rods between them, and a
      // stay from the thin leg out to the end of the wing: st0402, both ends.
      const far = WING.leg, near = WING.thin, x = WING.x, foot = zB(x); post(x, k * far, .065); post(x, k * near, .028);
      g.tube([[x, k * near, zz - .08], [x, k * far, foot + (zz - foot) * .45]], .014, 6); g.tube([[x, k * near, foot + (zz - foot) * .62], [x, k * far, zz - .08]], .014, 6);
      g.tube([[x, k * near, foot + (zz - foot) * .62], [x, k * (b.half - .12), zz - .08]], .018, 6);
    }
    g.box([2.42, -4.7, zB(2.5) - .02], [2.45, -3.2, zz], {});
    // Three rods, fore and aft, 1.13 high: st0402. The path keeps .05 within the edge.
    const at = p => p.map(([x, y]) => [x, y, D]), five = {h: 1.13, bars: [.41, .75, 1.13], every: 1.28, bare: true}, tip = b.half - .05, back = tip - .23;
    rail(g, at([[2.3, -4.96], [aft, -4.96], [aft, -back], [3.06, -tip], [3.06, -2.32], [4.46, -2.32], [4.46, 2.32], [3.06, 2.32], [3.06, tip], [aft, back], [aft, .3]]), five);
    rail(g, at([[aft, -.3], [aft, -3.92], [2.3, -3.92]]), five);
    for (const v of [.75, 1.09]) { g.mat('iron'); g.tube(range(-.3, .3, 6).map(y => [aft, y, D + v - .05 * (1 - (y / .3) ** 2)]), .006, 4); }
    // Dark notice board. Its words cannot be read. The one that can be is on the poop rail: flags.mjs.
    g.mat('store/teak-dark'); g.box([aft + .02, -3.70, D + .33], [aft + .045, -3.20, D + .68], {bevel: .004});
    for (const y of BUOYS) g.put('prop/lifebuoy', aft + .02, y, D + .53, 0, {stand: {kind: 'topside/lifebuoy', mount: 'wall', size: [.11, .76, .76]}});
  });
  s.part({id: 'upper/docking-gear', name: 'Instruments of the docking bridge', parent: 'upper/docking-bridge', material: 'brass', evidence: `${NARA} for the places of wheel, compass and telegraphs; st0402; British inquiry, questions 17603 to 17613, for the log to port`, status: 'inferred'}, g => {
    if (!NEW) { dockWheel(g, ...fit('wheel')[0], D); dockCompass(g, ...fit('compass')[0], D); for (const [x, y] of fit('telegraph')) dockTelegraph(g, x, y, D); }
    // Telephone in a square hood on a stout dark casing. The plan has it at the
    // after rail; st0402 shows casing, neck and head, 1.7 high in all, by the compass.
    if (!NEW) g.at(place(4.2, -.72, D, Math.PI), () => {
      g.mat(BRONZE); g.box([-.15, -.16, 0], [.15, .16, 1.0], {bevel: .012, skip: '-z'}); g.loft([[.15, .16, 1.0], [.13, .145, 1.05], [.07, .07, 1.10], [.05, .05, 1.2]].map(([a, c, v]) => [[-a, -c, v], [a, -c, v], [a, c, v], [-a, c, v]]), {closeU: true, both: true}); g.box([-.13, -.16, 1.2], [-.11, .16, 1.66], {}); for (const k of [-1, 1]) g.box([-.13, k * .16 - .008, 1.2], [.13, k * .16 + .008, 1.66], {}); g.box([-.14, -.175, 1.65], [.15, .175, 1.68], {bevel: .01}); g.box([-.13, -.16, 1.19], [.10, .16, 1.21], {});
      g.mat(DARK); g.box([-.11, -.09, 1.24], [-.03, .09, 1.56], {bevel: .01}); g.mat('brass'); g.tube([[-.03, 0, 1.48], [.03, 0, 1.47]], .035, 10, {caps: true}); for (const k of [-1, 1]) g.at(place(-.03, k * .045, 1.55), () => g.turn([[.03, 0], [.028, .02], [0, .032]], 8)); g.mat(IRON); g.tube([[0, .12, 1.32], [0, .12, 1.50]], .018, 8, {caps: true});
    });
    // Register of the patent log on the after rail to port.
    g.at(place(aft, 9.6, D + .13), () => { g.mat('brass'); g.box([-.03, -.05, .98], [.03, .05, 1.03], {bevel: .008}); g.tube([[-.10, 0, 1.12], [.05, 0, 1.12]], .085, 16, {caps: true}); g.tube([[-.10, 0, 1.12], [-.24, 0, 1.10]], .012, 6, {caps: true}); g.mat('china'); g.tube([[.05, 0, 1.12], [.053, 0, 1.12]], .072, 16, {caps: true}); g.mat('iron'); g.box([.054, -.004, 1.12], [.056, .004, 1.18], {}); });
  });
  s.part({id: 'upper/docking-stair', name: 'Ladders to the docking bridge', parent: 'upper/docking-bridge', material: DARK, evidence: `${NARA}, poop deck: the stair to starboard and the upright ladder on the middle line; rails and form inferred`, status: 'measured'}, g => {
    const x0 = b.start, y = (b.side + b.inner) / 2, w = Math.abs(b.inner - b.side) / 2 - .06, f = zB(x0), l = b.end - .2 - x0, H = D - f, n = 11, e = Math.atan2(H, l);
    g.at(place(x0, y, f), () => {
      g.mat(DARK); for (let i = 1; i < n; i++) g.box([l * (i - .5) / n, -w, H * i / n - .035], [l * (i + .75) / n, w, H * i / n], {bevel: .008});
      g.mat(WHITE); for (const v of [-w - .02, w + .02]) { for (const [q, flip] of [[v - .012, false], [v + .012, true]]) g.fill([[-.13 * Math.sin(e), 0], [.13, 0], [l + .06, H - .02], [l - .13 * Math.sin(e), H]], ([u, t]) => [u, q, t], {step: .6, flip}); g.tube([[0, v, .86], [l, v, H + .86], [l + .2, v, H + .96]], .019, 6); for (const u of [.04, .5, .96]) g.tube([[l * u, v, H * u], [l * u, v, H * u + .88]], .015, 5); }
    });
    upright(g, {id: 'docking-bridge-middle', x: 1.47, y: 0, foot: zB(1.47), head: D, out: -1, walk: true});
  });
}
// An upright iron ladder. `out` is the side of the climber, fore 1 or aft -1.
// `slim`: those on the ends of the houses, st0393: flat iron on edge, .018 thick to the
// eye, .29 over all, dark beside the white posts of the rail.
export function upright(g, {id, x, y, foot, head, out, walk = false, slim = false, half: w = slim ? .136 : .2}) {
  if (slim) {
    g.mat(IRON); const n = Math.round((head - foot) / .31);
    for (const k of [-1, 1]) { g.box([x - .025, y + k * w - .008, foot], [x + .025, y + k * w + .008, head], {}); for (const v of [foot + .35, head - .12]) g.box([Math.min(x, x - out * .115), y + k * w - .006, v - .02], [Math.max(x, x - out * .115), y + k * w + .006, v + .02], {}); }
    for (let i = 1; i <= n; i++) { const h = foot + (head - foot) * (i - .35) / n; g.tube([[x, y - w, h], [x, y + w, h]], .009, 6); }
    return;
  }
  g.mat(WHITE); for (const k of [-1, 1]) { g.box([x - .008, y + k * w - .03, foot], [x + .008, y + k * w + .03, head], {}); for (const v of [foot + .35, head - .25]) g.box([x, y + k * w - .02, v - .02], [x - out * .1, y + k * w + .02, v + .02], {}); }
  const n = Math.round((head - foot) / .3); for (let i = 1; i <= n; i++) g.tube([[x, y - w, foot + (head - foot) * (i - .35) / n], [x, y + w, foot + (head - foot) * (i - .35) / n]], .011, 5);
  if (walk) g.ladder({id, foot: [x + out * .05, y, foot], head: [x, y, head], wide: 2 * w, side: [out, 0]});
}
// Drawn on the plan of A and of the boat deck. Whether the rail above opened for
// them no source shows, so nobody is sent up them yet.
export function plainLadders(s) {
  s.part({id: 'upper/upright-ladders', name: 'Upright ladders at the after ends of A and the boat deck', parent: 'upper/ladders', material: WHITE, evidence: `${NARA}, A deck and boat deck, for place; form inferred`, status: 'measured'}, g => {
    for (const y of [-6.9, 6.9]) upright(g, {x: 43.30, y, foot: deckZ('B', 43.55), head: deckZ('A', 43.9) - .19, out: -1}); // before the wall, under the edge of A: at 43.55 they stood in the lavatory
    // The plan has it at 50.8, clear of the edge it hangs from and in the jib of
    // crane 4. It stands at the edge here.
    upright(g, {x: 51.35, y: 9, foot: deckZ('A', 50.8), head: deckZ('boat', 51.6) - .02, out: -1});
  });
}

// Saucer lamps under the deck. `at` gives [x, y, z of the ceiling, power].
export const ceilingLamps = (g, at) => { kinds(g); for (const [x, y, zc, power] of at) g.put('prop/deck-ceiling-lamp', x, y, zc, 0, {power, stand: {kind: 'topside/ceiling-lamp', mount: 'ceiling', size: [.34, .34, .135], lamp: {at: [0, 0, -.17], power: 1, radius: .08}}}); };
// The one row on each side of A, over the walk just outboard of the girder: y 12.0
// in st0399 (Titanic, one lamp), 11.8 to 12.2 in H1542 (Olympic, four). They hang
// against the plating midway between two beams (steel.mjs). In H1542 two on one line stand eight beams apart, with others between them
// that keep no even step; one pitch of eight throughout is inferred. The row is set so
// that one hangs between 1F and 2F: (130.30, 11.91) in st0399, camera st0399e. The
// second row, near the house, is in trades/deck-a.mjs.
export const A_ROW = {y: 12, beam: .914, every: 8, first: 62, last: 214};
// Whether the boat deck lies over the whole foot of a lamp there, and no opening in it.
export const decked = (x, y, r = .17) => { const cuts = plan.cuts.filter(c => c.deck === 'boat'); return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [.7 * r, .7 * r], [.7 * r, -.7 * r], [-.7 * r, .7 * r], [-.7 * r, -.7 * r]].every(([a, b]) => Math.abs(y + b) < edgeHalf(x + a) && !cuts.some(c => inside(c.outline, x + a, y + b))); };
export const aRow = (from, to) => range(A_ROW.first, A_ROW.last, (A_ROW.last - A_ROW.first) / A_ROW.every).map(k => middle(k * A_ROW.beam + .55)).filter(x => x >= from && x < to).flatMap(x => [-1, 1].map(k => [x, k * A_ROW.y, z(x) - .1, 1.65])).filter(([x, y]) => decked(x, y));
// The leads of those lamps in the ship's networks, crew/runs/decks-pipes.json.
export const rowNet = (from, to) => aRow(from, to).map(([x, y]) => `el/decks/${y > 0 ? 'p' : 's'}/lamps/lamp-${Math.round(x)}/lead`);
export function promenadeLamps(s) {
  s.part({id: 'upper/a-lamps', name: 'Lamps of the promenades', parent: 'deck/boat', material: WHITE, evidence: 'Shipbuilder 1911, Fig. 84, and H1580 for form; st0399 and H1542 for the line; spacing inferred from H1542', status: 'sister', ship: 'Olympic', region: 'out-lamps', net: rowNet(0, 169)}, g => ceilingLamps(g, aRow(0, 169)));
}

// A smooth line through the points given.
const bend = (P, n) => P.slice(1).flatMap((_, i) => { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; return range(0, 1, n).slice(i ? 1 : 0).map(t => b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3))); });

// ------------------------------------------- skylights of engines and lounge

// Low sides, two slopes and a narrow ridge. Four flaps to a side, each with four
// round lights, stood open in both photographs of April 1912. All of it is read
// from them, about .1 m sure: hinge 1.15 out and 1.28 over the roof, foot 2.4
// and .6, tip of the open flap 2.6 and 1.65.
export const ENGINE = {a: 96.0, b: 101.8, foot: [2.4, .6], hinge: [1.15, 1.28], tip: [2.6, 1.65], head: [.35, 1.7], ridge: 1.92, flaps: 4};
export function engineLight(s) {
  s.part({id: 'upper/skylights', name: 'Skylight over the reciprocating engines', parent: 'upper/roofs', material: WHITE, evidence: `st0393 and st0394 for form and height; ${NARA} for place; ${BOOK}, b139, for four flaps with four lights each`, status: 'photograph', note: 'crew/briefs/topside.md'}, g => twice(g, h => {
    const {a, b, foot, hinge, tip, head, ridge, flaps: n} = ENGINE, r = house.roofs.find(t => t.id === 'engine-top'), zz = z(r.x) + r.rise + .06, P = (x, [y, v]) => [x, -y, zz + v], line = (p, q) => [[a, b].map(x => P(x, p)), [a, b].map(x => P(x, q))];
    h.mat(WHITE); h.loft(line([foot[0], -.05], foot), {both: true}); h.loft(line(hinge, head), {both: true}); h.loft(line(head, [head[0], ridge]), {both: true}); h.loft(line([head[0], ridge], [0, ridge + .03]), {both: true});
    h.mould([[0, -.04], [.05, -.04], [.05, .03], [0, .03]], [P(a, foot), P(b, foot)]);
    const end = [[0, -.05], [foot[0], -.05], foot, hinge, head, [head[0], ridge], [0, ridge + .03]]; for (const x of [a, b]) for (const flip of [false, true]) h.fill(end, p => P(x, p), {step: 1, flip});
    // The outer bars stand .003 inside the end plates, not in one plane with them.
    for (let i = 0; i <= n; i++) { const x = mix(a + .053, b - .053, i / n); h.loft([[-.05, -.09], [-.05, 0], [.05, 0], [.05, -.09]].map(([u, k]) => [foot, hinge].map(p => P(x + u, [p[0], p[1] + k + .01]))), {both: true}); }
    // Iron bars across the openings that the flaps leave.
    h.mat(IRON); for (const t of [.15, .32, .49, .66, .83]) h.tube([a, b].map(x => P(x, [mix(foot[0], hinge[0], t), mix(foot[1], hinge[1], t) - .05])), .011, 5);
    const len = Math.hypot(tip[0] - hinge[0], tip[1] - hinge[1]), W = (b - a) / n - .1, up = [(tip[0] - hinge[0]) / len, (tip[1] - hinge[1]) / len], N = [-up[1], up[0]];
    for (let i = 0; i < n; i++) {
      const x0 = mix(a + .05, b - .05, i / n) + .05, at = (u, v, k = 0) => P(x0 + u, [hinge[0] + up[0] * v + N[0] * k, hinge[1] + up[1] * v + N[1] * k]), nrm = [0, -N[0], N[1]];
      const round = (c, d, rad, m = 12) => range(0, TAU, m).slice(0, -1).map(t => [c + rad * Math.cos(t), d + rad * Math.sin(t)]), holes = [.27, .73].flatMap(p => [.29, .74].map(q => [W * p, len * q])), R = .215, ring = [[0, 0], [W, 0], [W, len], [0, len]];
      h.mat(WHITE); for (const [k, sgn] of [[.035, 1], [0, -1]]) sheet(h, ring, {holes: holes.map(c => round(...c, R)), lift: ([u, v]) => at(u, v, k), normal: () => nrm.map(v => v * sgn), flip: sgn > 0, step: 1.6});
      h.loft([0, .035].map(k => [...ring, ring[0]].map(([u, v]) => at(u, v, k))), {both: true});
      for (const c of holes) { h.mat(WHITE); h.loft([[R + .03, .035], [R + .03, .055], [R - .01, .055], [R - .01, 0]].map(([q, k]) => round(...c, q).map(([u, v]) => at(u, v, k))), {closeU: true, both: true}); h.mat(GLASS); h.fill(round(...c, R), ([u, v]) => at(u, v, .02), {step: 1}); h.fill(round(...c, R), ([u, v]) => at(u, v, .018), {step: 1, flip: true}); }
      h.mat(IRON); for (const u of [.06, W - .06]) h.tube([at(u, len * .82), P(x0 + u, [foot[0] - .05, foot[1] + .03])], .012, 5);
    }
  }));
  // Boards on edge athwart the after end, .1 to .6 over the roof in both.
  s.part({id: 'upper/skylight-boards', name: 'Boards abaft the engine skylight', parent: 'upper/roofs', material: DARK, evidence: 'st0393 and st0394; what they were for is not known', status: 'photograph'}, g => {
    const zz = surface(94.5, 0); for (let k = 0; k < 3; k++) g.box([94.48, -2.8, zz + .1 + k * .17], [94.52, 2.5, zz + .26 + k * .17], {bevel: .006});
    for (const y of [-2.6, -.9, .8, 2.3]) g.box([94.52, y - .03, zz], [94.58, y + .03, zz + .62], {});
  });
}
// The book draws no glass over the lounge: a low flat top with rounded corners
// and fan 21 upon it. A photograph of Olympic (b133) agrees.
export function loungeTop(s) {
  s.part({id: 'upper/lounge-light', name: 'Flat top over the lounge dome', parent: 'upper/platforms', material: WHITE, evidence: `${BOOK}, b132, with fan 21 on it; photograph of the roof of Olympic, June 1911 (b133)`, status: 'sister', ship: 'Olympic', note: 'It was drawn as a glazed skylight before. No photograph of Titanic shows it.'}, g => {
    const c = house.platforms.find(p => p.id === 'lounge-crown'), ring = c.ring ?? house.dome.ring, top = ([x, y]) => [x, y, z(x) + c.rise + .004];
    sheet(g, ring, {lift: top, step: 1}); sheet(g, ring, {lift: ([x, y]) => [x, y, z(x) + c.rise - .06], normal: () => [0, 0, -1], flip: true, step: 1});
  });
}
