// What the two louvred doors have in common: hinges, a mortice lock with its
// latch and dead bolt, the small bolt above it, the keeps in the jamb, and how
// one hand works them all. The doors themselves are passage-door-louvred.mjs and
// door-corridor-louvred.mjs; what is known of them stands on their pages in
// crew/props.
//
// A leaf is drawn in a frame of its own, as one with its hinges on the left:
// [x, v, z], x out of its front face, v from the hinge edge toward the lock, z up
// from its foot. A door hung on the right is the same, mirrored.
//
// How it works. The hand turns the knob; its spindle draws the latch back by the
// arm of the follower, r sin a; the hand swings the leaf on its pins; the knob
// springs back once the latch is clear of the keep. The key throws the dead bolt,
// the small knob above the little bolt. Whoever opens turns both back first.
//
// A works has one set of pivots, but where the hinge is hangs on breadth and hand.
// So each of them has pivots of its own here, and only those of the door set down
// are drawn. Were `works` allowed to be a function of the options, one set would do.
import {place, add, sub, mul} from '../core.mjs';
import {works} from '../works.mjs';
import {mitred} from '../fittings.mjs';

export const PI = Math.PI, GAP = .004, PIN = .0058;         // play all round the leaf; from its face to the pin
export const OUT = .101;
const THROW = .011, ARM = .0140, KNOB = 50, OPEN = 88, TAKE = 12;
const VOID = 'store/void';

// --- shapes ----------------------------------------------------------------------
// Turned work on a face: Z of the profile stands out of it. `back`: the far face.
export const turned = (g, x, v, z, profile, n, {back = false, oval} = {}) => {
  const m = place(x, v, z, back ? PI : 0, {tilt: PI / 2});
  g.at(oval ? {...m, X: mul(m.X, oval[1]), Y: mul(m.Y, oval[0])} : m, () => g.turn(profile, n));
};
// A flat piece of any outline [[v, z], ...], counter-clockwise from the front, from
// x0 out to x1. `back` turns it to the far side.
export function flat(g, pts, x0, x1, {back = false} = {}) {
  g.fill(pts, ([v, z]) => [x1, v, z], {step: 9, flip: back});
  const ring = x => pts.map(([v, z]) => [x, v, z]), sharp = pts.map((p, i) => { const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], t = Math.atan2(p[1] - a[1], p[0] - a[0]), u = Math.atan2(b[1] - p[1], b[0] - p[0]); return Math.abs(Math.atan2(Math.sin(u - t), Math.cos(u - t))) > .7 ? i : -1; }).filter(i => i >= 0);
  g.loft([ring(x0), ring(x1)], {closeU: true, flip: back, creaseCol: sharp.includes(0) ? [...sharp, pts.length] : sharp});
}
// Rectangle [v0, z0, v1, z1] as a path for `mould`: up the right side first, so
// that `out` is outward. `r` rounds its corners.
export function round(v0, z0, v1, z1, r = 0, n = 3) {
  if (!r) return [[v1, z0], [v1, z1], [v0, z1], [v0, z0]];
  return [[v1 - r, z0 + r, -90], [v1 - r, z1 - r, 0], [v0 + r, z1 - r, 90], [v0 + r, z0 + r, 180]].flatMap(([a, b, q]) => Array.from({length: n + 1}, (_, i) => { const t = (q + 90 * i / n) * PI / 180; return [a + r * Math.cos(t), b + r * Math.sin(t)]; }));
}
export const ledge = (g, line, pts, x, {back = false, step = .7} = {}) => back
  ? g.mould(line, [...pts].reverse().map(([v, z]) => [x, v, z]), {closed: true, up: [-1, 0, 0], step})
  : g.mould(line, pts.map(([v, z]) => [x, v, z]), {closed: true, up: [1, 0, 0], step});
