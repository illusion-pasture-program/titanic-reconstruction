// Working gear of the open decks: the eight electric cranes, the anchors with
// their cables down to the locker, the crane of the centre anchor. Sizes and
// sources: crew/briefs/cargo.md. The objects themselves are in props/.
import {place, mix, unit, add, sub, mul, dot, cross} from './core.mjs';
import {plan, deckZ, CHAIN, chainAxis, chainRing} from './plan.mjs';
import './photo-places.mjs'; // drums of the cranes on the poop
import {foreTop} from './front.mjs';
import {half, outward, foreEnd, sheet} from './sheets.mjs';
import {faceAt} from './structure/plates.mjs';
import {MOORING, BORE} from './structure/sizes.mjs';
import {pedestal, ride, SIZES} from './props/_deck-crane.mjs';
import {D, PITCH, LINK, link} from './props/_anchor-hall.mjs';
import {LIE, PIPE_AT, cableEnd} from './props/_bower.mjs';
import {LEAN, tip} from './props/crane-anchor.mjs';
import {LEAN as CENTRE_LEAN} from './props/anchor-centre.mjs';

const NARA = 'NARA 5722336', RAD = Math.PI / 180, TAU = 2 * Math.PI, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// The laid forecastle follows the photograph, a little above the plan.
export const floorAt = (d, x) => d === 'B' && x > 220.8 ? foreTop(x) - .12 : deckZ(d, x);
const WHITE = 'store/gloss-white', IRON = 'store/black-paint', BARE = 'store/iron-cast', VOID = 'store/void';

// --- cranes ---------------------------------------------------------------------------
// Which object, how it is turned, and the drum it stands on. Angles of ladder,
// door and port are from the jib on the poop (st0402) and from ahead elsewhere.
const CRANES = {
  6: s => s < 0 ? {prop: 'crane-poop-starboard', size: SIZES.poopStarboard, turn: 1.70, along: true, drum: {ladder: -40, door: 95, port: -99, laps: -118}} : {prop: 'crane-poop-port', size: SIZES.poopPort, turn: -1.44, along: true, drum: {ladder: 16, door: -95, port: 72, small: -14, laps: 51}},
  // Its trestle stands under the head of the jib, not on the two marks of the plan 4.6 from
  // the axis: st0402 to starboard, st0257 to port with the jib up. `stand`: feet along and
  // across the jib from the saddle, from the sight lines of the three legs in st0402, which
  // are met within 2 dots. The legs are dark up to `dark`.
  5: s => ({prop: 'crane-well', size: SIZES.well, support: 8.80, stand: [[-.28, -1.01], [-.28, 1.01], [-.85, 0]], seat: .34, dark: 1.24, drum: {door: s * 165, port: s * 100, laps: s > 0 ? 10 : 145, dado: .98, tear: s > 0 ? {from: [219, 355], to: [[-.47, -2.0], [1.57, -.80]]} : {from: [5, 141], to: [[1.57, .80], [-.47, 2.0]]}}}),
  // To starboard two degrees farther aft than the plan's 136.4: in st0402 the sheave at its
  // head lies 110 dots to the left of there, .2 m, of which the camera may owe half. The
  // trestle goes with it. Port as in the plan: in st0257 that jib hangs up.
  // The head of its trestle in st0395, to port: 5.88 from the crane, not plumb over the plan's two marks at 6.82.
  // The legs from those marks lean to it (hers end at u 1005 and 1031, the marks lie at 1015 and 1034), and a
  // third, dead under the jib, runs back to a foot 1.43 nearer the crane (u 941). It meets the jib .69 before
  // the other two, on a bar along it (u 971 against 988 and 1003). To starboard the same, not seen.
  4: s => ({prop: 'crane-promenade', size: SIZES.promenade, head: 5.88, strut: -1.43, meets: -.69, ...(s < 0 && {turn: 138.4 * RAD, swung: true}), drum: {ladder: s * 90, door: s * 25, laps: 10}}),
  // The plan lays the two jibs .73 apart; with their head pins they need a hand's
  // breadth more, so each is turned .7 of a degree away from the other.
  3: s => ({prop: 'crane-fore', size: SIZES.fore, aside: .7 * RAD, drum: {ladder: s * 140, door: s * -150, port: s * 60, laps: 20, dado: .98}}),
};
export const cranes = plan.cargo.gear.filter(t => t.kind === 'crane').map(c => { const it = CRANES[c.n](c.s), z = floorAt(c.d, c.x); const turn = it.turn ?? Math.atan2(c.tip[1] - c.y, c.tip[0] - c.x) + (it.aside ?? 0), u = [Math.cos(turn), Math.sin(turn)];
  const by = it.swung ? turn - Math.atan2(c.tip[1] - c.y, c.tip[0] - c.x) : 0, swing = ([x, y]) => [c.x + (x - c.x) * Math.cos(by) - (y - c.y) * Math.sin(by), c.y + (x - c.x) * Math.sin(by) + (y - c.y) * Math.cos(by)];
  return {...c, ...it, z, top: z + c.base, turn, ...(it.swung && {feet: c.feet.map(swing)}), ...(it.head && {support: it.head, feet: [...(it.swung ? c.feet.map(swing) : c.feet), [c.x + u[0] * (it.head + it.strut), c.y + u[1] * (it.head + it.strut)]]}),...(it.stand && {feet: it.stand.map(([a, b]) => [c.x + u[0] * (it.support + a) - u[1] * b, c.y + u[1] * (it.support + a) + u[0] * b])})}; });

// The ship herself is built as at sea. FRESH_CRANES=stuart, for drafts and pictures:
// 10 April, the two jibs of the fore well topped, their suspension ropes pinned, and
// crossing over the hatch (st0343). Where each is turned to, in degrees; the
// trestles stay where they are.
// The crane of the centre anchor has one pose in port and at sea: centre().
export const STUART = {[-1]: 71, 1: -88}, topped = (c, asked = process.env.FRESH_CRANES) => asked === 'stuart' && c.n === 3 ? {turn: STUART[c.s] * RAD, pose: {main: 1}} : null;

