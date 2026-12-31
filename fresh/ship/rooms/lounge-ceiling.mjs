// The ceiling of the first-class lounge, its cased beams and its electroliers.
//
// All of it is Olympic, for no picture of Titanic's own lounge is known. H1546 (looking aft) and
// H1547 (looking forward) were solved together and each laid flat on the plaster; every length here
// was read there, metres, to about .03. Heights are over the floor. The fit alone gives the plaster
// 3.33 (+-.05); it is held at 3.454, the 11 ft 4 of the sale of 1935. Working: out/ceilings-4.
//
//   plaster 3.454   over the aisles and over the middle alike
//   soffit  3.34    of every beam: by the medallion in the middle of the port girder, the end of its
//                   sunk panel and its own middle line (+-.015)
//   lip     3.52    where the plaster of the great oval turns up to the trellis
//   field   3.90    inside the oval; the canopy of the electrolier, solved by itself, gives 3.897
// The oval lies under the crown of the roof, which the plan of the boat deck letters "Dome over
// lounge" and a photograph of Olympic's roof shows .44 high.
import {falsely} from '../overhead.mjs';
import {onFrame} from './steel-rooms.mjs';
import {rib as ribOf, asKind, shell, cscroll, leaf, range, dist, TAU, place, mix} from './lounge-kit.mjs';

export const LOW = 3.454, SOFFIT = 3.34, FIELD = 3.90;
// Girders 3.0 and 5.95 from the middle line. The outer one, over the ends of the screens, was drawn at
// 5.6: its medallion lies at 6.01, and the figure has the screens end 5.70 to port and 5.99 to starboard.
export const POST = 3.0, OUTER = 5.95;
// Lines athwart: 13A and 6A are frames. The forward one, 130.3, is midway between two.
export const XA = onFrame(117.95), X1 = onFrame(124.2), X2 = 130.3;
export const POSTS = [[X1, POST], [X2, POST], [X1, -POST], [X2, -POST]];
const AFT = 115.25, FORE = 132.9, CX = 125.26, REACH = .40, ALCOVE = 7.22, BAYY = 7.83;
// The middles of the bays between the screens, by the plan.
export const BAYS = [120.915, 127.479];

// The outlines below are open, written from their outer edge inwards. An open outline shows its face to
// the room only when it is given the other way round (core.mjs mould turns closed ones by itself).
const rib = (g, path, z, outline, closed) => ribOf(g, path, z, [...outline].reverse(), closed);

