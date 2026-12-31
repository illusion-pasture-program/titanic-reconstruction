// The weight machine at the middle column of the gymnasium.
//
// How the force goes: handle -> cord -> sheave at the head of the after arm -> sheave on the head
// beam -> cord -> stack of weights, which rises on two bright rods and falls back on two springs.
// Each side has its own. The cords of the forward arm are hooked off in the ends of the head beam.
// Before it a low bench of two rails with a seat on rollers.
//
// It stands with its black back board forward and is used from aft: H1581 shows Olympic's from the
// front, st0231 and st0218 Titanic's from behind. Its two arms splay forward and aft: in st0231
// their heads come to one height, 2.52, only if they are 1.54 apart along the ship.
//
// Axes: x forward, y inboard, z up from the deck; the origin under the middle of the head beam. The
// column stands at y -.437.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, HIDE, DARK, ASH, range, mix, sides, onX, turnY, drum, bar, nut, strap, place} from './_gym.mjs';

export const AT = {x: 6.567, y: 3.735};
const COLUMN = AT.y - 3.298, POST = .225, ROD = {x: -.065, d: .066}, HEAD = [1.47, 1.62], TOP = [1.845, 1.930], ARM = {x: .77, z: 2.505, y: .062, r: .045}, SH = {x: -.105, r: .040, z: 1.672};
const STACK = {z: .125, each: .030, n: 6}, EYE = STACK.z + STACK.each * STACK.n + .040, GRIP = 2.06, GO = .95, SEAT = {x: -.50, go: .95, r: .024}, RAIL = {a: -.13, b: -2.03, z: .285, y: .118};
export const SIZES = {stroke: GO, sheave: ARM.r, head: SH.r, heads: 2 * ARM.x};
const SIDES = [['left', -1], ['right', 1]], CR = .0028;

export const drive = works((() => {
  const parts = {seat: {slide: [-1, 0, 0]}}, links = [], touch = [], drives = {}, turns = {}, f = [0, -1, 0], down = [0, 0, -1];
  for (const [k, s] of SIDES) {
    const n = q => k + q;
    Object.assign(parts, {
      [n('Grip')]: {slide: down}, [n('Cord')]: {stretch: down, at: [-ARM.x - ARM.r, s * ARM.y, ARM.z], length: ARM.z - GRIP}, [n('Sheave')]: {turn: f, at: [-ARM.x, s * ARM.y, ARM.z]},
      [n('Head')]: {turn: f, at: [SH.x, s * POST, SH.z]}, [n('Fall')]: {stretch: down, at: [SH.x + SH.r, s * POST, SH.z], length: SH.z - EYE}, [n('Weights')]: {slide: [0, 0, 1]},
    });
    links.push({name: n('A'), rope: [n('Sheave'), n('Grip')], radius: ARM.r, winds: 1}, {name: n('B'), rope: [n('Sheave'), n('Cord')], radius: ARM.r, winds: 1}, {name: n('C'), belt: [n('Sheave'), n('Head')], radii: [ARM.r, SH.r]},
      {name: n('D'), rope: [n('Head'), n('Fall')], radius: SH.r, winds: -1}, {name: n('E'), rope: [n('Head'), n('Weights')], radius: SH.r, winds: 1});
    const t = (a, b, why, at, r) => touch.push([n(a), b, why, {at, r}]), A = [-ARM.x, s * ARM.y, ARM.z], B = [SH.x, s * POST, SH.z];
    t('Sheave', 'frame', 'its pin in the fork, and the cord in its groove', A, .062); t('Head', 'frame', 'its pin in the fork, and the cord in its groove', B, .056); t('Sheave', n('Cord'), 'the cord comes off the sheave', [A[0] - ARM.r, A[1], A[2]], .030); t('Cord', 'frame', 'the cord goes on over the sheave', [A[0] - ARM.r, A[1], A[2]], .030);
    t('Head', n('Fall'), 'the cord comes off the sheave', [B[0] + SH.r, B[1], B[2]], .030); t('Fall', 'frame', 'the cord goes down through a bush in the beam', [B[0] + SH.r, B[1], (HEAD[1] + SH.z) / 2], .120); t('Fall', n('Weights'), 'eye of the stack', [ROD.x, s * POST, EYE], .030); t('Grip', n('Cord'), 'eye of the handle', [A[0] - ARM.r, A[1], GRIP], .025);
    for (const e of [1, -1]) touch.push([n('Weights'), 'frame', 'the weights slide on their rods', {at: [ROD.x, s * POST + e * ROD.d, STACK.z + .09], r: .100, on: n('Weights')}]);
    drives[k] = {part: n('Grip'), unit: 'metres', from: 0, to: GO, rest: 0, secs: 2.4, by: 'an arm at the handle'};
  }
  [['axleA', -.085], ['axleB', .085]].forEach(([k, d]) => { parts[k] = {turn: [0, -1, 0], at: [SEAT.x + d, 0, RAIL.z + SEAT.r + .0005], on: 'seat'}; links.push({name: k, rope: [k, 'seat'], radius: SEAT.r, winds: 1}); touch.push([k, 'seat', 'axle of the rollers in its two brackets', {at: [SEAT.x + d, 0, RAIL.z + SEAT.r], r: .15, on: 'seat'}], [k, 'frame', 'the rollers stand on the rails', {at: [SEAT.x + d, 0, RAIL.z], r: .15, on: 'seat'}]); });
  return {parts, links, touch, driver: drives.left, drives: {right: drives.right, seat: {part: 'seat', unit: 'metres', from: 0, to: SEAT.go, rest: 0, secs: 1.6, by: 'the legs of the rower'}}};
})());