// Trestle under a lowered jib: two legs from the marks on the deck to a saddle
// (st0402, white, on block feet).
function crutch(g, c) {
  const u = [Math.cos(c.turn), Math.sin(c.turn)], v = [-u[1], u[0]], q = c.size, d = c.support, high = c.top + .35 + (d - .53) * Math.sin(q.lies * RAD) + ride((d - .53) / q.jib) - .125 * q.k, m = [c.x + u[0] * d, c.y + u[1] * d];
  const wide = c.seat ?? .40, seat = k => [m[0] + v[0] * k, m[1] + v[1] * k, high - .05], feet = c.feet.map(([x, y]) => [x, y, floorAt(c.d, x)]), side = p => { const b = (p[0] - m[0]) * v[0] + (p[1] - m[1]) * v[1]; return Math.abs(b) < .02 ? 0 : Math.sign(b); };
  for (const f of feet) { const k = side(f), a = [f[0], f[1], f[2] + .10], b = c.meets && !k ? [m[0] + u[0] * c.meets, m[1] + u[1] * c.meets, high - .05] : seat(k * wide * .8), t = c.dark ? (f[2] + c.dark - a[2]) / (b[2] - a[2]) : 0, q = a.map((w, i) => mix(w, b[i], t)); if (t) { g.mat('store/dull-red-paint'); g.tube([a, q], .045, 10); } g.mat(WHITE); g.tube([q, b], .045, 10); if (t) g.mat('store/dull-red-paint'); g.at(place(f[0], f[1], f[2] - .01, c.turn), () => g.box([-.10, -.10, 0], [.10, .10, .13], {bevel: .015})); }
  g.mat(WHITE); g.at(place(m[0], m[1], high, c.turn), () => { if (c.meets) g.box([c.meets - .06, -.045, -.094], [-.05, .045, -.012], {bevel: .01}); g.box([-.055, -wide - .06, -.09], [.055, wide + .06, -.004], {bevel: .01}); for (const s of [-1, 1]) g.box([-.055, s * (wide + .035) - .025, -.09], [.055, s * (wide + .035) + .025, .16], {bevel: .01}); });
  if (c.stand) return; // no brace shows between the legs in st0402
  const mid = feet.map(f => mix(f[2] + .1, high, .45)), at = (f, z) => { const s = seat(side(f) * wide * .8), t = (z - f[2] - .1) / (s[2] - f[2] - .1); return [mix(f[0], s[0], t), mix(f[1], s[1], t), z]; };
  g.tube([at(feet[0], mid[0]), at(feet[1], mid[0])], .022, 8);
}
export function deckCranes(s) {
  for (const c of cranes) s.part({id: `upper/crane-${c.n}-${c.s < 0 ? 'starboard' : 'port'}`, name: c.path.slice(2), parent: 'upper/cargo', material: WHITE, evidence: c.n === 6 ? 'st0402 (Titanic, 11 April 1912); ' + NARA + ' for place; Shipbuilder 1911, p0306' : NARA + ' for place and drum; Shipbuilder 1911, p0306 for size; form from the poop cranes (st0402, Fig. 129)', ...(c.n === 6 ? {status: 'photograph'} : {status: 'sister', ship: 'Olympic'}), note: c.n === 6 ? 'As at sea, jib in its crutch.' : 'As at sea. Ladder, door and light of the drum inferred.'}, g => {
    g.at(place(c.x, c.y, c.z, c.along ? c.turn : 0), () => pedestal(g, {r: c.r, high: c.base, step: 40, ...c.drum}));
    const up = topped(c); g.put('prop/' + c.prop, c.x, c.y, c.top, up?.turn ?? c.turn, up ? {pose: up.pose} : {});
    if (c.feet) crutch(g, c);
  });
}

// --- bower anchors, hawse pipes, cables --------------------------------------------------
// The mouth in the side is longer than the plan has it: a pipe that comes out nearly along the
// plating cuts a long oval. Its two outlines were traced where no anchor hides it, in st0061 and
// H1712 (Titanic) and st0043 (Olympic), and laid on the side through the three cameras: they
// give the middle of the rim at x 254.21 to .22, z 20.80 to 20.90, half breadth .58 to .66, half
// height 1.22 to 1.32, its head .60 to .76 abaft its foot. The bore lies .12 higher in it, for the
// lip is broadest at the foot. st0139 has the head of the rim there too, within 2 dots.
// It was 3.4 m tall, upright, and had a flange with bolts, which no picture shows.
// Each pair: at the bore, at the outer edge of the rim. `lean`: head abaft, foot ahead of the middle.
export const HAWSE = {x: 254.255, z: [21.005, 20.875], rx: [.42, .63], rz: [.895, 1.235], lean: [.25, .30], proud: .24}, DECK = {x: 253.552, y: 1.734, r: .43};
export const bowerAt = side => ({at: [LIE.pin[0], side * LIE.pin[1], LIE.pin[2]], turn: side * Math.atan2(LIE.out[1], LIE.out[0]), prop: side > 0 ? 'anchor-bower-port' : 'anchor-bower-starboard'});
export const deckHawse = side => [DECK.x, side * DECK.y, floorAt('B', DECK.x)];
export const pinToDeck = side => unit([LIE.shank[0], side * LIE.shank[1], LIE.shank[2]]); // the way of the shank

const ROUND = range(0, TAU, 40).slice(0, -1);
export const hawseOval = q => t => { const on = p => mix(...p, q); return [HAWSE.x + on(HAWSE.rx) * Math.cos(t) - on(HAWSE.lean) * Math.sin(t), on(HAWSE.z) + on(HAWSE.rz) * Math.sin(t)]; };
const onShell = (side, q, w) => t => { const [x, z] = hawseOval(q)(t), n = outward(x, z); return [x + n[0] * w, side * (half(x, z) - n[1] * w), z + n[2] * w]; };
const lipRise = q => .02 + (HAWSE.proud - .02) * 2 * Math.sqrt(Math.max(0, q * (1 - q)));
function mouth(g, side) {
  // Lip: a fat half-round ring that stands straight up from the plate, in the hull's paint. st0043,
  // st0061 and st0074, in the sun, show no flange and no bolts, and a shadow under its after edge.
  const d = HAWSE.proud, ring = (q, w) => ROUND.map(onShell(side, q, w));
  g.mat('store/black-paint-cast'); g.loft([ring(1, -.03), ...range(0, Math.PI, 14).map(a => ring(mix(1, 0, (1 - Math.cos(a)) / 2), .02 + (d - .02) * Math.sin(a))), ring(0, -.05)], {closeU: true, flip: side > 0});
}
const onto = (g, p, z, draw) => { const Z = unit(z), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, draw); };
// How far a place is from the lip and from the plating, square off the side: minus is inside the iron.
// `inside`: before the open bore, where there is neither.
const wide = ([x, , z], q) => { const on = p => mix(...p, q), s = (z - on(HAWSE.z)) / on(HAWSE.rz); return Math.hypot(s, (x - HAWSE.x + on(HAWSE.lean) * s) / on(HAWSE.rx)); };
export function lipGap(p) {
  const n = outward(p[0], p[2]), off = (Math.abs(p[1]) - half(p[0], p[2])) * Math.abs(n[1]); if (wide(p, 0) < 1) return {lip: 9, plate: 9, inside: true}; if (wide(p, 1) > 1) return {lip: 9, plate: off, inside: false};
  let a = 0, b = 1; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (wide(p, m) > 1) a = m; else b = m; }
  return {lip: off - lipRise(a), plate: 9, inside: false};
}
// From a place in the pipe to its wall.
export function hawseGap(side, p) {
  const R = hawseRows(side); let k = 1; while (k < R.length - 1 && Math.min(...R[k].map(q => q[2])) < p[2]) k++;
  let least = 9; for (const r of [R[k - 1], R[k]]) { const m = r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0]); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e) || 1, in_ = q => ((q[0] - a[0]) * e[1] - (q[1] - a[1]) * e[0]) / l; least = Math.min(least, in_(p) * Math.sign(in_(m) || 1)); } }
  return least;
}