// The four sides of a hole through the leaf, seen from inside it.
export function reveal(g, [v0, z0, v1, z1], x0, x1) {
  const d = [x1 - x0, 0, 0];
  g.quad([x0, v0, z0], [0, 0, z1 - z0], d, {step: .5}); g.quad([x0, v1, z0], d, [0, 0, z1 - z0], {step: .5});
  g.quad([x0, v0, z0], d, [0, v1 - v0, 0], {step: .5}); g.quad([x0, v0, z1], [0, v1 - v0, 0], d, {step: .5});
}
// A plate with mouths on the lock edge (s 1) or on the jamb facing it (s -1), at v.
function mouthed(g, v, [x0, z0, x1, z1], mouths, s) {
  const t = .0012 * s, holes = mouths.map(([z, h, w, x]) => [x - w / 2, z - h / 2, x + w / 2, z + h / 2]);
  g.fill([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ([x, z]) => [x, v + t, z], {holes, step: 1, flip: s > 0});
  g.quad([x0, v, z0], [0, t, 0], [0, 0, z1 - z0], {step: 1, back: s > 0}); g.quad([x1, v, z0], [0, t, 0], [0, 0, z1 - z0], {step: 1, back: s < 0});
  return holes;
}

// --- the machine --------------------------------------------------------------------
// `D`: breadths of the opening it may have; T thickness; F where its front face lies,
// from the face of the wall; `into` 'back' or 'front': the side it opens to; head and
// foot; and of the lock, in the leaf's own frame, from the lock edge and from the foot.
export const nameOf = (w, hand) => `${Math.round(w * 1000)}${hand > 0 ? 'L' : 'R'}`;
export function gear(D) {
  const back = D.into === 'back', parts = {}, links = [], set = {key: 0, bolt: 0}, touch = [];
  parts.door = {turn: [0, 0, 1], at: [0, 0, 0], hidden: true}; parts.key = {turn: [1, 0, 0], at: [0, 0, 0], hidden: true}; parts.bolt = {turn: [1, 0, 0], at: [0, 0, 0], hidden: true};
  const draw = Array.from({length: 6}, (_, i) => [KNOB * i / 5, +(ARM * Math.sin(KNOB * i / 5 * PI / 180)).toFixed(6)]), swing = Array.from({length: 7}, (_, i) => [90 * i / 6, +(THROW * Math.sin(90 * i / 6 * PI / 180)).toFixed(6)]);
  for (const w of D.breadths) for (const hand of [1, -1]) {
    const k = nameOf(w, hand), B = w - 2 * GAP, h = D.height(w), at = (x, v, z) => [D.F + x, hand * (v - w / 2 + GAP), z - h / 2 + D.foot].map(q => +q.toFixed(5)), L = D.lock, on = 'leaf' + k;
    parts[on] = {turn: [0, 0, hand * (back ? 1 : -1)], at: at(back ? -D.T - PIN : PIN, .002, 0)};
    parts['knob' + k] = {turn: [-hand, 0, 0], at: at(0, B - L.knob[0], L.knob[1]), on};
    parts['latch' + k] = {slide: [0, -hand, 0], on}; parts['dead' + k] = {slide: [0, hand, 0], on}; parts['snib' + k] = {slide: [0, hand, 0], on};
    parts['button' + k] = {turn: [-hand, 0, 0], at: at(0, B - L.snib[0], L.snib[1]), on};
    links.push({cam: ['door', on], law: [[0, 0], [TAKE, 0], [TAKE + OPEN, OPEN]]}, {cam: ['door', 'knob' + k], law: [[0, 0], [TAKE, KNOB], [TAKE + 12, KNOB], [TAKE + 20, 0], [TAKE + OPEN, 0]]},
      {cam: ['knob' + k, 'latch' + k], law: draw}, {cam: ['key', 'dead' + k], law: [[0, 0], [120, 0], [240, THROW], [360, THROW]]}, {cam: ['bolt', 'button' + k], law: [[0, 0], [90, 90]]}, {cam: ['button' + k, 'snib' + k], law: swing});
    // Not knob and latch: what is set first is held to be known, and would stand still.
    for (const n of ['dead', 'snib', 'button']) set[n + k] = 0;
    if (L.key) {
      parts['key' + k] = {turn: [-hand, 0, 0], at: at(0, B - L.key[0], L.key[1]), on}; parts['tag' + k] = {turn: [hand, 0, 0], at: at(.020, B - L.key[0], L.key[1] - .012), on: 'key' + k};
      links.push({cam: ['key', 'key' + k], law: [[0, 0], [360, 360]]}, {cam: ['key', 'tag' + k], law: [[0, 0], [360, 360]]}); set['key' + k] = 0; set['tag' + k] = 0;
    }
    if (L.key) { const p = at(0, B - L.key[0], L.key[1]); touch.push(['key' + k, on, 'the key stands in its hole', {at: p, r: .016, on}], ['key' + k, 'tag' + k, 'the cord runs through the bow', {at: at(.040, B - L.key[0], L.key[1] - .006), r: .024, on: 'key' + k}]); }
    if (L.onMould) for (const x of [0, -D.T]) touch.push(['button' + k, on, 'the rose is let into the edge of the moulding', {at: at(x, B - L.snib[0], L.snib[1]), r: .020, on}]);
    for (const [n, z] of [['latch', L.latch], ['dead', L.dead], ['snib', L.snib[1]]]) touch.push([n + k, 'frame', 'the bolt stands in the mouth of its keep', {at: at(-D.T / 2, B + GAP, z), r: .022}]);
  }
  return works({
    parts, links, touch,
    driver: {part: 'door', unit: 'degrees', from: 0, to: TAKE + OPEN, rest: 0, secs: 2.4, by: 'by hand: first the knob, then the leaf', set},
    drives: {key: {part: 'key', unit: 'degrees', from: 0, to: 360, rest: 0, secs: 1.6, by: 'the key: dead bolt'}, bolt: {part: 'bolt', unit: 'degrees', from: 0, to: 90, rest: 0, secs: .8, by: 'the small bolt above'}},
    ends: {},
  });
}

// --- setting it together ----------------------------------------------------------------
// `d` draws what is not alike: leaf(g, o), knob(g, o), button(g, o), key(g, o), tag(g, o).
export function hang(g, p, D, d) {
  const {breadth: w, hand, form, frame} = p.with, near = form === 'near', far = form === 'far', W = p.works;
  if (!D.breadths.includes(w)) throw Error(`breadth ${w}: this door has pivots for ${D.breadths.join(', ')}. Ask its maker for more`);
  const B = w - 2 * GAP, h = p.with.height || D.height(w), H = h - D.foot - GAP, T = D.T, L = D.lock, k = nameOf(w, hand);
  if (Math.abs(h - D.height(w)) > 1e-6) throw Error(`height ${h}: with a breadth of ${w} it is ${D.height(w)}`);
  // The bench has a wall and no opening in it. With `frame` the door stands forward
  // of that wall in a piece of jamb; for pictures only, its pins do not come along.
  const own = draw => g.at(place(frame ? OUT - D.F : 0, 0, 0, 0, {mirror: hand < 0}), () => g.at(place(D.F, GAP - w / 2, D.foot - h / 2), draw)), o = {B, H, T, w, h, near, far, L, metal: D.metal}, n = near ? 32 : far ? 8 : 14;
  // Left to the walker, the page works the door for whoever comes: knob, latch and leaf.
  const edge = v => [D.F - T / 2, hand * (v - w / 2 + GAP), -h / 2];
  if (p.with.walk) p.opens(edge(0), edge(B));
  const move = (name, draw) => p.move(name + k, () => own(draw));
  const all = () => {
    move('leaf', () => { d.leaf(g, o); if (!far) { lockEdge(g, o, D); hinges(g, o, D, 'leaf'); } });
    move('knob', () => d.knob(g, o, n)); move('button', () => d.button(g, o, n));
    move('latch', () => { if (!far) tongue(g, o, L.latch, .015, THROW, D.into); }); move('dead', () => { if (!far) tongue(g, o, L.dead, .026, 0); }); move('snib', () => { if (!far) tongue(g, o, L.snib[1], .012, 0); });
    if (L.key) { move('key', () => d.key(g, o)); move('tag', () => { if (!far) d.tag(g, o); }); }
  };
  all(); for (const q of W.names) if (!W.parts[q].hidden && !q.endsWith(k)) p.move(q, () => {});
  own(() => still(g, o, D, frame));
}
const mouths = (L, T) => [[L.latch, .018, .0145, -T / 2], [L.dead, .029, .0115, -T / 2]];
const small = (L, T) => [[L.snib[1], .015, .0115, -T / 2]];

// The lock edge: plates let in, with a pocket behind each mouth in which the bolt runs.
function lockEdge(g, {B, H, T, L}, D) {
  g.mat(D.metal);
  for (const [z0, z1, m] of [[L.dead - .032, L.latch + .030, mouths(L, T)], [L.snib[1] - .022, L.snib[1] + .022, small(L, T)]]) {
    const holes = mouthed(g, B - .0010, [-T / 2 - .0105, z0, -T / 2 + .0105, z1], m, 1);
    for (const [a, b, c, e] of holes) { const v = B + .0002, q = -.040; g.mat(VOID); g.quad([a, v + q, b], [0, -q, 0], [0, 0, e - b], {step: 1, back: true}); g.quad([c, v + q, b], [0, -q, 0], [0, 0, e - b], {step: 1}); g.quad([a, v + q, b], [c - a, 0, 0], [0, -q, 0], {step: 1}); g.quad([a, v + q, e], [c - a, 0, 0], [0, -q, 0], {step: 1, back: true}); g.quad([a, v + q, b], [c - a, 0, 0], [0, 0, e - b], {step: 1, back: true}); g.mat(D.metal); }
  }
}
// Holes to leave in the edge of the leaf for those mouths: [x0, z0, x1, z1].
export const edgeHoles = ({T, L}) => [...mouths(L, T), ...small(L, T)].map(([z, h, w, x]) => [x - w / 2, z - h / 2, x + w / 2, z + h / 2]);
// A bolt as it stands at rest, `out` of the edge. The latch is bevelled on the side
// that meets the keep when the door falls to.
function tongue(g, {B, T, L}, z, tall, out, into) {
  const t = into ? .0125 : .0095, x0 = -T / 2 - t / 2, x1 = x0 + t, a = B - .026, b = B + out, z0 = z - tall / 2, z1 = z + tall / 2; g.mat('store/brass-satin');
  if (!into) { g.box([x0, a, z0], [x1, b - .0002, z1], {bevel: .0008, skip: '-y', step: 1}); return; }
  const s = into === 'back' ? 1 : 0, cut = b - .0085, q = s ? [[x0, a], [x1, a], [x1, b], [x1 - .002, b], [x0, cut]] : [[x0, a], [x1, a], [x1, cut], [x0 + .002, b], [x0, b]];
  // Going back it opens to -x, so it meets the keep again with its -x side: that is the slope.
  const ring = z => q.map(([x, v]) => [x, v, z]); g.loft([ring(z0), ring(z1)], {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5]});
  g.fill(q, ([x, v]) => [x, v, z1], {step: 1}); g.fill(q, ([x, v]) => [x, v, z0], {step: 1, flip: true});
}
// Butt hinges: three knuckles of five on the jamb, two on the leaf, on one pin.
function hinges(g, {H, T, near}, D, side) {
  const x = D.into === 'back' ? -T - PIN : PIN, s = D.into === 'back' ? 1 : -1, long = .102, r = .0052, n = near ? 14 : 7; g.mat(D.hinge ?? D.metal);
  for (const z of D.hinges.map(q => q < 0 ? H + q : q)) {
    for (let i = 0; i < 5; i++) if ((i % 2 === 0) === (side === 'frame')) { const a = z - long / 2 + i * long / 5; g.tube([[x, .002, a + .0003], [x, .002, a + long / 5 - .0003]], r, n, {caps: true}); }
    const v = side === 'frame' ? [-GAP + .0002, -GAP + .0014] : [-.0014, -.0002], e = x + s * (PIN + .001), f = x + s * (PIN + .027); g.box([Math.min(e, f), v[0], z - long / 2], [Math.max(e, f), v[1], z + long / 2], {step: 1, skip: side === 'frame' ? '-y' : '+y'});
    if (side === 'frame') for (const q of [-1, 1]) turned(g, x, .002, z + q * long / 2, [[.0034, 0]], 3), g.tube([[x, .002, z + q * (long / 2 + .0003)], [x, .002, z + q * (long / 2 + .004)]], t => (q > 0 ? 1 - t * .6 : 1 - t * .6) * .0044, n, {caps: true});
  }
}
// What stands still: hinges, keeps, the stop the leaf falls against, and on the
// bench a piece of the jamb, which in the ship belongs to the room.
function still(g, o, D, frame) {
  const {B, H, T, L, w, h, far} = o, a = -GAP, b = B + GAP, top = H + GAP, low = -D.foot, s = D.stop, back = D.into === 'back', x0 = back ? .0024 : -T - .0024 - s.deep, x1 = x0 + s.deep;
  g.mat(D.paint);
  for (const [p, q] of [[[x0, a, low], [x1, a + s.over + GAP, top]], [[x0, b - s.over - GAP, low], [x1, b, top]], [[x0, a + s.over + GAP, top - s.over - GAP], [x1, b - s.over - GAP, top]]]) g.box(p, q, {bevel: far ? 0 : .001, step: .5});
  if (frame) { const e = .045, q = [back ? -.10 : -.066, back ? .004 : .034]; g.at(place(0, 0, 0, PI / 2), () => mitred(g, a, low, b, top, e, -q[1], -q[0], {b: .003, foot: true})); }
  if (far) return;
  hinges(g, o, D, 'frame'); g.mat(D.metal);
  for (const [z0, z1, m] of [[L.dead - .032, L.latch + .030, mouths(L, T)], [L.snib[1] - .022, L.snib[1] + .022, small(L, T)]]) {
    const holes = mouthed(g, b, [-T / 2 - .012, z0, -T / 2 + .012, z1], m, -1); g.mat(VOID); for (const [p, q, r, t] of holes) g.quad([p, b - .0003, q], [r - p, 0, 0], [0, 0, t - q], {step: 1}); g.mat(D.metal);
  }
}
void add; void sub;