// A sheave with a groove, about y.
const sheave = (g, F, x, y, z, r, hole = .0052) => { const n = sides(F, 30), R = r - CR; g.mat(BRIGHT); turnY(g, x, z, F.far ? [[0, y - .008], [r + .004, y - .008], [r + .004, y + .008], [0, y + .008]] : [[hole, y - .010], [.012, y - .010], [.013, y - .006], [r - .012, y - .005], [r + .006, y - .008], [R, y], [r + .006, y + .008], [r - .012, y + .005], [.013, y + .006], [.012, y + .010], [hole, y + .010]], n); };
const cord = (g, F, P) => g.tube(P, CR, F.far ? 3 : F.near ? 7 : 5);
const spring = (g, F, x, y, z0, z1, turns = 5) => { g.mat(BRIGHT); if (F.near) g.tube(range(0, 1, turns * 11).map(t => [x + .0165 * Math.cos(t * TAU * turns), y + .0165 * Math.sin(t * TAU * turns), mix(z0 + .003, z1 - .003, t)]), .0030, 5, {caps: true}); else g.at(place(x, y, 0), () => g.turn(range(0, turns * 2, turns * (F.far ? 0 : 2) || 1).map(i => [i % 2 ? .0150 : .0195, mix(z0, z1, i / turns / 2)]), sides(F, 12))); };