// The pipe inside the ship, one closed skin from the lip on the plating up to
// the deck. The outboard side of the pipe meets the head of the oval, the
// inboard side its foot; above the oval the pipe is round, and narrows on its way
// up, since at the deck it has to pass between the plating and the palm of the
// centre anchor. A link is .31 broad.
// It has its narrow width from .06 over the foot of the well on: there it goes by the corner
// of the well. That height hangs from the forecastle, which topside-2 lowered by .15 here
// (h1712#9); as a bare number it let the well down into the wide part of the pipe.
export const PIPE = 22.75, NARROW = floorAt('B', DECK.x) - .93;
// It follows the shank in, which lies aft by 17 degrees in st0074 and so points at the hole the plan has in
// C deck (253.63, 1.78), and stands nearly upright from the shackle to the deck.
export const hawseAxis = (side, z) => { const top = deckHawse(side), {at} = bowerAt(side), S = pinToDeck(side), k = 23.42, knee = add(at, mul(S, (k - at[2]) / S[2])), P = [at, knee, [PIPE_AT[0], side * PIPE_AT[1], PIPE_AT[2]], top], i = z < k ? 1 : z < PIPE_AT[2] ? 2 : 3, [a, b] = [P[i - 1], P[i]]; return add(a, mul(sub(b, a), (z - a[2]) / (b[2] - a[2]))); };
export const hawseBore = z => { const t = Math.max(0, Math.min(1, (z - PIPE - .6) / (NARROW - PIPE - .6))); return mix(DECK.r + .035, .25, t * t * (3 - 2 * t)); };
// Above the oval it stays within the inner face of the shell, which lies .12 in.
export const hawseSide = (x, z) => half(x, z) - mix(.04, .155, Math.max(0, Math.min(1, (z - 21.95) / .25)));
export function hawseRows(side) {
  const top = deckHawse(side);
  const round = z => ROUND.map(t => { const c = hawseAxis(side, z), r = hawseBore(z), x = c[0] + r * Math.cos(t), y = Math.abs(c[1] + side * r * Math.sin(t)); return [x, side * Math.min(y, hawseSide(x, z)), z]; });
  // Short rows in the mouth: the page asks at one corner of each triangle whether it lies out of doors, and long ones drew a comb there.
  const lip = ROUND.map(onShell(side, 0, -.05)), neck = round(PIPE), rows = range(0, 1, 15).map(v => lip.map((p, j) => { const q = add(p, mul(sub(neck[j], p), v)); return [q[0], side * Math.min(Math.abs(q[1]), hawseSide(q[0], q[2])), q[2]]; }));
  return [...rows, ...range(PIPE, top[2] - .03, 7).slice(1).map(round)];
}
// Margin plank ahead of and inboard of the casting. The planking is cut by the well as
// the plan has it and by a wider hole for the pipe; the well and the casting as built
// are both smaller there, which left a slit. It goes from under the flange to the edge
// of the well, elsewhere .16 past the hole, and lies 6 mm proud over the joints.
function margin(g, side) {
  const [X, Y] = [DECK.x, DECK.y], edge = plan.bow.well.filter(p => p[1] > 0), flange = [.31, .81, .31, .48];
  const reach = (dx, dy) => { const u = dx / .42, v = dy / .33; let r = 1 / Math.hypot(u, v) + .16; for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]], ex = b[0] - a[0], ey = b[1] - a[1], k = dx * ey - dy * ex; if (Math.abs(k) < 1e-9) continue; const s = ((a[0] - X) * ey - (a[1] - Y) * ex) / k, w = ((a[0] - X) * dy - (a[1] - Y) * dx) / k; if (s > 0 && w >= 0 && w <= 1) r = Math.min(r, s); } return r; };
  // Where the edge of the well turns, a ray goes to the very corner.
  const turns = edge.map(([x, y]) => Math.atan2(y - Y, x - X)), T = [...range(-130 * RAD, 75 * RAD, 40), ...turns.flatMap(t => [t - 1e-4, t + 1e-4])].filter(t => t >= -130 * RAD && t <= 75 * RAD).sort((a, b) => a - b);
  const row = (f, lift) => T.map(t => { const [x, y] = f(t); return [x, side * y, floorAt('B', x) + lift]; }), inner = t => { const c = Math.cos(t), s = Math.sin(t), r = .93 / Math.hypot(c / (c < 0 ? flange[1] : flange[0]), s / (s < 0 ? flange[2] : flange[3])); return [X + r * c, Y + r * s]; }, outer = t => { const c = Math.cos(t), s = Math.sin(t), r = Math.max(reach(c, s), .93 * .31); return [X + r * c, Y + r * s]; };
  const rows = [row(inner, .006), row(outer, .006), row(outer, -.06)]; g.mat('teakDeck'); g.loft(rows, {both: true, flip: side > 0 /* the first sheet looks out on either side: the second lies 2 mm behind it, and to port that was 2 mm into the palm of the anchor */, crease: 20, uv: (i, j) => [rows[i][j][1], rows[i][j][0]]});
}
function hawsePipe(g, side) {
  const top = deckHawse(side);
  margin(g, side);
  // Two skins, the iron's own .03 apart: this one looks into the pipe, hawseWithin() draws the other. As one sheet
  // with two faces the page drew the lit face for the dark one: the lamps of the bow store shone in the mouth at night.
  g.mat('store/black-paint-cast'); g.loft(hawseRows(side), {closeU: true, flip: side > 0});
  // Its head on the deck: an oval casting, bolted down, long and round aft
  // where the cable runs over it (NARA 5722336 B; Olympic, forecastle).
  g.mat(BARE); g.at(place(...top), () => {
    // Breadth ahead, abaft, inboard, outboard. Ahead and inboard it is cut close,
    // for there the palm of the centre anchor lies against it.
    const at = ([a, b, c, d], t) => [(Math.cos(t) < 0 ? b : a) * Math.cos(t), side * (Math.sin(t) < 0 ? c : d) * Math.sin(t)], oval = (q, z) => range(0, TAU, 32).slice(0, -1).map(t => [...at(q, t), z(t)]), flat = z => () => z, aft = t => Math.max(0, -Math.cos(t));
    g.loft([oval([.31, .81, .31, .48], flat(-.01)), oval([.31, .81, .31, .48], flat(.035)), oval([.30, .69, .30, .42], flat(.045)), oval([.285, .61, .285, .39], t => .13 + .05 * aft(t)), oval([.255, .48, .255, .33], t => .17 + .06 * aft(t)), oval([.225, .36, .225, .28], t => .13 + .05 * aft(t)), oval([.215, .30, .215, .26], flat(.0)), oval([.215, .28, .215, .26], flat(-.10))], {closeU: true, flip: side < 0, creaseRow: [2]});
    for (const t of range(0, TAU, 14).slice(0, -1)) if (Math.sin(t) > .4 || Math.cos(t) < -.4 && Math.sin(t) > -.2) { const [x, y] = at([.29, .75, .42, .45], t); onto(g, [x, y, .036], [0, 0, 1], () => g.turn([[.024, 0], [.024, .022], [.0005, .022]], 6)); }
  });
}
// What the rooms see of it: the pipe's outer skin and its collars. A part of its own, for this side is indoors, and as
// a part of the open deck it mirrored the sky into the store.
function hawseWithin(g, side) {
  const skins = hawseRows(side), thick = skins.map(r => { const m = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / r.length); return r.map(p => add(p, mul(unit(sub(p, m)), .03))); });
  g.mat('store/black-paint-cast'); g.loft(thick, {closeU: true, flip: side < 0});
  // Its collars: on the plate within and on both faces of deck C, over the edges of the holes there, each from the
  // pipe's own skin outward. Inferred: no picture shows the pipe from inside.
  // They stand on the outer skin: on the inner one their corners lay in the mouth's daylight, which the page took for
  // a place out of doors and gave the sky to mirror. The plate's collar is grown from the opening itself (hawseOval(.5)).
  const R = thick, collar = (q, out, w) => ROUND.map(t => { const o = hawseOval(q)(t), x = o[0] + out * Math.cos(t), z = o[1] + out * Math.sin(t), n = outward(x, z); return [x - n[0] * w, side * (half(x, z) + n[1] * w), z - n[2] * w]; });
  g.loft([collar(.5, .10, .06), collar(.5, .10, .105), collar(0, .05, .115), R[1].map((p, j) => p.map((v, k) => mix(v, R[2][j][k], .35)))], {closeU: true, flip: side < 0, creaseRow: [1]});
  const C = deckZ('C', 253.8), at = z => ROUND.map((_, j) => { let i = 1; while (i < R.length - 1 && R[i][j][2] < z) i++; const a = R[i - 1][j], b = R[i][j]; return a.map((v, k) => mix(v, b[k], (z - a[2]) / (b[2] - a[2]))); });
  for (const [z, edge] of [[C + .015, C - .01], [C - .125, C - .09]]) { const P = at(z), m = [253.797, side * 1.717], wide = h => P.map((_, j) => { const t = Math.atan2(P[j][1] - m[1], P[j][0] - m[0]), x = m[0] + .60 * Math.cos(t), y = m[1] + .56 * Math.sin(t); return [x, side * Math.min(Math.abs(y), half(x, h) - .07), h]; }); g.loft([P, wide(z), wide(edge)], {closeU: true, flip: z > C === side > 0, creaseRow: [1]}); }
}