// --- ornament, drawn on a ceiling: x across, y to its head ------------------------
const FLAT = {X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, 0, 0], flip: false};
const flat = draw => g => g.at(FLAT, () => draw(g));
const loop = (a, b, n = 28) => range(0, TAU, n).map(t => [a * Math.cos(t), b * Math.sin(t)]);
const wire = (g, p, w, y = .012, seg = 5) => g.tube(p.map(([x, z]) => [x, y, z]), w, seg);
const sprig = (g, x, z, h, L, W, bend = 0) => leaf(g, [x, z], h, L, W, {bend, y: .010, lift: .024});
const flower = (g, x, z, r) => g.at(place(x, .006, z, -Math.PI / 2), () => g.turn([[0, -r], [r * .7, -r * .7], [r * .5, 0], [r * .7, r * .7], [0, r]], 6));
// Rococo frame round an oval with a trophy of music in it; 1 broad, .86 high.
function cartouche(g) {
  wire(g, loop(.20, .25), .020, .028, 6); wire(g, loop(.245, .295), .010, .016);
  for (const f of [-1, 1]) {
    const q = h => f > 0 ? h : Math.PI - h;
    cscroll(g, [f * .285, .03], q(1.45), .56, f * 3.2, f * 20, {w: .024, y: .02}); cscroll(g, [f * .19, .33], q(-.55), .40, -f * 5, -f * 34, {w: .020, y: .018}); cscroll(g, [f * .19, -.32], q(.55), .40, f * 5, f * 34, {w: .020, y: .018});
    for (let i = 0; i < 6; i++) sprig(g, f * (.30 + .012 * i), mix(-.18, .22, i / 5), q(.1 + .16 * i), .13, .026, -f * 3);
    sprig(g, f * .27, -.24, q(-.35), .30, .045, f * 4); sprig(g, f * .25, .26, q(.35), .27, .042, -f * 4); sprig(g, f * .10, .37, q(.95), .16, .030, -f * 5); sprig(g, f * .10, -.37, q(-.95), .16, .030, f * 5);
    // Lute and pipes, crossed.
    g.tube([[f * -.09, .018, -.12], [f * .09, .024, .13]], t => .012 + (f > 0 ? .014 * (1 - t) : 0), 6, {caps: true});
  }
  shell(g, 0, .34, .11, {n: 7}); shell(g, 0, -.34, .11, {n: 7, up: -1});
  // Leafage between the frame and the scrolls, close set, and tails that run out along the garland.
  for (const f of [-1, 1]) {
    const q = h => f > 0 ? h : Math.PI - h;
    for (let i = 0; i < 9; i++) { const t = -1.15 + 2.3 * i / 8; sprig(g, f * .255 * Math.cos(t), .305 * Math.sin(t), q(t + .55), .12, .028, -f * 5); }
    for (const e of [-1, 1]) { cscroll(g, [f * .40, e * .10], q(e * .5), .24, f * e * 5, f * e * 48, {w: .015, y: .016}); for (let i = 0; i < 4; i++) sprig(g, f * (.36 + .05 * i), e * (.05 + .03 * i), q(e * (.2 + .3 * i)), .12, .024, -f * e * 4); flower(g, f * .33, e * .16, .024); flower(g, f * .44, e * .05, .020); }
    // Books and leaves of the trophy.
    for (let i = 0; i < 5; i++) sprig(g, f * .03, -.10 + .05 * i, q(.5 - .25 * i), .11, .020, f * 4);
  }
}
// .24 of the garland: two stems that cross, flowers where they part and leaves outwards. Its leaves are
// about .045 to either side of its line, as in both photographs and at the White Swan.
const PIECE = .24;
function garland(g) {
  for (const f of [-1, 1]) wire(g, range(-.5, .5, 12).map(t => [t * PIECE, f * .016 * Math.sin(t * TAU)]), .0042, .008, 4);
  for (const f of [-1, 1]) {
    flower(g, f * .060, 0, .017); flower(g, f * .022, f * .026, .010); flower(g, f * .100, -f * .024, .009);
    for (const [x, h] of [[-.105, .9], [-.060, 1.5], [-.020, .7], [.030, 1.9], [.070, .8], [.110, 1.3]]) sprig(g, x, f * .010, f * h, .040, .0085, f * 6);
  }
}
// Heart-shaped shield, plain in the middle, between two scrolls; its foot hangs over the lip.
function heart(g) {
  const p = range(-1, 1, 28).map(t => { const c = q => Math.cos(q * t * Math.PI); return [.115 * Math.sin(t * Math.PI) ** 3, .100 + .0062 * (13 * c(1) - 5 * c(2) - 2 * c(3) - c(4))]; });
  g.fill(p.slice(0, -1).reverse(), ([x, z]) => [x, .030, z], {step: .1, flip: true}); wire(g, p, .013, .026, 6);
  for (const f of [-1, 1]) {
    const q = h => f > 0 ? h : Math.PI - h;
    cscroll(g, [f * .135, .10], q(1.35), .26, f * 5, f * 42, {w: .014, y: .02}); cscroll(g, [f * .075, -.03], q(-.6), .17, f * 6, f * 60, {w: .011, y: .024});
    for (const [z, h] of [[.02, -.1], [.09, .15], [.16, .5]]) sprig(g, f * .15, z, q(h), .11, .024, f * 4);
  }
  shell(g, 0, -.075, .065, {n: 5, up: -1});
}
// Pair of scrolls with a shell, as on the slope either side of a heart.
function scrolls(g) { for (const f of [-1, 1]) { const q = h => f > 0 ? h : Math.PI - h; cscroll(g, [f * .06, .10], q(1.2), .27, f * 4, f * 44, {w: .015, y: .016}); sprig(g, f * .06, .05, q(.2), .12, .024, f * 4); } shell(g, 0, .05, .09, {n: 6}); }
// Spray at the edge of a field: two stems that sweep in from the garland and meet in a shell, with
// flowers strewn between them; .44 broad, .32 high.
function spray(g) {
  shell(g, 0, .235, .085, {n: 7});
  for (const f of [-1, 1]) {
    const q = h => f > 0 ? h : Math.PI - h, edge = t => [f * (.215 * (1 - t) ** 1.5 + .012), .245 * t ** .8];
    wire(g, range(0, 1, 12).map(edge), .0075, .012);
    for (let i = 1; i < 9; i++) { const [x, z] = edge(i / 9); sprig(g, x, z, q(i % 2 ? .35 + .08 * i : 2.4), .055, .012, -f * 6); if (i % 3 === 0) flower(g, x, z, .013); }
    cscroll(g, [f * .040, .185], q(-1.1), .12, f * 7, f * 70, {w: .008}); cscroll(g, [f * .150, .035], q(-.4), .14, -f * 6, -f * 60, {w: .008});
    for (const [x, z, h] of [[.02, .04, 1.2], [.05, .06, .8], [.09, .03, .9], [.03, .11, 1.0], [.07, .09, .5], [.12, .05, .4]]) { sprig(g, f * x, z, q(h), .050, .010, f * 5); flower(g, f * (x + .012), z + .035, .009); }
  }
  flower(g, 0, .10, .018); flower(g, 0, .165, .014);
}
// Corner of a panel: a square of lattice between two scrolls, its middle at the crossing of the garlands.
function corner(g) {
  for (const f of [-1, 1]) { cscroll(g, [f * .010 + .070 * (f > 0 ? 1 : 0), f < 0 ? .078 : .005], f < 0 ? 0 : Math.PI / 2, .16, f * 4, f * 56, {w: .008}); }
  for (const t of [.02, .05]) { g.tube([[-.03, .008, t], [t, .008, -.03]], .004, 4); g.tube([[t - .05, .008, -.03], [.05, .008, t + .0]], .004, 4); }
  flower(g, .035, .035, .016); sprig(g, .03, .03, Math.PI / 4, .09, .016, 0);
  // Leaves run out both ways along the garland and a scroll closes the square inwards.
  for (const f of [-1, 1]) {
    const m = (a, b) => f > 0 ? [a, b] : [b, a], q = h => f > 0 ? h : Math.PI / 2 - h;
    for (const [a, b, h] of [[.06, .03, .5], [.09, .03, .7], [.12, .02, .4], [.05, -.02, -.4], [.10, -.01, -.3], [.15, .01, .25]]) sprig(g, ...m(a, b), q(h), .060, .013, f * 5);
    flower(g, ...m(.105, .008), .013); flower(g, ...m(.165, .004), .010);
  }
  wire(g, range(0, 1, 10).map(t => [.105 * Math.cos(t * Math.PI / 2) + .01, .105 * Math.sin(t * Math.PI / 2) + .01]), .006, .010);
}
// Basket of flowers in the small ovals; .92 by 1.0.
function posy(g) {
  shell(g, 0, .03, .20, {n: 9, spread: 1.35});
  for (const f of [-1, 1]) { const q = h => f > 0 ? h : Math.PI - h; cscroll(g, [f * .20, -.02], q(.9), .46, f * 4, f * 26, {w: .017}); cscroll(g, [f * .14, -.24], q(.2), .34, -f * 5, -f * 34, {w: .014}); for (let i = 0; i < 6; i++) sprig(g, f * .05, -.05 + .05 * i, q(-1.1 + .42 * i), .22, .032, -f * 3); for (const [x, z] of [[.10, .20], [.18, .10], [.10, -.12], [.22, -.14]]) flower(g, f * x, z, .032); }
  sprig(g, 0, -.10, -Math.PI / 2, .28, .040);
}
// Carving in the sunk panel of a beam, x along it: from its end inwards, and in the middle of a long one.
function tail(g) {
  shell(g, .06, .0, .055, {n: 7}); shell(g, .06, .0, .05, {n: 5, up: -1});
  for (const f of [-1, 1]) { cscroll(g, [.12, f * .035], f * .5, .20, -f * 6, -f * 50, {w: .0075}); cscroll(g, [.24, f * .030], f * -.35, .17, f * 6, f * 56, {w: .0065}); for (let i = 0; i < 5; i++) leaf(g, [.06 + .075 * i, 0], f * (.9 - .08 * i), .085 - .006 * i, .014, {bend: -f * 6, y: .004, lift: .014}); }
  for (let i = 0; i < 4; i++) flower(g, .30 + .045 * i, .012 * (i % 2 ? 1 : -1), .011);
}
function medal(g) {
  g.tube(loop(.135, .078, 28).map(([x, z]) => [x, .010, z]), .009, 6); shell(g, 0, -.02, .07, {n: 7});
  // The second tail is the first turned half round in the plane of the ceiling.
  for (const f of [-1, 1]) { leaf(g, [f * .01, -.02], f > 0 ? -.2 : Math.PI + .2, .09, .016, {bend: f * 6, y: .004, lift: .014}); g.at({X: [f, 0, 0], Y: [0, 1, 0], Z: [0, 0, f], o: [f * .10, 0, 0], flip: false}, () => tail(g)); }
}