// One of the two cast arms: two bars that lean out along the ship and close upward, cross pieces,
// a panel of scrolls, and the head with its two forks.
function arm(g, F, e) {
  const at = (s, t) => [e * (.018 + (ARM.x - .018) * t ** 1.22), s * (ARM.y - .006 + .102 * (1 - t) ** 2.3), mix(TOP[1] - .004, ARM.z - .040, t)], N = F.far ? 3 : F.near ? 18 : 9; g.mat(BLACK);
  for (const s of [1, -1]) { strap(g, range(0, 1, N).map(t => at(s, t)), [0, 1, 0], .020, .034); if (!F.far) { strap(g, range(.02, .98, N).map(t => at(s, t)), [0, 1, 0], .036, .008); g.box([Math.min(e * .001, e * .062), s * .154 - .030, TOP[1]], [Math.max(e * .001, e * .062), s * .154 + .030, TOP[1] + .010], {bevel: .002}); for (const o of [-.021, .021]) nut(g, F, [e * .048, s * .154 + o, TOP[1] + .010], [0, 0, 1], .006); } }
  if (!F.far) {
    for (const [t, r] of [[.17, .008], [.40, .010], [.68, .008]]) { const [a, b] = [at(1, t), at(-1, t)], sag = t < .3 ? .022 : -.014; g.tube(range(0, 1, F.near ? 8 : 4).map(q => { const u = 1 - (2 * q - 1) ** 2, z = at(1, t + sag * u); return [z[0], mix(a[1], b[1], q), z[2]]; }), r, sides(F, 10)); }
    // Scrolls between the two lower cross pieces.
    const mid = t => { const p = at(1, t); return [p[0], p[2]]; }, [c, d] = [mid(.225), mid(.375)], w = at(1, .30)[1] - .012; for (const s of [1, -1]) for (const [c0, dir] of [[.36, 1], [.64, -1]]) g.tube(range(0, 1, F.near ? 20 : 9).map(q => { const a = dir * q * 7.2 + (dir > 0 ? 0 : Math.PI), r = .30 * (1 - .82 * q), k = c0 + r * Math.sin(a) * .9; return [mix(c[0], d[0], k), s * (w * .5 + w * r * 1.45 * Math.cos(a)), mix(c[1], d[1], k)]; }), .0042, F.near ? 6 : 4, {caps: true});
    for (const k of [.22, .5, .78]) { const p = mid(mix(.20, .38, k)), h = at(1, mix(.20, .38, k))[1]; bar(g, [p[0], -h, p[1]], [p[0], h, p[1]], .0035, F.near ? 6 : 4); }
  }
  // Head: a cross piece, an ear over it, and on each side a fork that holds the sheave.
  const h = [e * ARM.x, ARM.z]; g.mat(BLACK); g.box([h[0] - .020, -.040, h[1] - .052], [h[0] + .020, .040, h[1] - .012], {bevel: F.far ? 0 : .004});
  for (const s of [1, -1]) { for (const o of [-.0145, .0145]) { const y = s * ARM.y + o; if (F.far) { if (o > 0) g.box([h[0] - .014, s * ARM.y - .017, h[1] - .050], [h[0] + .014, s * ARM.y + .017, h[1] + .052], {}); continue; } g.at(place(0, 0, 0), () => { const P = [[-.017, -.052], [.017, -.052], [.017, .0], [.012, .040], [.006, .068], [0, .074], [-.006, .068], [-.012, .040], [-.017, 0]]; for (const q of [1, -1]) g.fill(P, ([a, b]) => [h[0] + a, y + q * .0028, h[1] + b], {step: 9, flip: q > 0}); g.loft([-1, 1].map(q => [...P, P[0]].map(([a, b]) => [h[0] + a, y + q * .0028, h[1] + b])), {both: true}); }); } if (!F.far) { g.mat(STEEL); turnY(g, ...h, [[0, s * ARM.y - .021], [.005, s * ARM.y - .021], [.005, s * ARM.y + .021], [0, s * ARM.y + .021]], 8); g.mat(BLACK); g.box([h[0] - .017, s * ARM.y - .017, h[1] - .056], [h[0] + .017, s * ARM.y + .017, h[1] - .049], {}); } }
}