// The way of the cable, as points and the radius it bends to at each.
const HOLDER = plan.moorings.items.find(i => i.kind === 'windlass' && i.s > 0), LIFT = {x: HOLDER.drum, y: 1.472, r: 10 * PITCH / TAU, h: .50};
// The axis of the chain pipe of one side, from its mouth under the hood down into the locker.
export const chainPipe = side => chainAxis(side, 0, [CHAIN.mouth[0], side * CHAIN.mouth[1], floorAt('B', CHAIN.mouth[0]) - .10]);
// `peak`: the top of the heap, about the middle of the locker.
export const LOCKER = {peak: [246.43, 1.20], pile: [246.95, 1.15], a: 245.18, b: 248.72, floor: deckZ('orlop', 247) + .02};
export function route(side) {
  const z = x => floorAt('B', x), R = .30, start = cableEnd(side).p, y0 = LIFT.y - LIFT.r, pipe = CHAIN.mouth, d = [pipe[0] - LIFT.x, pipe[1] - LIFT.y], L = Math.hypot(...d), a0 = Math.atan2(d[1], d[0]) + Math.acos(LIFT.r / L);
  const lift = z(LIFT.x) + LIFT.h, on = a => [LIFT.x + LIFT.r * Math.cos(a), LIFT.y + LIFT.r * Math.sin(a), lift], wrap = range(-Math.PI / 2, a0 - TAU, 40).map(on);
  const P = [[start, 0], [[DECK.x - .02, DECK.y, z(DECK.x) + R], .42], [[251.205, 1.605, z(251.205) + R - .02], 1], [[244.2, y0 + .07, z(244.2) + R + .03], 1], [on(-Math.PI / 2), .0]].map(([p, r]) => [p, r]);
  const [, atD, atE, end] = chainPipe(side), Q = [[wrap.at(-1), 0], [[pipe[0] - .02, pipe[1], z(pipe[0]) + .47], .30], [[pipe[0] + .03, pipe[1], z(pipe[0]) - .2], 1.0], [atD, 3], [atE, .9], [end, .9], [[end[0] + .03, end[1], LOCKER.floor + 2.02], 0]].map(([p, r]) => [[p[0], Math.abs(p[1]), p[2]], r]);
  const flip = p => [p[0], side * Math.abs(p[1]), p[2]], bow = bend(P.map(([p, r]) => [[p[0], Math.abs(p[1]), p[2]], r]));
  return [...bow, ...wrap.slice(1), ...bend(Q).slice(1)].map(flip);
}
// A line with its corners rounded.
function bend(P) {
  const out = [P[0][0]];
  for (let i = 1; i + 1 < P.length; i++) { const [p, r] = P[i], a = sub(P[i - 1][0], p), b = sub(P[i + 1][0], p), la = Math.hypot(...a), lb = Math.hypot(...b), A = mul(a, 1 / la), B = mul(b, 1 / lb), half_ = Math.acos(Math.max(-1, Math.min(1, dot(A, B)))) / 2, cut = Math.min(r / Math.tan(half_), la * .45, lb * .45), p0 = add(p, mul(A, cut)), p1 = add(p, mul(B, cut)); for (const t of range(0, 1, 10)) out.push(add(add(mul(p0, (1 - t) ** 2), mul(p, 2 * t * (1 - t))), mul(p1, t * t))); }
  out.push(P.at(-1)[0]); return out;
}
// Links along the way, each through the next: middle, direction, side. The
// first stands across the last link of the anchor's own gear.
export function links(side) {
  const way = route(side), at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + Math.hypot(...sub(way[i], way[i - 1])));
  let k = 0; const point = s => { while (k + 2 < at.length && at[k + 1] < s) k++; while (k > 0 && at[k] > s) k--; const t = Math.max(0, (s - at[k]) / (at[k + 1] - at[k])); return add(way[k], mul(sub(way[k + 1], way[k]), t)); };
  const out = [], h = LINK.long / 2 - LINK.d; let u = null;
  for (let s = h; s < at.at(-1) - h; s += PITCH) {
    const a = point(s - h), b = point(s + h), t = unit(sub(b, a)), p = mul(add(a, b), .5);
    if (!u) u = cableEnd(side).bolt; // it goes round the bolt of the joining shackle
    u = unit(sub(u, mul(t, dot(u, t)))); out.push({p, t, u: out.length % 2 ? cross(t, u) : u, s});
  }
  return out;
}
const laid = (g, l, opts) => g.at({X: l.t, Y: cross(l.u, l.t), Z: l.u, o: l.p, flip: false}, () => link(g, opts));