// --- electroliers ------------------------------------------------------------------
// A dish of cut panes in ribs that hang from an openwork drum. `a`, `b` half axes at the rim, `n` panes;
// all heights down from the plaster.
// `rib` is how stout the ribs are. A shallow bowl has no second tier under its waist: `flat`.
function dish(g, {a, b, n, drum, rim, waist, foot, top, rib = .0075, flat: low = false}) {
  const E = (k, z, o = 0, m = n * 4) => Array.from({length: m}, (_, i) => { const t = (i + o) / m * TAU; return [a * k * Math.cos(t), b * k * Math.sin(t), -z]; }), at = (t, k, z) => [a * k * Math.cos(t), b * k * Math.sin(t), -z], G = 'loungeGilt', C = 'loungeCrystal';
  // Canopy on the plaster, and the drum of leafage under it.
  g.mat(G); g.loft([[drum + .09, 0], [drum + .10, .012], [drum + .08, .03], [drum + .02, .045], [drum, .05]].map(([k, z]) => E(k, z)), {closeU: true, flip: true});
  for (let i = 0; i < n; i++) { const t = i / n * TAU, u = t + TAU / n / 2; g.tube(range(0, 1, 6).map(s => at(t, drum + .05 * Math.sin(s * Math.PI), mix(.05, rim, s))), .008, 5); g.tube(range(0, 1, 8).map(s => at(t + s * TAU / n, drum + .02, mix(.05, rim, .25 + .38 * Math.sin(s * Math.PI)))), .006, 4); g.tube(range(0, 1, 6).map(s => at(u, drum + .02 + .04 * Math.sin(s * Math.PI), mix(.05, rim, s))), t => .005 + .006 * Math.sin(t * Math.PI), 4); }
  // Panes: a scalloped edge at the rim, full towards the waist.
  const side = range(0, 1, 7).map(s => { const q = s * Math.PI / 2; return {k: mix(waist, 1, Math.cos(q) ** .8), z: mix(rim, foot, Math.sin(q))}; }), ring = (k, z, r) => g.tube([...E(k, z), E(k, z)[0]], r, 6);
  const knob = () => g.at(place(0, 0, -top), () => g.turn([[0, 0], [.012, .010], [.020, .028], [.010, .045], [.026, .055], [0, .062]], 9));
  if (low) { // H1547, far bay: one curve from the rim to a knob
    const bowl = range(0, 1, 9).map(s => { const q = s * Math.PI / 2; return {k: Math.max(.004, Math.cos(q) ** .7), z: mix(rim, foot, Math.sin(q))}; });
    g.mat(C); g.loft(bowl.map(({k, z}, j) => E(k, z).map(([x, y, h], i) => { const s = Math.sin((i % 4) / 4 * Math.PI); return [x * (1 + .03 * s), y * (1 + .03 * s), h + (j ? 0 : .022 * s)]; })), {closeU: true, both: true});
    g.mat(G); for (let i = 0; i < n; i++) { const t = i / n * TAU; g.tube(bowl.slice(0, -1).map(({k, z}) => at(t, k + .012, z)), rib, 5); g.at(place(...at(t, 1.0, rim - .02)), () => g.turn([[0, -.02], [.010, -.010], [.006, .008], [0, .030]], 6)); }
    knob(); return;
  }
  g.mat(C); g.loft(side.map(({k, z}, j) => E(k, z).map(([x, y, h], i) => { const c = (i % 4) / 4 * Math.PI, s = Math.sin(c); return [x * (1 + .035 * s), y * (1 + .035 * s), h + (j ? 0 : .045 * s)]; })), {closeU: true, both: true});
  const W = [{k: waist, z: foot}, {k: waist * .82, z: mix(foot, top, .30)}, {k: waist * .52, z: mix(foot, top, .55)}, {k: waist * .36, z: mix(foot, top, .62)}];
  g.loft(W.map(({k, z}) => E(k, z)), {closeU: true, both: true}); g.loft([{k: waist * .36, z: mix(foot, top, .62)}, {k: waist * .33, z: mix(foot, top, .80)}, {k: waist * .20, z: mix(foot, top, .93)}, {k: .004, z: mix(foot, top, .97)}].map(({k, z}) => E(k, z)), {closeU: true, both: true});
  g.mat(G); for (let i = 0; i < n; i++) { const t = i / n * TAU; g.tube([...side.map(({k, z}) => at(t, k + .008, z)), ...W.slice(1).map(({k, z}) => at(t, k, z + .004))], rib, 5); g.at(place(...at(t, 1.0, rim - .035)), () => g.turn([[0, -.03], [.012, -.015], [.008, .01], [.014, .025], [0, .045]], 6)); }
  ring(waist, foot, .012); ring(waist * .36, mix(foot, top, .62), .009); knob();
}
// H1546: canopy .55 by .30 half, sixteen bells on an oval of 1.20 by .62 at 3.42, waist .55 by .30 at 3.31,
// the lowest glass at 3.09. The dish between them by the electrolier that hangs in Cutlers' Hall today.
function electrolier(g) {
  const A = 1.20, B = .617, Z = FIELD - 3.42, at = (t, k, z) => [A * k * Math.cos(t), B * k * Math.sin(t), -z];
  // Eight broad panes: the front one fills 43 degrees of the rim in H1546.
  dish(g, {a: 1.02, b: .53, n: 8, drum: .47, rim: .40, waist: .54, foot: .59, top: .84, rib: .015});
  // The drum: a moulded canopy, swags below it, fluted glass behind them, and hoops of leafage that
  // dip from rib to rib along the rim of the panes.
  const oval = (a, b, z, m = 64, w = 0) => Array.from({length: m}, (_, i) => { const t = i / m * TAU, q = 1 + (i % 2 ? w : -w); return [a * q * Math.cos(t), b * q * Math.sin(t), -z]; });
  g.mat('loungeGilt'); g.loft([[.555, .300, 0], [.565, .310, .015], [.555, .300, .035], [.520, .275, .055], [.500, .262, .085], [.470, .240, .095], [.460, .232, .11]].map(([a, b, z]) => oval(a, b, z)), {closeU: true, flip: true});
  g.mat('loungeCrystal'); g.loft([.10, .22, .34, .42].map(z => oval(.43, .215, z, 64, .035)), {closeU: true, flip: true});
  g.mat('loungeGilt');
  const on = (t, a, b, z) => [a * Math.cos(t), b * Math.sin(t), -z];
  for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; g.tube(range(0, 1, 8).map(s => on(t + s * TAU / 16, .50, .262, .09 + .075 * Math.sin(s * Math.PI))), .011, 5); if (i % 2 === 0) g.tube(range(0, 1, 7).map(s => on(t, .49 + .05 * Math.sin(s * Math.PI), .255 + .03 * Math.sin(s * Math.PI), mix(.06, .38, s))), s => .012 + .012 * Math.sin(s * Math.PI * 2) ** 2, 6); }
  for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.tube(range(0, 1, 12).map(s => on(t + s * TAU / 8, .96 - .10 * Math.sin(s * Math.PI), .50 - .05 * Math.sin(s * Math.PI), .27 + .13 * Math.sin(s * Math.PI))), .013, 5); g.at(place(...on(t, .97, .505, .27)), () => g.turn([[0, -.05], [.022, -.03], [.034, 0], [.018, .03], [.026, .05], [0, .10]], 7)); }
  const N = 16, T = i => (i + .5) / N * TAU;
  for (let i = 0; i < N; i++) {
    const t = T(i); g.mat('loungeGilt');
    g.tube(range(0, 1, 9).map(s => at(t, mix(.83, 1, s), mix(.42, Z - .10, s) - .10 * Math.sin(s * Math.PI))), .009, 5);
    g.at(place(...at(t, 1, Z - .10)), () => { g.turn([[0, -.03], [.045, -.022], [.030, .0], [.016, .02], [.010, .05], [0, .06]], 10); for (const f of [-1, 1]) g.tube(range(0, 1, 6).map(s => [f * (.02 + .03 * Math.sin(s * Math.PI)), 0, .02 + .07 * s]), .005, 4); g.mat('loungeCrystal'); g.turn([[.036, -.022], [.056, -.06], [.060, -.10], [.050, -.145], [.030, -.165]].reverse(), 12); g.mat('loungeFlame'); g.turn([[0, -.125], [.018, -.105], [.020, -.08], [.010, -.045], [0, -.04]], 8); g.mat('loungeGilt'); g.at(place(0, 0, -.165), () => g.turn([[0, -.020], [.010, -.010], [.030, 0], [0, .004]], 8)); });
    // Festoon of cut beads from bell to bell.
    g.mat('loungeCrystal'); const u = T(i + 1); for (const s of range(0, 1, 9).slice(1, -1)) { const p = at(mix(t, u, s), 1, Z - .10 + .075 * Math.sin(s * Math.PI)); g.at(place(...p), () => g.turn([[0, -.013], [.013, 0], [0, .013]], 6)); }
  }
  for (const [x, y] of [[.5, 0], [-.5, 0], [0, .25], [0, -.25]]) g.lamp([x, y, -.62], [1, .76, .50], 7, .25);
}
export function lampKinds(s, OLY) {
  const lot = 'Sale of Olympic, 1935, lots 378 to 380: one massive oval electrolier with a border of sixteen lights, four oval ones and eight round ones to match it; ', k = (id, label, draw, material, evidence) => s.kind('lounge/' + id, {material, evidence, ...OLY, label}, g => { g.step = .25; draw(g); });
  k('oval-lamp', 'Oval electrolier of a bay', g => dish(g, {a: .40, b: .26, n: 10, drum: .30, rim: .20, waist: .42, foot: .40, top: .50}), 'loungeGilt', lot + 'two of the round ones survive in England (found/survivors, ro_lounge__lights)');
  k('round-lamp', 'Round electrolier', g => dish(g, {a: .25, b: .25, n: 8, drum: .32, rim: .11, waist: .42, foot: .30, top: .355, rib: .006, flat: true}), 'loungeGilt', lot + 'two of the round ones survive in England (found/survivors, ro_lounge__lights)');
  const P = 'H1546 and H1547 for place and size; the cast oval at the White Swan, Alnwick, for the carving', c = (id, label, draw) => k(id, label, flat(draw), 'loungeParcel', P), O = 'H1546 and H1547; column head at the White Swan, Alnwick';
  c('garland', 'Piece of a ceiling garland', garland); c('cartouche', 'Cartouche with a trophy of music', cartouche); c('spray', 'Spray of a ceiling panel', spray); c('panel-corner', 'Corner of a ceiling panel', corner); c('posy', 'Flowers in the small oval', posy);
  k('heart', 'Shield on the trellis', asKind(heart), 'loungeParcel', P); k('slope-scrolls', 'Scrolls on the trellis', asKind(scrolls), 'loungeParcel', P);
  k('beam-tail', 'Carving at the end of a beam', flat(tail), 'loungeOak', O); k('beam-medal', 'Medallion of a beam', flat(medal), 'loungeOak', O);
}
// Where they hang: the plan and the count of the sale. H1546 and H1547 show the great one and prove
// that none hangs in the long fields of the aisles.
export const LAMPS = [
  ...BAYS.flatMap(x => [-1, 1].map(k => ({kind: 'oval-lamp', x, y: k * BAYY, w: 12}))),
  ...[[AFT + 1.27, 4.48], [131.69, 4.48], [AFT + 1.27, ALCOVE], [131.69, ALCOVE]].flatMap(([x, y]) => [-1, 1].map(k => ({kind: 'round-lamp', x, y: k * y, w: 8}))),
];
export function lamps(g) { for (const l of LAMPS) { g.put('lounge/' + l.kind, l.x, l.y, LOW, 0); g.lamp([l.x, l.y, LOW - (l.kind === 'round-lamp' ? .24 : .36)], [1, .74, .46], l.w, .2); } }
export const great = (g, draw = electrolier) => g.at(place(CX, 0, FIELD), () => draw(g));