function frame(g, F) {
  const box = (a, b, bevel = .003) => g.box(a, b, {bevel: F.far ? 0 : bevel}), base = [-.17, .30, -.315, .315]; g.mat(BLACK);
  // Base plate with a step, bolted to the deck.
  box([base[0], base[2], 0], [base[1], base[3], .030]); if (!F.far) { box([base[0] + .02, base[2] + .02, .030], [base[1] - .02, base[3] - .02, .042]); for (const x of [base[0] + .04, base[1] - .04]) for (const y of [base[2] + .045, base[3] - .045]) nut(g, F, [x, y, .042], [0, 0, 1], .011); }
  for (const s of [1, -1]) {
    // Post with a foot, two rods before it from the base to the head beam.
    box([-.026, s * POST - .036, .030], [.026, s * POST + .036, TOP[0] + .001], .005); if (!F.far) { box([-.050, s * POST - .058, .042], [.050, s * POST + .058, .058]); for (const x of [-.038, .038]) for (const o of [-.047, .047]) nut(g, F, [x, s * POST + o, .058], [0, 0, 1], .007); }
    for (const e of [1, -1]) { const y = s * POST + e * ROD.d; g.mat(BRIGHT); bar(g, [ROD.x, y, .040], [ROD.x, y, HEAD[0] + .004], .0085, sides(F, 14)); if (!F.far) { g.at(place(ROD.x, y, .042), () => g.turn([[.020, 0], [.020, .006], [.0086, .010]], sides(F, 16))); g.at(place(ROD.x, y, HEAD[0]), () => g.turn([[.0086, -.016], [.016, -.014], [.016, 0]], sides(F, 16))); } spring(g, F, ROD.x, y, .053, STACK.z - .001); g.mat(BLACK); }
    // Fork of the head sheave, on a swivel plate over the beam; the bush for the cord.
    if (!F.far) { for (const o of [-.0145, .0145]) box([SH.x - .014, s * POST + o - .0026, HEAD[1]], [SH.x + .014, s * POST + o + .0026, SH.z + .016], .001); box([SH.x - .020, s * POST - .030, HEAD[1]], [SH.x + .018, s * POST + .030, HEAD[1] + .005], .001); nut(g, F, [SH.x, s * POST + .024, HEAD[1] + .005], [0, 0, 1], .005); nut(g, F, [SH.x, s * POST - .024, HEAD[1] + .005], [0, 0, 1], .005); g.mat(STEEL); turnY(g, SH.x, SH.z, [[0, s * POST - .020], [.005, s * POST - .020], [.005, s * POST + .020], [0, s * POST + .020]], 8); g.mat('store/brass-polished'); for (const [z, q] of [[HEAD[1], 1], [HEAD[0], -1]]) g.at(place(ROD.x, s * POST, z), () => g.turn(q > 0 ? [[.011, 0], [.011, .004], [.005, .005]] : [[.005, -.005], [.011, -.004], [.011, 0]], sides(F, 16))); g.mat(BLACK); }
  }
  // Top beam, which goes on to the column and is clasped round it; the lug bolts are on the far side (H1581).
  box([-.030, -.330, TOP[0]], [.030, .300, TOP[1]], .004); const n = sides(F, 28), R = .0965, zc = (TOP[0] + TOP[1]) / 2; g.at(place(0, -COLUMN, 0), () => { g.mat(BRIGHT); for (const z of F.far ? [zc] : [zc - .024, zc + .024]) g.turn([[R - .004, z - .016], [R + .006, z - .016], [R + .006, z + .016], [R - .004, z + .016]], n); g.mat(BLACK); g.turn([[R - .005, zc - .010], [R + .002, zc - .010], [R + .002, zc + .010], [R - .005, zc + .010]], n); for (const s of [1, -1]) box([s > 0 ? .006 : -.018, -R - .038, zc - .038], [s > 0 ? .018 : -.006, -R - .001, zc + .038], .002); }); if (!F.far) for (const z of [zc - .022, zc + .022]) { bar(g, [-.026, -COLUMN - R - .024, z], [.026, -COLUMN - R - .024, z], .0045, 7); nut(g, F, [.018, -COLUMN - R - .024, z], [1, 0, 0], .008); nut(g, F, [-.018, -COLUMN - R - .024, z], [-1, 0, 0], .008); }
  box([-.030, -COLUMN + R + .003, TOP[0]], [.030, -.329, TOP[1]], .002); arm(g, F, 1); arm(g, F, -1);
  // Head beam with eight-sided ends, each with a slot; beam with two eyes; low beam with two hooks for the feet.
  const x0 = -.088, x1 = -.0258, L = .335, P = [[-L, 1.50], [-L + .030, HEAD[0]], [L - .030, HEAD[0]], [L, 1.50], [L, 1.59], [L - .030, HEAD[1]], [-L + .030, HEAD[1]], [-L, 1.59]]; g.fill(P, ([y, z]) => [x0, y, z], {step: 9, flip: true}); g.fill(P, ([y, z]) => [x1, y, z], {step: 9}); g.loft([x0, x1].map(x => [...P, P[0]].map(([y, z]) => [x, y, z])), {both: true, creaseCol: range(1, 7, 6)});
  for (const [a, b, c] of [[1.150, 1.200, .018], [.335, .420, .020]]) { box([-c - .010, -POST + .035, a], [c - .010, POST - .035, b]); }
  if (!F.far) { g.mat(BRIGHT); for (const s of [1, -1]) { g.tube(range(0, 1, 12).map(t => [-.040 - .010 * Math.sin(t * Math.PI), s * .060 + .011 * Math.cos(t * TAU), 1.175 + .011 * Math.sin(t * TAU)]), .0026, 5); g.tube(range(0, 1, F.near ? 12 : 7).map(t => [-.030 - .040 * Math.sin(t * Math.PI * .92), s * .062, .400 - .046 * t]), .0055, 7, {caps: true}); drum2(g, F, [-.0305, s * .062, .400]); } g.mat(BLACK); }
  // Two stays from the top beam down to the back board.
  for (const s of [1, -1]) { bar(g, [.018, s * .100, TOP[0] + .002], [.062, s * .042, 1.560], .0095, sides(F, 12)); if (!F.far) nut(g, F, [.055, s * .042, 1.560], [-1, 0, 0], .009); }
  // Back board: tall, black, its head cut in a curve with two shoulders; a bright strip down each edge.
  const c = .130, Z = 1.640, outline = [[-c, .042], [c, .042], [c, Z - .004], [c - .030, Z], ...range(1, -1, F.far ? 4 : F.near ? 18 : 10).map(t => [(c - .045) * t, Z + .006 + .034 * Math.cos(t * Math.PI / 2) ** .8]), [-c + .030, Z], [-c, Z - .004]]; for (const [x, q] of [[.060, -1], [.088, 1]]) g.fill(outline, ([y, z]) => [x, y, z], {step: .4, flip: q < 0}); g.loft([.060, .088].map(x => [...outline, outline[0]].map(([y, z]) => [x, y, z])), {both: true, creaseCol: [1, 2]});
  for (const z of [.38, 1.175, 1.545]) for (const s of [1, -1]) if (!F.far) bar(g, [z > 1.5 ? -.030 : 0, s * .110, z], [.062, s * .110, z], .009, 8); g.mat(BRIGHT); if (!F.far) for (const s of [1, -1]) g.box([.0588, s * c - .004, .06], [.0892, s * c + .004, Z - .01], {bevel: .001});
  // Back rest of hide with two rolls for the shoulders, on a slide with a pin in the board.
  g.mat(BLACK); if (!F.far) { box([.030, -.022, .60], [.0605, .022, .98]); if (F.near) for (let i = 0; i < 8; i++) { g.mat(BRIGHT); g.at(onX(.0895, 0, .50 + i * .07), () => g.turn([[.006, -.002], [.006, .0006], [0, .0008]], 8)); } } g.mat(HIDE); g.box([-.012, -.125, .60], [.031, .125, .880], {bevel: F.far ? 0 : .014}); g.mat(DARK); for (const s of [1, -1]) turnY(g, -.004, .915, [[0, s * .080 - .048], [.030, s * .080 - .046], [.036, s * .080 - .036], [.036, s * .080 + .036], [.030, s * .080 + .046], [0, s * .080 + .048]], sides(F, 20));
  // Cords that stand still: over the after sheaves to the head beam, and those of the forward arm, hooked off.
  g.mat('store/linen-white'); for (const s of [1, -1]) {
    const A = [-ARM.x, ARM.z], B = [SH.x, SH.z], d = Math.hypot(B[0] - A[0], B[1] - A[1]), q = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.acos((ARM.r - SH.r) / d), m = F.far ? 2 : F.near ? 10 : 5; cord(g, F, [...range(Math.PI, q, m).map(t => [A[0] + ARM.r * Math.cos(t), s * ARM.y, A[1] + ARM.r * Math.sin(t)]), ...range(q, 0, m).map(t => [B[0] + SH.r * Math.cos(t), s * POST, B[1] + SH.r * Math.sin(t)])]);
    const E = [.030, s * .318, HEAD[1] + .030], a = Math.atan2(E[2] - ARM.z, E[0] - ARM.x), w = a - Math.acos(ARM.r / Math.hypot(E[2] - ARM.z, E[0] - ARM.x)); cord(g, F, [[ARM.x + ARM.r, s * ARM.y, GRIP + .13], ...range(0, TAU + w > Math.PI * 1.5 ? w + TAU : w, m).map(t => [ARM.x + ARM.r * Math.cos(t), s * ARM.y, ARM.z + ARM.r * Math.sin(t)]), [E[0], E[1], E[2]]]);
  }
  for (const s of [1, -1]) { sheave(g, F, ARM.x, s * ARM.y, ARM.z, ARM.r); handle(g, F, ARM.x + ARM.r, s * ARM.y, GRIP + .13); g.mat(BRIGHT); if (!F.far) { g.tube(range(0, 1, 10).map(t => [.030 + .010 * Math.sin(t * TAU), s * .318, HEAD[1] + .018 - .012 * Math.cos(t * TAU)]), .0024, 5); bar(g, [.030, s * .318, HEAD[1] - .012], [.030, s * .318, HEAD[1] + .008], .004, 6); g.box([-.030, s * .318 - .012, HEAD[1] - .030], [.040, s * .318 + .012, HEAD[1] - .010], {bevel: .002}); } }
  // Bench: two rails with a lip, a cast end frame aft, cross pieces.
  g.mat(BLACK); for (const s of [1, -1]) { box([RAIL.b, s * RAIL.y - .016, RAIL.z - .060], [RAIL.a, s * RAIL.y + .016, RAIL.z]); if (!F.far) box([RAIL.b, s * RAIL.y + (s > 0 ? .012 : -.016), RAIL.z], [RAIL.a, s * RAIL.y + (s > 0 ? .016 : -.012), RAIL.z + .009], .001); } g.mat(ASH); for (const x of F.far ? [] : [-.75, -1.35]) g.box([x - .03, -RAIL.y + .015, RAIL.z - .050], [x + .03, RAIL.y - .015, RAIL.z - .025], {bevel: .002}); g.mat(BLACK); box([RAIL.b - .012, -.150, RAIL.z - .062], [RAIL.b + .022, .150, RAIL.z + .010]);
  const leg = s => [[.140, RAIL.z - .058], [.098, RAIL.z - .110], [.078, .150], [.092, .075], [.160, .012]].map(([y, z]) => [RAIL.b + .005, s * y, z]); for (const s of [1, -1]) strap(g, F.far ? leg(s).filter((_, i) => i % 2 === 0) : leg(s), [1, 0, 0], .034, .016); if (!F.far) { bar(g, [RAIL.b + .005, -.100, .055], [RAIL.b + .005, .100, .055], .009, 8); for (const s of [1, -1]) box([RAIL.b - .020, s * .160 - .022, 0], [RAIL.b + .030, s * .160 + .022, .014]); }
  box([RAIL.a - .004, -.150, .030], [RAIL.a + .018, -.100, RAIL.z]); box([RAIL.a - .004, .100, .030], [RAIL.a + .018, .150, RAIL.z]);
}
const drum2 = (g, F, [x, y, z]) => g.at(onX(x, y, z), () => g.turn([[.012, .002], [.012, -.004], [.006, -.006]].reverse(), sides(F, 12)));
// Handle: a bow of bright wire with a turned grip of ash across it (st0293 shows one, white, three-cornered).
function handle(g, F, x, y, z) {
  g.mat(BRIGHT); g.tube([[x, y, z], [x, y - .012, z - .022], [x, y - .056, z - .100], [x, y + .056, z - .100], [x, y + .012, z - .022], [x, y, z]], .0032, F.far ? 3 : 7); g.mat(ASH); turnY(g, x, z - .100, F.far ? [[0, y - .050], [.014, y - .050], [.014, y + .050], [0, y + .050]] : [[.0033, y - .052], [.011, y - .051], [.013, y - .040], [.0165, y], [.013, y + .040], [.011, y + .051], [.0033, y + .052]], sides(F, 16));
}