function windlass(s) {
  const M = plan.moorings;
  s.part({id: 'upper/windlass', name: 'Cables and chain stoppers', parent: 'front/forecastle', material: BARE, evidence: 'Shipbuilder 1911, p0330 (Napier windlass, cable of 3 3/8 inches); ' + NARA + ' for place; forecastle photographs of Olympic for form', status: 'sister', ship: 'Olympic', note: 'Cable, races and pipes are built. The stopper is still simplified. Cable holders: ground-tackle.'}, g => {
    for (const side of [-1, 1]) {
      const all = links(side), z = x => floorAt('B', x), seen = all.filter(l => l.p[2] > z(l.p[0]) - .3), under = all.filter(l => !seen.includes(l));
      g.mat(BARE); for (const l of seen) laid(g, l, {arc: 5, ring: 7}); for (const l of under) laid(g, l, {arc: 3, ring: 4, stud: false});
      hawsePipe(g, side);
      // Race on the deck under the cable: a trough on blocks (Olympic, from above).
      const y = x => side * mix(1.0, 1.69, Math.max(0, Math.min(1, (x - 244) / (252.7 - 244)))), X = range(244.0, 252.55, 10), strip = (a, b, h0, h1) => { for (const [p, q, f] of [[a, a, 0], [b, b, 1]]) g.loft([h0, h1].map(h => X.map(x => [x, y(x) + p, z(x) + h])), {flip: !!f}), void q; g.loft([a, b].map(o => X.map(x => [x, y(x) + o, z(x) + h1])), {flip: false}); for (const [x, f] of [[X[0], true], [X.at(-1), false]]) g.quad([x, y(x) + a, z(x) + h0], [0, b - a, 0], [0, 0, h1 - h0], {back: f}); };
      g.mat('store/grey-paint'); strip(-.30, .30, .06, .09); g.loft([-.222, -.12, 0, .12, .222].map(o => range(244.0, 252.55, 30).map(x => [x, y(x) + o, z(x) + .11]))); strip(-.30, -.23, .11, .24); strip(.23, .30, .11, .24);
      for (const x of range(244.3, 252.2, 7)) g.box([x - .09, y(x) - .34, z(x) - .02], [x + .09, y(x) + .34, z(x) + .065], {bevel: .01});
    }
    for (const i of M.items) {
      const z = floorAt('B', i.x), y = i.y, side = Math.sign(y);
      if (i.kind === 'pipe') g.at(place(i.x, y, z), () => {
        // Mouth of the chain pipe with a hood, open aft where the cable comes.
        const r = .30, A = range(0, TAU, 24).slice(0, -1); g.mat(BARE); g.loft([[r + .10, -.01], [r + .10, .03], [r + .04, .05], [r + .03, .16], [r - .01, .19], [r - .04, .15], [r - .04, -.12]].map(([q, h]) => A.map(t => [q * Math.cos(t), q * Math.sin(t), h])), {closeU: true, creaseRow: [2]});
        const hood = q => range(-1.75, 1.75, 14).map(t => range(0, 1, 6).map(k => { const e = k * Math.PI / 2; return [q * Math.cos(t) * Math.cos(e * .9), q * Math.sin(t) * Math.cos(e * .9), .15 + .62 * Math.sin(e * .9)]; })); g.loft(hood(r + .03), {flip: false, both: true});      });
      if (i.kind === 'compressor') g.at(place(i.x, y, z, Math.atan2(side * .13, 2.35)), () => {
        g.mat(BARE); for (const k of [-1, 1]) { g.box([-.46, k * .40 - .07, -.01], [.46, k * .40 + .07, .10], {bevel: .02}); g.fill([[-.36, .08], [.36, .08], [.20, .50], [-.20, .50]], ([a, h]) => [a, k * .37 - .03, h], {step: 1}); g.fill([[-.36, .08], [.36, .08], [.20, .50], [-.20, .50]], ([a, h]) => [a, k * .37 + .03, h], {step: 1, flip: true}); g.loft([-.03, .03].map(o => [[-.36, .08], [-.20, .50], [.20, .50], [.36, .08]].map(([a, h]) => [a, k * .37 + o, h])), {both: true}); }
        // The bar that grips the cable, and the screw that sets it.
        g.box([-.10, -.42, .485], [.10, .42, .60], {bevel: .02}); g.tube([[0, side * .30, .58], [0, side * .30, 1.0]], .035, 10); g.mat('store/brass-satin'); g.at(place(0, side * .30, .98), () => { g.tube(range(0, TAU, 20).map(t => [.24 * Math.cos(t), .24 * Math.sin(t), 0]), .018, 7); for (const t of [0, 1, 2]) g.tube([[0, 0, 0], [.24 * Math.cos(t * TAU / 3), .24 * Math.sin(t * TAU / 3), 0]], .012, 5); });
      });
    }
    // Cable holders, hand wheels and what drives them: trades/ground-tackle.mjs. The line that the plan
    // draws from each valve to the holder is no shaft over the deck: Rau shows none. The rod runs below.
    breakwater(g);
  });
}
// The breakwater slopes: highest at the hatch, down almost to the deck at the ship's side.
// Its line is the plan's. Height over its own foot, by the distance from the middle of the
// ship, read in Rau's plate (Olympic, LOC) through the fitted camera; st0311 has the same
// slope, rail and board on Titanic herself. Before, it stood 1.03 high all along (note 0216).
export const BREAKWATER = [[2.1, .80], [4.0, .76], [5.9, .71], [7.6, .60], [8.9, .48], [9.5, .42], [10.8, .27], [11.7, .13]];
export const breakwaterAt = y => { const T = BREAKWATER, i = Math.max(1, Math.min(T.length - 1, T.findIndex(t => t[0] >= Math.abs(y)))), [a, b] = [T[i - 1], T[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (Math.abs(y) - a[0]) / (b[0] - a[0])))); };
// Stays on the after side, by their distance from the middle: heads and feet of three are
// seen in the plate, the rest of the row is spaced after them. The board hangs under the rail.
const STAYS = [2.9, 4.9, 6.9, 7.9, 9.0], BOARD = {y: 5.75, w: .52, h: .45};
function breakwater(g) {
  for (const l of plan.moorings.lines.filter(t => t.kind === 'screen')) {
    const [a, b] = Math.abs(l.p[1]) < Math.abs(l.q[1]) ? [l.p, l.q] : [l.q, l.p], at = y => { const t = (y - Math.abs(a[1])) / (Math.abs(b[1]) - Math.abs(a[1])); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
    const u = unit([b[0] - a[0], b[1] - a[1], 0]), aft = u[1] > 0 ? [-u[1], u[0], 0] : [u[1], -u[0], 0], P = (y, off, h) => { const [x, w] = at(y), X = x + aft[0] * off; return [X, w + aft[1] * off, floorAt('B', X) + h]; };
    const Y = range(Math.abs(a[1]), Math.abs(b[1]), 30);
    g.mat(WHITE); g.loft([-.05, null].map(h => Y.map(y => P(y, 0, h ?? breakwaterAt(y) - .03))), {both: true});
    for (const y of STAYS) { const top = breakwaterAt(y) - .10; g.tube([P(y, .012, top), P(y, .28, .02)], .017, 8); const f = P(y, .28, 0); g.tube([add(f, [0, 0, -.01]), add(f, [0, 0, .022])], .055, 12, {caps: true}); const k = P(y, .012, top); g.tube([sub(k, mul(aft, .02)), add(k, mul(aft, .012))], .035, 10, {caps: true}); }
    g.mat('store/teak'); g.tube(Y.map(y => P(y, 0, breakwaterAt(y) - .035)), .04, 12, {caps: true});
    // The board is dark, with lettering in both pictures that cannot be read through; it is left plain.
    const face = (r, off, lo, hi) => [lo, hi].map(h => [-r, r].map(d => P(BOARD.y + d * Math.abs(u[1]), off, breakwaterAt(BOARD.y) - .10 + h)));
    const slab = (r, off, lo, hi) => { const F = face(r, off, lo, hi), B = face(r, .004, lo, hi); g.loft(F, {both: true}); const ring = q => [q[0][0], q[0][1], q[1][1], q[1][0], q[0][0]]; g.loft([ring(B), ring(F)], {both: true, creaseCol: [1, 2, 3]}); };
    g.mat('store/teak-dark'); slab(BOARD.w / 2, .022, -BOARD.h, 0); g.mat('store/black-paint'); slab(BOARD.w / 2 - .035, .027, -BOARD.h + .035, -.035);
  }
}

// Chain pipes and the cable stowed below: 330 fathoms in all, a half to each side.
function locker(s) {
  s.part({id: 'upper/cable-locker', name: 'Chain pipes and cable in the locker', parent: 'hull', material: 'store/dull-red-paint', evidence: CHAIN.evidence + '; ' + NARA + ', profile (chain locker from E to the orlop, between bulkhead A and station 248.9); Shipbuilder 1911, p0330 (330 fathoms)', status: 'measured', note: 'Measured on Plate IV: place, slant and form of the two casings on D and E, to about .07. Inferred: the way from the mouth down to D, the use of the forward tube, the bars at the decks, and how the cable lay. Height of the heap from the usual rule, 35 cubic feet for 100 fathoms and the square of the diameter in inches.'}, g => {
    for (const side of [-1, 1]) {
      // The tube from the mouth down, wider at the top, and its inner face: one looks down it from the deck.
      const [a, d, e, b] = chainPipe(side), neck = a.map((v, k) => mix(v, d[k], .11)), down = [[a, .30, .27], [neck, CHAIN.r, CHAIN.bore], [d, CHAIN.r, CHAIN.bore], [e, CHAIN.r, CHAIN.bore], [b, CHAIN.r, CHAIN.bore]], round = (c, r) => range(0, TAU, 20).slice(0, -1).map(t => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), c[2]]);
      g.mat('store/dull-red-paint'); { const z = chainAxis(side)[0][2] - .08, into = neck.map((v, k) => mix(v, d[k], (neck[2] - z) / (neck[2] - d[2]))); g.loft([...down.slice(0, 2).map(([c, r]) => round(c, r)), round(into, CHAIN.r)], {closeU: true, flip: true}); } /* as far as the casing, not on inside its skin */ g.loft(down.map(([c, , r]) => round(c, r)), {closeU: true});
      // The casing of Plate IV, from under C through D and E into the locker: both tubes and the web between them in one skin.
      const [c0, c1] = [0, 1].map(t => chainAxis(side, t)), ring = (i, r = CHAIN.r, dz = 0) => { const p = c0[i], q = c1[i]; return chainRing([p, q], r).map(([x, y], k) => [x, y, (k < 9 ? p[2] : q[2]) + dz]); }, under = -.03, lean = c0[1].map((v, k) => (v - c0[0][k]) / (c0[0][2] - c0[1][2]));
      const head = (r, dz) => ring(0, r, under + dz).map(([x, y, z]) => [x - lean[0] * (under + dz), y - lean[1] * (under + dz), z]);
      // In the rooms on D and E it is painted like the frames there (inferred). A ring close to each
      // deck and every .4 m between: the light is worked out at the rings, and at the decks there is none.
      const tall = (p, q) => { const L = Math.abs(p[0][2] - q[0][2]), n = Math.ceil((L - .2) / .4); return range(.1, L - .1, n).map(h => p.map((v, k) => v.map((w, m) => mix(w, q[k][m], h / L)))); }, H = [head(CHAIN.r, 0), ring(1), ring(2)], onD = tall(H[0], H[1]), onE = tall(H[1], H[2]);
      g.mat('steelWhite'); g.loft([H[0], ...onD, H[1], ...onE, H[2]], {closeU: true, flip: true, creaseRow: [onD.length + 1]});
      g.mat('store/dull-red-paint'); g.loft([ring(2), ring(3)], {closeU: true, flip: true});
      const t1 = c1.at(-1), hole = c => round(c, CHAIN.bore); g.loft([hole(c1[2].map((v, k) => mix(v, c1[1][k], .08))), hole(t1)], {closeU: true}); // the lower end of the forward tube, leaning as the casing does
      sheet(g, ring(3).map(([x, y]) => [x, y]), {holes: [hole(b), hole(t1)].map(R => R.map(([x, y]) => [x, y])), lift: ([x, y]) => [x, y, CHAIN.low], normal: () => [0, 0, -1], flip: true});
      // An angle bar riveted round it on each deck and under the one above.
      const bar = [[.075, 0], [.075, .012], [.014, .015], [.012, .075], [0, .078]]; g.mat('steelWhite');
      for (const i of [1, 2]) g.loft(bar.map(([o, h]) => ring(i, CHAIN.r + o, h)), {closeU: true, creaseRow: [1, 2, 3]});
      g.loft(bar.map(([o, h]) => head(CHAIN.r + o, -h)), {closeU: true, flip: true, creaseRow: [1, 2, 3]});
      // The heap: a rough mound that fills the locker from side to side, links on top of it.
      const top = (x, y) => LOCKER.floor + 2.3 - .32 * Math.hypot(x - LOCKER.peak[0], y - LOCKER.peak[1]) + .05 * Math.sin(x * 9.1 + y * 5.3) + .05 * Math.sin(y * 11.7 - x * 4.1), wall = (x, z) => half(x, z) - .16, X = range(LOCKER.a, LOCKER.b, 14);
      g.mat('store/iron-oily'); const Y = x => range(.12, wall(x, LOCKER.floor + 1.6), 8), rows = X.map(x => Y(x).map(y => [x, side * y, top(x, y)])); g.loft(rows, {flip: side > 0});
      for (const e of [0, 1]) g.loft(e ? [X.map(x => [x, side * Y(x)[0], LOCKER.floor]), rows.map(r => r[0])] : [X.map(x => [x, side * wall(x, LOCKER.floor + .1), LOCKER.floor]), rows.map(r => r.at(-1))], {both: true});
      for (const r of [0, rows.length - 1]) g.loft([rows[r].map(([x, y]) => [x, y, LOCKER.floor]), rows[r]], {both: true});
      // Rows of cable to and fro over the mound, from under the pipe to the bitter end.
      let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, way = []; for (let k = 0; k < 9; k++) { const f = (k + .5) / 9; for (const x of k % 2 ? range(LOCKER.b - .35, LOCKER.a + .35, 9) : range(LOCKER.a + .35, LOCKER.b - .35, 9)) { const w = wall(x, LOCKER.floor + 1.6), y = mix(.35, w - .3, f) + (rnd() - .5) * .12; way.push([x, side * y, top(x, y) + .06]); } }
      way.push([LOCKER.b - .06, side * .6, LOCKER.floor + 2.15]); // made fast to the bulkhead, under G
      let u = [0, 0, 1], s0 = 0, k = 0, odd = 0; const at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + Math.hypot(...sub(way[i], way[i - 1]))); const point = q => { while (k + 2 < at.length && at[k + 1] < q) k++; const t = (q - at[k]) / (at[k + 1] - at[k]); return add(way[k], mul(sub(way[k + 1], way[k]), Math.min(1, t))); };
      for (; s0 < at.at(-1) - .17; s0 += PITCH) { const p = point(s0), q = point(s0 + .1), t = unit(sub(q, p)); u = unit(sub([0, 0, 1], mul(t, t[2]))); const lean = (odd++ % 2 ? 1 : -1) * .78, v = cross(t, u), U = add(mul(u, Math.cos(lean)), mul(v, Math.sin(lean))); laid(g, {p, t, u: U}, {arc: 3, ring: 4, stud: false}); }
    }
  });
}