// --- plaster -----------------------------------------------------------------------
// A panel's border from its rim inwards: bright rim, a hollow, two fine lines, then the garland.
const RIM = [[-.040, 0], [-.040, .012], [-.018, .034], [.014, .036], [.032, .022], [.042, .012], [.085, .004], [.126, .010], [.134, .016], [.143, .009], [.151, .016], [.160, .010], [.163, 0]];
const GARLAND = .175, LEAVES = .092;
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], arc = (c, d, a, b, n = 56, from = 0, to = TAU) => range(from, to, n).map(t => [c + a * Math.cos(t), d + b * Math.sin(t)]);
// Sets the garland down along a closed line, broken at its corners, each stretch in whole pieces.
function wreathe(g, p, z) {
  const n = p.length, dir = i => { const a = p[(i + n) % n], b = p[(i + 1) % n]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, bend = i => { const d = dir(i) - dir(i - 1 + n); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  let first = 0; while (first < n && bend(first) < .6) first++; if (first === n) first = 0;
  const runs = []; for (let i = 0; i < n; i++) { const k = (first + i) % n; if (!i || bend(k) >= .6) runs.push([p[k]]); runs.at(-1).push(p[(k + 1) % n]); }
  for (const r of runs) {
    const far = [0]; for (let i = 1; i < r.length; i++) far.push(far[i - 1] + dist(r[i - 1], r[i]));
    const l = far.at(-1), m = Math.max(1, Math.round(l / PIECE)), at = s => { let i = 1; while (i < far.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / ((far[i] - far[i - 1]) || 1); return [mix(r[i - 1][0], r[i][0], t), mix(r[i - 1][1], r[i][1], t)]; };
    if (l < .08) continue;
    for (let j = 0; j < m; j++) { const a = at(j / m * l), b = at((j + 1) / m * l); g.put('lounge/garland', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, Math.atan2(b[1] - a[1], b[0] - a[0]), {scale: [dist(a, b) / PIECE, 1, 1]}); }
  }
}
function bordered(g, x0, x1, y0, y1, {middle = false} = {}) {
  g.mat('loungePlaster'); rib(g, rect(x0, x1, y0, y1), LOW, RIM, true);
  const m = GARLAND + LEAVES / 2; wreathe(g, rect(x0 + m, x1 - m, y0 + m, y1 - m), LOW); [[x0 + m, y0 + m, 0], [x1 - m, y0 + m, 1], [x1 - m, y1 - m, 2], [x0 + m, y1 - m, 3]].forEach(([x, y, t]) => g.put('lounge/panel-corner', x, y, LOW, t * Math.PI / 2));
  if (middle) { const x = (x0 + x1) / 2; g.put('lounge/spray', x, y0 + m, LOW, 0); g.put('lounge/spray', x, y1 - m, LOW, Math.PI); }
}
// The middle field. Its after edge follows the hollow of the bookcase. Two borders, port and starboard,
// each go round the great oval and the small ones; k is how far a line lies inside the rim.
const A = 3.31, B = 2.04, HALF = 2.45, END = 4.42, SMALL = {u: 3.90, a: .54, b: .59}, SAG = y => 3.5 - Math.sqrt(3.5 ** 2 - y * y);
export const HOLLOW = y => CX - END + SAG(y);
function side(k) {
  const a = A + k, b = B + k, uc = 3.95, rx = 1.078 + k, ry = .85 + k, v = HALF - k;
  const O = u => b * Math.sqrt(Math.max(0, 1 - (u / a) ** 2)), R = u => ry * Math.sqrt(Math.max(0, 1 - ((u - uc) / rx) ** 2));
  let cusp = 2.4; while (O(cusp) > R(cusp)) cusp += .002;
  const quarter = [...range(0, 1, 22).map(t => { const u = cusp * Math.sin(t * Math.PI / 2) / 1; return [u, O(u)]; }), ...range(cusp, uc, 8).slice(1).map(u => [u, R(u)])];
  const back = [...quarter].reverse().map(([u, w]) => [-u, w]), end = y => -(END - k) + SAG(y);
  // To port, against the sun as seen from above, so that the field lies to the left.
  return [[end(ry), ry], ...back, ...quarter.slice(1), [END - k, ry], [END - k, v], ...range(v, ry, 8).slice(0, -1).map(y => [end(y), y])].map(([u, w]) => [CX + u, w]);
}
const other = p => p.map(([x, y]) => [x, -y]).reverse();
function dome(g) {
  const N = 96, ring = (a, b, z) => Array.from({length: N}, (_, i) => { const t = -i / N * TAU; return [CX + a * Math.cos(t), b * Math.sin(t), z]; }), loft = L => g.loft(L.map(l => ring(...l)), {closeU: true}), line = (a, b, z, r) => g.tube([...ring(a, b, z), ring(a, b, z)[0]], r, 6);
  g.mat('loungePlaster');
  loft([[A - .04, B - .04, LOW], [A - .20, B - .17, LOW + .006], [2.85, 1.68, LOW + .022], [2.68, 1.54, LOW + .046], [2.62, 1.49, 3.505], [2.60, 1.472, 3.512], [2.588, 1.458, 3.530]]);
  line(2.625, 1.492, 3.503, .011); line(2.596, 1.466, 3.518, .013);
  g.mat('loungeSunk'); loft([[2.588, 1.458, 3.530], [2.572, 1.415, 3.62], [2.552, 1.358, 3.72], [2.535, 1.315, 3.800]]);
  g.mat('loungePlaster'); loft([[2.535, 1.315, 3.800], [2.515, 1.292, 3.790], [2.485, 1.255, 3.797], [2.462, 1.222, 3.822], [2.450, 1.195, 3.858], [2.438, 1.172, 3.866], [2.430, 1.160, 3.886], [2.418, 1.146, 3.888], [2.412, 1.140, FIELD]]);
  g.fill(arc(CX, 0, 2.415, 1.143, 64).slice(0, -1), ([x, y]) => [x, y, FIELD], {flip: true, step: .4});
  wreathe(g, arc(CX, 0, 2.365, 1.095, 72).slice(0, -1), FIELD);
  // Trellis on the slope, a stud at every crossing. Four shields break it, at the ends and the sides.
  const at = (t, s, o = .010) => [CX + (mix(2.588, 2.535, s) - o) * Math.cos(t), (mix(1.458, 1.315, s) - o) * Math.sin(t), mix(3.535, 3.796, s)];
  const far = [0], M = 720; for (let i = 1; i <= M; i++) far.push(far[i - 1] + dist(at((i - 1) / M * TAU, .5), at(i / M * TAU, .5)));
  const turnAt = l => { const L = (l % far[M] + far[M]) % far[M]; let i = 1; while (far[i] < L) i++; return (i - 1 + (L - far[i - 1]) / (far[i] - far[i - 1])) / M * TAU; }, n = 2 * Math.round(far[M] / .19), P = far[M] / n;
  const breaks = [0, .25, .5, .75].map(q => q * far[M]), free = l => breaks.every(b => Math.min(Math.abs(l - b), far[M] - Math.abs(l - b)) > .30);
  g.mat('loungePlaster');
  for (let i = 0; i < n; i++) {
    const l = i * P; if (!free(l)) continue;
    for (const e of [-1, 1]) g.tube(range(0, 3, 3).map(j => at(turnAt(l + e * j * P / 2), j / 3)), .006, 4);
    for (let j = 0; j < 4; j++) if (j < 3 || free(l + P / 2)) { const t = turnAt(l + (j % 2 ? P / 2 : 0)), p = at(t, (j + .25) / 3.6, .012); g.at(place(...p), () => g.turn([[0, -.017], [.016, -.008], [.019, 0], [.016, .008], [0, .017]], 6)); }
  }
  for (const q of [0, 1, 2, 3]) {
    const t = q * TAU / 4, [x, y, z] = at(t, .08, .012), turn = t + Math.PI; g.put('lounge/heart', x, y, z, turn);
    for (const e of [-1, 1]) { const u = turnAt(breaks[q] + e * .235), p = at(u, .05, .012), nx = Math.cos(u) / 2.56, ny = Math.sin(u) / 1.39; g.put('lounge/slope-scrolls', ...p, Math.atan2(-ny, -nx)); }
    g.put('lounge/spray', CX + 2.36 * Math.cos(t), 1.09 * Math.sin(t), FIELD, t + Math.PI / 2, {scale: [1.45, 1.35, 1]});
  }
}
export function ceilings(g, r) {
  g.mat('loungePlaster');
  const lay = (p, holes) => g.fill(p, ([x, y]) => [x, y, LOW], {flip: true, step: .4, ...(holes && {holes})});
  // One level all over, but for the great oval.
  const X = [CX - A - .06, CX + A + .06], Y = B + .06;
  // The casing of the third funnel stands into the after end: no ceiling within it.
  const well = 120.10, side_ = 2.95;
  lay(rect(well, X[0], -OUTER, OUTER)); for (const k of [-1, 1]) lay(rect(AFT - .05, well, ...[k * side_, k * OUTER].sort((a, b) => a - b)));
  lay(rect(X[1], FORE + .03, -OUTER, OUTER)); for (const k of [-1, 1]) {
    lay(rect(...X, ...[k * Y, k * OUTER].sort((a, b) => a - b)));
    const o = r.ring.filter(([, y]) => y * k > 8); lay([...o, [k > 0 ? AFT - .04 : FORE + .028, k * OUTER], [k > 0 ? FORE + .028 : AFT - .04, k * OUTER]]);
    lay([[X[1], 0], [X[1], k * Y], [X[0], k * Y], [X[0], 0], ...range(Math.PI, 0, 48).map(t => [CX + (A - .04) * Math.cos(t), k * (B - .04) * Math.sin(t)])]);
  }
  dome(g);
  for (const turn of [p => p, other]) {
    g.mat('loungePlaster'); rib(g, turn(side(0)), LOW, RIM, true); wreathe(g, turn(side(GARLAND + LEAVES / 2)), LOW);
  }
  for (const e of [-1, 1]) {
    const x = CX + e * SMALL.u; g.mat('loungePlaster'); rib(g, arc(x, 0, SMALL.a, SMALL.b, 44).slice(0, -1), LOW, RIM.slice(0, 7).map(([o, d]) => [o, d * .9]), true);
    g.put('lounge/posy', x, 0, LOW, e * -Math.PI / 2, {scale: [1.0, .92, 1]}); g.put('lounge/cartouche', CX, e * 2.08, LOW, e > 0 ? 0 : Math.PI, {scale: [1.5, .98, 1]});
  }
  // Aisles: a short panel beside the after post, a long one to either side of it, and no beam between them.
  for (const k of [-1, 1]) {
    const y = [k * 3.67, k * 5.33].sort((a, b) => a - b);
    bordered(g, X1 - .80, X1 + .80, ...y); bordered(g, X1 + 1.08, X2 - .61, ...y, {middle: true}); bordered(g, XA + .74, X1 - 1.08, ...y, {middle: true});
    // Beyond the beams, by the walls: the same border, by H1547 forward to port. The others repeat it.
    bordered(g, X2 + .61, FORE - .40, ...y); bordered(g, AFT + .40, XA - .61, ...y);
    // Bays: the border read in H1546 at the after corner of the forward port bay, and seen whole in the
    // mirror of H1547, cut corners and all; in it the oval, whose cast is at the White Swan. The size of
    // the oval is by its garland, taken to be that of the aisles.
    BAYS.forEach((x, i) => {
      const line = a => k > 0 ? bayLine(WALLS[i], a) : other(bayLine(WALLS[i], a));
      g.mat('loungePlaster'); rib(g, line(BAYRIM), LOW, RIM, true); wreathe(g, line(BAYRIM + GARLAND + LEAVES / 2), LOW); bay(g, x, k * BAYY, k);
    });
    // Corners of the room, which no picture shows: the same border at the same distances. Inferred.
    const e = CROWNED + BAYRIM, v = [k * (OUTER + REACH + BAYRIM), k * (8.34 - e)].sort((a, b) => a - b);
    bordered(g, 115.21 + e, 117.90 - e, ...v); bordered(g, 130.25 + e, 132.928 - e, ...v);
  }
  bordered(g, X2 + .61, FORE - .40, -HALF, HALF, {middle: false});
}
// A line round a bay to port, `a` inside the edge of its plaster: that edge lies on the case of the outer
// girder and on the crown of the panelling, which stands .245 before the wall. Faces of the screens, then
// where the cut corners begin and end (Titanic's plan).
const CROWNED = .245, BAYRIM = .33, WALLS = [[118.0, 118.205, 119.455, 122.375, 123.625, 123.95], [124.25, 124.893, 126.013, 128.944, 130.064, 130.15]];
function bayLine([s0, c0, w0, w1, c1, s1], a) {
  const d = CROWNED + a, low = OUTER + REACH + a, Y0 = 8.34, Y1 = 9.56;
  const half = (s, c, w, e) => { // e: 1 at the after side, where the room lies forward
    const L = Math.hypot(w - c, Y1 - Y0), u = [(w - c) / L, (Y1 - Y0) / L], p = [c + e * Math.abs(u[1]) * d, Y0 - Math.abs(u[0]) * d], X = y => p[0] + (y - p[1]) * u[0] / u[1], x = s + e * d, j = X(Y0 - d);
    return [...((j - x) * e > .01 ? [[x, Y0 - d], [j, Y0 - d]] : [[x, p[1] + (x - p[0]) * u[1] / u[0]]]), [X(Y1 - d), Y1 - d]];
  };
  return [[s0 + d, low], [s1 - d, low], ...half(s1, c1, w1, -1), ...half(s0, c0, w0, 1).reverse()];
}
function bay(g, x, y, k) {
  const line = [[-.012, 0], [-.008, .010], [.008, .010], [.012, 0]], el = (a, b) => arc(x, y, a, b, 56).slice(0, -1);
  g.mat('loungePlaster'); rib(g, el(1.30, .873), LOW, line, true); rib(g, el(1.135, .725), LOW, [[-.035, 0], [-.025, .014], [-.010, .010], [.004, .018], [.020, .008], [.030, 0]], true); rib(g, el(.955, .60), LOW, line.map(([o, d]) => [o * .6, d * .6]), true);
  wreathe(g, el(1.225, .80), LOW);
  for (const e of [-1, 1]) { g.put('lounge/cartouche', x, y + e * .83, LOW, e > 0 ? 0 : Math.PI, {scale: [.80, .86, 1]}); g.put('lounge/spray', x + e * .97, y, LOW, e * Math.PI / 2, {scale: [1.3, 1, 1]}); }
}

// --- beams ------------------------------------------------------------------------
// Half a beam's case, from its edge on the plaster to its middle line: fillets, a great hollow, steps,
// and a sunk panel along the soffit. By the column head at the White Swan; reach .40 and depth .114 by H1546.
const D = LOW - SOFFIT;
const CASE = [[0, 0], [0, .010], [.014, .013], [.027, .013], [.032, .022], [.047, .027], [.060, .030], [.090, .032], [.130, .039], [.165, .051], [.188, .070], [.194, .084], [.207, .087], [.212, .097], [.228, .100], [.236, D], [.272, D], [.280, D - .007], [.292, D - .007], [.297, D - .015], [REACH, D - .015]];
const PANEL = .103, STOP = .545;
export function beams(g) {
  g.mat('loungeOak'); g.step = .4;
  // Each field of plaster has the half cases of the beams round it, mitred in its corners, so two
  // fields make a beam between them and what crosses is mitred as it is at the White Swan.
  // Travel is with the sun seen from above: the plaster lies to the right, the wood to the left.
  const round = (p, closed) => rib(g, p.map(([x, y]) => [x, y]), LOW, CASE, closed), R = REACH;
  const cw = (x0, x1, y0, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
  for (const k of [-1, 1]) {
    const y = [k * (POST + R), k * (OUTER - R)].sort((a, b) => a - b), out = p => k > 0 ? p : p.map(([x, v]) => [x, -v]).reverse(), a = POST + R, b = OUTER - R, c = OUTER + R;
    round(cw(XA + R, X2 - R, ...y), true);
    round(out([[FORE, a], [X2 + R, a], [X2 + R, b], [FORE, b]]), false);
    round(out([[AFT, b], [XA - R, b], [XA - R, a], [AFT, a]]), false);
    // Outer side of the outer girder, over the bays.
    round(out([[FORE, c], [AFT, c]]), false);
  }
  const m = POST - R; round([[HOLLOW(m), m], [X2 - R, m], [X2 - R, -m], [HOLLOW(m), -m]], false); round([[FORE, -m], [X2 + R, -m], [X2 + R, m], [FORE, m]], false);
  // Where they meet the soffit is plain: the sunk panels stop .545 from the crossing.
  const h = PANEL + .004, S = SOFFIT, plate = (x0, x1, y0, y1) => g.box([x0, y0, S], [x1, y1, S + .03], {skip: '+z', step: .5});
  const arm = (p, q, {a = true, b = true} = {}) => {
    const l = dist(p, q), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], t = Math.atan2(e[1], e[0]), n = [Math.abs(e[1]), Math.abs(e[0])], at = s => [p[0] + e[0] * s, p[1] + e[1] * s], z = S + .015;
    for (const [on, s0, s1, w, d] of [[a, 0, STOP, STOP, 0], [b, l - STOP, l, l - STOP, Math.PI]]) if (on) {
      const [u, v] = [at(s0), at(s1)]; g.mat('loungeOak'); plate(Math.min(u[0], v[0]) - n[0] * h, Math.max(u[0], v[0]) + n[0] * h, Math.min(u[1], v[1]) - n[1] * h, Math.max(u[1], v[1]) + n[1] * h);
      if (l > 1.6) g.put('lounge/beam-tail', ...at(w), z, t + d);
    }
    if (l > 3.5) g.put('lounge/beam-medal', ...at(l / 2), z, t);
  };
  for (const k of [-1, 1]) {
    arm([121.95, k * POST], [X1, k * POST], {a: false}); arm([X1, k * POST], [X2, k * POST]); arm([X2, k * POST], [FORE, k * POST], {b: false});
    arm([AFT, k * OUTER], [XA, k * OUTER], {a: false}); arm([XA, k * OUTER], [X1, k * OUTER]); arm([X1, k * OUTER], [X2, k * OUTER]); arm([X2, k * OUTER], [FORE, k * OUTER], {b: false});
    arm([XA, k * POST], [XA, k * OUTER]); arm([X2, k * POST], [X2, k * OUTER]);
  }
  arm([X2, -POST], [X2, POST]);
  // Over the bookcase no beam: the plaster ends against a narrow moulding that follows its hollow.
  g.mat('loungeOak'); const p = range(-m, m, 24).map(y => [HOLLOW(y) - .06, y]);
  rib(g, p, LOW, [[0, 0], [0, .014], [.018, .020], [.026, .034], [.052, .050], [.060, .074], [.074, .080], [.080, D], [.30, D]], false);
  falsely('beams athwart the lounge', 'H1546 and H1547 show a cased beam at 117.95 and at 130.3 whose soffit is 3.34 over the floor. The beams of the roof end at 3.525, above the plaster, so nothing of steel lies in these cases', {d: 'A', xs: [XA, X2]});
}