export default {
  name: 'gym-weights', label: 'Weight machine of the gymnasium', evidence: 'H1581 (Olympic, from the front); st0231 through a camera fitted to the room, st0218 and w231 (Titanic, April 1912)', status: 'photograph',
  note: 'Seen: posts, clasp on the column, two splayed cast arms with scrolls and four sheaves, head beam with slotted ends and swivel sheaves, bright rods with springs and ribbed weights at the foot, beam with eyes, back board, cords, handles, bench with cast end. Which cord goes to which weight, the hooks and the number of weights are inferred; that Titanic too had the bench rests on one small cast foot in st0231 at x 4.55. Between column and machine nothing is known of a second clasp.',
  mount: 'floor', budget: 15000, wear: 1, material: BLACK, solid: true, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 2.4, budget: 26000}, far: {with: {form: 'far'}, at: 14, budget: 2600}}, look: [0, 0, 1.2], works: drive,
  photos: [{file: 'harland-wolff/H1581.jpg', crop: [430, 200, 620, 780], note: 'Olympic, 1911', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain; g.step = .4; frame(g, F);
    for (const [k, s] of SIDES) {
      const y = s * ARM.y, x = -ARM.x - ARM.r, n = sides(F, 12);
      p.move(k + 'Grip', () => handle(g, F, x, y, GRIP)); p.move(k + 'Cord', () => { g.mat('store/linen-white'); cord(g, F, [[x, y, ARM.z], [x, y, GRIP]]); }); p.move(k + 'Sheave', () => sheave(g, F, -ARM.x, y, ARM.z, ARM.r)); p.move(k + 'Head', () => sheave(g, F, SH.x, s * POST, SH.z, SH.r)); p.move(k + 'Fall', () => { g.mat('store/linen-white'); cord(g, F, [[ROD.x, s * POST, SH.z], [ROD.x, s * POST, EYE]]); });
      p.move(k + 'Weights', () => {
        // Round-edged plates threaded on both rods, held by a bolt with an eye.
        const w = s * POST; g.mat(BLACK); for (let i = 0; i < (F.far ? 1 : STACK.n); i++) { const z = STACK.z + i * STACK.each, h = F.far ? STACK.each * STACK.n : STACK.each - .003, m = F.far ? 2 : F.near ? 8 : 4, R = [...range(-Math.PI / 2, Math.PI / 2, m).map(q => [ROD.d + .030 * Math.cos(q), .030 * Math.sin(q)]), ...range(Math.PI / 2, Math.PI * 1.5, m).map(q => [-ROD.d + .030 * Math.cos(q), .030 * Math.sin(q)])]; const ring = (k, zz) => [...R, R[0]].map(([a, b]) => [ROD.x + b * k * .98, w + a, zz]); g.loft(F.far ? [ring(1, z), ring(1, z + h)] : [ring(.93, z), ring(1, z + .004), ring(1, z + h - .004), ring(.93, z + h)], {flip: true}); g.fill(R, ([a, b]) => [ROD.x + b * .91, w + a, z + h], {step: 9}); g.fill(R, ([a, b]) => [ROD.x + b * .91, w + a, z], {step: 9, flip: true}); }
        const z = STACK.z + STACK.each * STACK.n - .003; g.mat(BRIGHT); if (!F.far) { nut(g, F, [ROD.x, w, z], [0, 0, 1], .010); g.tube(range(0, 1, 10).map(t => [ROD.x, w + .010 * Math.sin(t * TAU), EYE - .008 - .010 * Math.cos(t * TAU)]), .0028, 5); bar(g, [ROD.x, w, z + .010], [ROD.x, w, EYE - .016], .0035, n); } else bar(g, [ROD.x, w, z], [ROD.x, w, EYE], .004, 3);
      });
    }
    p.move('seat', () => { // dished seat of dark wood on two brackets
      const z = RAIL.z + SEAT.r * 2 + .008, N = F.far ? 3 : F.near ? 14 : 7; g.mat(DARK); const top = range(-1, 1, N).map(t => [SEAT.x, .165 * t, z + .034 + .020 * Math.abs(t) ** 1.6 - .010 * (1 - Math.abs(t))]); g.loft(top.map(([x, y, h], i) => { const a = .120 - .018 * (2 * i / N - 1) ** 2; return [[x - a, y, h - .022], [x - a, y, h], [x, y, h - .006], [x + a, y, h], [x + a, y, h - .022], [x, y, h - .028], [x - a, y, h - .022]]; }), {creaseCol: [1, 3, 4], both: true}); for (const i of [0, N]) { const [x, y, h] = top[i]; g.quad([x - .102, y, h - .022], [.204, 0, 0], [0, 0, .022], {step: 9}); g.quad([x - .102, y, h - .022], [.204, 0, 0], [0, 0, .022], {step: 9, back: true}); }
      g.mat(BLACK); for (const d of [-.085, .085]) for (const s of [1, -1]) g.box([SEAT.x + d - .010, s * .086 - .003, RAIL.z + .016], [SEAT.x + d + .010, s * .086 + .003, z + .016], {bevel: F.far ? 0 : .001});
    });
    [['axleA', -.085], ['axleB', .085]].forEach(([k, d]) => p.move(k, () => { const x = SEAT.x + d, z = RAIL.z + SEAT.r + .0005; g.mat(STEEL); turnY(g, x, z, [[0, -.124], [.005, -.124], [.005, .124], [0, .124]], sides(F, 8)); g.mat('store/brass-polished'); for (const s of [1, -1]) turnY(g, x, z, [[.0051, s * .112 - .0085], [SEAT.r - .002, s * .112 - .0085], [SEAT.r, s * .112 - .006], [SEAT.r, s * .112 + .006], [SEAT.r - .002, s * .112 + .0085], [.0051, s * .112 + .0085]], sides(F, 20)); }));
  },
};
void drum;