function bowers(s) {
  s.part({id: 'upper/bower-anchors', name: 'Bower anchors and hawse pipes', parent: 'hull/black', material: IRON, evidence: 'st0074 and st0139 (Titanic, port, housed), st0188; H1712 and st0061 (Titanic) and st0043 (Olympic) for the bare rim; Shipbuilder 1911, p0330; ' + NARA + ' for the pipes', status: 'photograph', note: 'Housed, as at sea. On 10 April the starboard anchor hung at the water (st0343).'}, g => {
    for (const side of [-1, 1]) { mouth(g, side); const b = bowerAt(side); g.put('prop/' + b.prop, ...b.at, b.turn); }
  });
  s.part({id: 'hull/hawse-pipes', name: 'Hawse pipes, from within', parent: 'hull/inside', net: ['rig/cable/port', 'rig/cable/starboard'], material: 'store/black-paint-cast', evidence: NARA + ' for the way of the pipes; collars inferred', status: 'inferred', region: 'inner-hull'}, g => { for (const side of [-1, 1]) hawseWithin(g, side); });
  s.part({id: 'upper/stem-hawse', name: 'Hawse pipe for the centre anchor, in the stem', parent: 'hull/black', material: 'black', evidence: 'st0061, st0074, st0139, Stuart and st0333 (Titanic); st0043 and p0227 fig. 34 (Olympic)', status: 'photograph', note: 'Stuart, 10 April 1912, has it open and dark; in st0188, February, the space inside the lips is as pale as the hull, closed for a time. The pipe behind the eye is not built.'}, g => stemPipe(g));
  s.part({id: 'upper/mooring-pipes', name: 'Mooring pipes by the name', parent: 'hull/black', material: 'black', evidence: 'Stuart and st0271, starboard; st0061, st0074 and st0333, port; st0043 (Olympic)', status: 'photograph', note: 'One abaft and one ahead of the name on each side.'}, g => { for (const side of [-1, 1]) for (const p of MOORING) mooringPipe(g, side, p); });
}
// Hawse pipe through the stem for the centre anchor. st0188: a pointed drop, widest a
// third of the way down, about .45 as wide as high; the stem bar broadens into it above and
// runs out of it below. Stuart: the outline leaves the stem at z 24.0, stands out most at 23.4 and
// is back at 22.5. A rim as thin as a hand, faired back into the plating on both sides,
// and a closed face in it, not a hole. It was a thick free-standing hoop round black.
// Every nearer view of the bow has less of it: st0061, st0074, Stuart, st0139 and Olympic in st0043
// show two slender lips that swell out of the bar and die into it again, .5 along the ship in all,
// and between them an open dark eye .7 high; behind, the plate comes to them softly. The barrel
// that stood here ran .9 aft and ended in a hard edge, and its eye was closed with a cross line.
// How the pipe goes on inside is not known: the eye is a dark hollow a hand deep.
// The form, read again in Stuart at 53 dots to the metre (owner's note 2): both lips leave the stem at one sharp
// point, (4662, 2047), z 24.08, and run apart in lines all but straight; widest at 2080, z 23.43, the near lip at
// u 4648 and the far one the outline, 4671, which with the slant of the view makes .25 to a side; together again
// about 2138. st0061, from ahead, has the same pointed drop, .45 broad, and an eye that ends well short of its points.
// `proud`: how far the middle of the lips stands before the stem; they lie back by .55 to the side.
// No patch lies on the plate about it in any picture. There was one, an oval 1.5 times the lip with its own edge,
// and it read as a disc or a ring. Now each lip runs aft, level by level, into the plating and meets it along the plate.
export const STEM_PIPE = {z: 23.43, up: .65, down: 1.0, w: .25, lip: .075, proud: .14, back: .55, fair: 4.4};
function stemPipe(g) {
  const {z: z0, up, down, w, lip, proud, back, fair} = STEM_PIPE, wide = v => w * Math.max(0, 1 - Math.abs(v / (v > 0 ? up : down)) ** 1.5);
  // Round from the foot up the port side and down the starboard one; closer where the points are.
  const V = range(-1, 1, 30).map(t => { const s = Math.sin(t * Math.PI / 2); return s > 0 ? s * up : s * down; }), loop = [...V.map(v => [1, v]), ...V.slice(1, -1).reverse().map(v => [-1, v])];
  const ring = draw => loop.map(([k, v]) => { const Z = z0 + v, b = wide(v), [x, y] = draw(b, foreEnd(Z) + proud * b / w, Z, k); return [x, k * y, Z]; });
  const steel = (x, Z, k) => half(x, Z) + faceAt(x, Z, k);
  // A bow from the edge of the lip to a place on the plate `fair` times its breadth abaft, along the plate there.
  const run = u => ring((b, X, Z, k) => {
    const xo = X - back * b, L = Math.max(.02, fair * b), xe = xo - L, ye = steel(xe, Z, k) - .004, m = (half(xe - .05, Z) - half(xe + .05, Z)) / .1;
    const xm = Math.min(xo - .1 * L, Math.max(xe + .2 * L, xe + (ye - b) / Math.max(m, .05))), ym = Math.max(0, ye - m * (xm - xe)), q = (p, r, s) => (1 - u) ** 2 * p + 2 * u * (1 - u) * r + u * u * s, x = q(xe, xm, xo);
    return [x, u ? Math.max(q(ye, ym, b), u < 1 ? steel(Math.min(x, foreEnd(Z)), Z, k) + .002 : 0) : ye];
  });
  const on = (o, i) => ring((b, X) => { const y = Math.max(0, b - i); return [X - back * y + o * Math.min(1, b / lip), y]; });
  g.mat('black'); g.loft([...[0, .15, .3, .45, .6, .75, .9, 1].map(run), on(.025, .008), on(.045, .028), on(.040, .050), on(.015, .068), on(-.10, lip)], {closeU: true});
  // The eye, a hand deep. Two halves, for it bends on the middle line, and one face each: with two in one
  // place, the lit and the unlit side showed in patches.
  const s0 = (1 - lip / w) ** (1 / 1.5) * .999; g.mat(VOID); for (const k of [-1, 1]) g.loft(range(-down * s0, up * s0, 16).map(v => range(0, 1, 3).map(t => { const y = t * (wide(v) - lip); return [foreEnd(z0 + v) + proud * wide(v) / w - back * y - .10, k * y, z0 + v]; })), {flip: k < 0});
}
// Middles on the plating, by rays from Stuart: px (3760.5, 2113) and (4124, 2092). The bore
// .40 clear and .58 over the lip by st0271; the plate round it by st0074.
// Places and bore: structure/sizes.mjs, for the plates are cut there too.
export {MOORING};
function mooringPipe(g, side, [x0, z0]) {
  // On the plates as they lie, in and out: flat on the one that stands farthest out.
  const over = Math.max(...[-.27, 0, .27].flatMap(u => [-.27, 0, .27].map(v => faceAt(x0 + u, z0 + v, side))));
  const at = (u, v, h) => { const x = x0 + u, z = z0 + v, n = outward(x, z), w = h + over; return [x + n[0] * w, side * (half(x, z) - n[1] * w), z + n[2] * w]; }, R = range(0, TAU, 28), ring = (r, w) => R.slice(0, -1).map(t => at(r * Math.cos(t), r * Math.sin(t), w));
  // A plain round ring and nothing else. A square plate lay round it, whose fore edge stood off
  // the side as a black crack; the after pipe has none in st0061 and st0074, Olympic has none at
  // all (st0043), and Stuart shows only the lower lip. Round the fore pipe on Titanic the slip
  // pictures have a pale patch with notched edges: paint, or a thin plate; under the black of 1912
  // nothing of it is seen, and it is left out.
  const round = R.slice(0, -1).map(t => [BORE * Math.cos(t), BORE * Math.sin(t)]);
  g.mat('black'); g.loft([[.275, -.01 - over], [.272, .03], [.258, .055], [.235, .062], [.212, .05], [BORE, .02], [BORE, -.025 - over]].map(([r, w]) => ring(r, w)), {closeU: true, flip: side > 0});
  // The bore is dark in the thickness of the plate. The black stood .085 in, behind the skin (.035) and the
  // white lining (.065) of the rooms, so that both pipes showed a lamp-lit wall instead (#2996).
  g.mat(VOID); g.fill(round, ([u, v]) => at(u, v, -.02 - over), {step: 1, flip: side > 0});
}

// --- the centre anchor and its crane ------------------------------------------------------
export const CENTRE = {x: 254.10, deep: .90, a: 253.10, b: 258.40, crane: plan.moorings.items.find(t => t.kind === 'derrick').x};
export const GUY = {wire: .018, rope: .020, apart: .06, up: 1.8};
export const CRANE_TURN = -173.7; // from right ahead; 6 degrees to starboard of right aft
function centre(s) {
  s.part({id: 'upper/spare-anchor', name: 'Centre anchor and its crane', parent: 'front/forecastle', material: IRON, evidence: 'Shipbuilder 1911, p0330 and Fig. 142 (Olympic); ' + NARA + ' for the well and the way it lay; rigging plan of ship no. 401 for the form of the crane, Stuart and st0386 for its pose', status: 'sister', ship: 'Olympic', note: 'The after corners of the well and the hawse pipes overlap by .15 on the plan; both are left as read.'}, g => {
    const z = x => floorAt('B', x), i = plan.moorings.items.find(t => t.kind === 'reserve anchor'), R = plan.bow.well;
    g.put('prop/anchor-centre', CENTRE.x, 0, z(CENTRE.x) - .02, 0);
    // Well: walls down from the deck, the floor level under the crown, then rising
    // forward till it meets the deck. The depth is what the crown needs, inferred.
    const deep = x => .97 * Math.max(.02, Math.min(1, (i.b - x) / (i.b - 254.75))); g.mat('store/grey-paint');
    R.forEach((p, k) => { const q = R[(k + 1) % R.length]; g.loft([0, .12, .5, .88, 1].map(t => range(0, 1, 12).map(u => { const x = mix(p[0], q[0], u); return [x, mix(p[1], q[1], u), z(x) - mix(.03, Math.max(deep(x) + .04, z(x) - deckZ('B', x) + .14), t)]; })), {both: true}); }); // down through the plate all round: where the floor runs out the walls ended over it, and the sun came in under them (walk-2, 173)
    // The lower edge of those walls: each is two faces 2 mm apart, and from the store below one looked up between them into the sky,
    // a broken white line round the well (note 173).
    R.forEach((p, k) => { const q = R[(k + 1) % R.length], e = unit([q[0] - p[0], q[1] - p[1], 0]); g.loft([-.004, .004].map(o => range(0, 1, 12).map(u => { const x = mix(p[0], q[0], u) + (u ? .004 : -.004) * (u === 0 || u === 1 ? e[0] : 0), y = mix(p[1], q[1], u) + (u ? .004 : -.004) * (u === 0 || u === 1 ? e[1] : 0); return [x - e[1] * o, y + e[0] * o, z(x) - Math.max(deep(x) + .04, z(x) - deckZ('B', x) + .14)]; })), {both: true}); });
    const area = R.reduce((t, p, k) => { const q = R[(k + 1) % R.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
    // The angle bar that joins well and deck from below, past each corner: inferred.
    R.forEach((p, k) => { const q = R[(k + 1) % R.length], e = unit([q[0] - p[0], q[1] - p[1], 0]), s = Math.sign(area) * .06, n = [e[1] * s, -e[0] * s], at = (c, u, v) => { const x = c[0] + e[0] * u + n[0] * v, y = c[1] + e[1] * u + n[1] * v; return [x, y, deckZ('B', x) - .106]; }; g.loft([0, 1].map(v => range(0, 1, 6).map(t => at([mix(p[0], q[0], t), mix(p[1], q[1], t)], (t * 2 - 1) * .06, v))), {both: true}); });
    const ring = area > 0 ? R : [...R].reverse(); for (const flip of [false, true]) g.fill(ring, ([x, y]) => [x, y, z(x) - deep(x) - (flip ? .012 : 0)], {step: .4, flip});
    // A low coaming round it, but for the corners, where the casting of the hawse
    // pipe is its edge; and the iron straps over shank and arms.
    const lip = [[-.03, -.02], [.05, -.02], [.05, .07], [.03, .09], [-.01, .09], [-.03, .07]], up = ([x, y]) => [x, y, z(x)];
    for (const run of [[1, 0, 9, 8].map(k => R[k]).reverse(), [3, 4, 5, 6].map(k => R[k])]) {
      g.mould(lip, run.map(up));
      for (const [p, q] of [[run[0], run[1]], [run[3], run[2]]]) { const n = unit([q[1] - p[1], p[0] - q[0], 0]), k = p === run[0] ? 1 : -1, at = ([o, h]) => add(up(p), [n[0] * o * k, n[1] * o * k, h]); g.loft([[0, 5, 4], [1, 2, 3]].map(row => row.map(j => at(lip[j]))), {both: true}); }
    }
    // The straps lie on the shank, so their height is that of the shank and not of the deck,
    // which rises less than the shank does.
    const lies = (x, up) => z(CENTRE.x) + (x - CENTRE.x) * Math.tan(CENTRE_LEAN * RAD) + up - z(x);
    g.mat(IRON); for (const [x, h] of [[256.6, lies(256.6, .211)], [257.5, lies(257.5, .222)]]) { const y = .30, w = .035; g.box([x - w, -y, z(x) - .02], [x + w, -y + .05, z(x) + h], {bevel: .008}); g.box([x - w, y - .05, z(x) - .02], [x + w, y, z(x) + h], {bevel: .008}); g.box([x - w, -y, z(x) + h], [x + w, y, z(x) + h + .035], {bevel: .008}); }
    const c = CENTRE.crane, foot = z(c);
    // One pose, in port and at sea: st0239 (2 April), st0271 (Southampton), Stuart (10 April)
    // and st0386 (Queenstown, 11 April) all show the spar aft, a little to starboard of
    // the middle line, held by two guys, with no purchase and no hook under it. No picture shows
    // it later; that it stayed so at sea is inferred. It hung there with hook and purchase, the
    // working pose of the rigging plan, as if an anchor were in hand (owner's note 17).
    // The head by two photographs: rays from Stuart (4271, 1677) and st0386 (2504.7, 909.4)
    // meet at (248.20, -.51, 31.7), once the shear of st0386 is taken off by the lights of
    // the forecastle. With Stuart alone it had been laid 60 degrees to starboard.
    // The guys likewise: they come down at (242.9, -4.8) and (248.2, 1.7), good to about .5.
    // `f`: how far down the block sits; `sag`: how far its weight pulls the guy down.
    const swung = CRANE_TURN * RAD, [far, high] = tip(LEAN.stuart); g.put('prop/crane-anchor-stuart', c, 0, foot, swung);
    const head = [c + far * Math.cos(swung), far * Math.sin(swung), foot + high - .05], side = (x, y) => [x, y, z(x) + .03];
    // The fore one does not come down to the deck: in Stuart its tackle ends in a round block at (4353, 1912),
    // 1.8 m up at y 1.79, over two uprights .16 apart, seen from 1920 to where the plating hides them (owner's note 3). What carries
    // it is not named anywhere; two stout bars from an eye on the deck are inferred. That guy ran on to the deck.
    for (const [to, f, sag, up] of [[side(242.0, -5.5), .54, .10, 0], [side(248.2, 1.79), .63, .03, GUY.up]]) {
      const e = [to[0], to[1], to[2] + up];
      if (up) { g.mat(IRON); for (const k of [-1, 1]) g.tube([[to[0], to[1] + k * .095, to[2] - .02], [to[0], to[1] + k * .095, e[2] + .02]], .032, 8, {caps: true}); g.box([to[0] - .05, to[1] - .15, to[2] - .10], [to[0] + .05, to[1] + .15, to[2] + .01], {bevel: .01}); }
      const m = add(add(head, mul(sub(e, head), f)), [0, 0, -sag]), t = unit(sub(e, m)), v = unit(cross(t, [0, 0, 1]));
      // Below the block both are about twice as broad as above it in st0386, some .2: three parts of stout
      // rope, side by side with room between. They were .012 thick and .035 apart, and vanished.
      g.mat('store/wire-rope'); g.tube([head, add(mul(add(head, m), .5), [0, 0, -sag * .25]), m], GUY.wire, 5);
      g.mat('store/rope-manila'); for (const k of [-1, 0, 1]) g.tube([add(m, mul(v, k * GUY.apart)), add(e, mul(v, k * GUY.apart))], GUY.rope, 5);
      g.mat(IRON); for (const [p, s] of [[m, 1], [e, -1]]) onto(g, add(p, mul(t, s < 0 ? -.24 : -.04)), t, () => g.turn([[.0005, 0], [.05, .03], [.085, .12], [.05, .22], [.0005, .26]], 8));
      g.box([e[0] - .05, e[1] - .05, e[2] - .10], [e[0] + .05, e[1] + .05, e[2] + .01], {bevel: .01});
    }
  });
}

export function anchors(s) { windlass(s); bowers(s); centre(s); locker(s); }
void D;
