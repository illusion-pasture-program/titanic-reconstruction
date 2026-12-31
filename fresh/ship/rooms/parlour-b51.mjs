// The parlour B-51 after the one photograph of it, st0283. That print bears no number: H1732,
// which was written here before, is the second print of the oak room B-59 (board #2728).
//
// SCALE. The camera of crew/photos/b51.json left the scale open by 3 per cent down and 6 up.
// The steel closes it: the print has a cased beam at x 154.55 with its under side at 2.50; a
// beam of A lies at 154.53, and cased it ends 2.445 over this floor. So all that was read is
// .978 of the reading. By the same factor the middle of the fire, read 2.575 from the ship's
// side, comes to 2.518; the plan, which was not asked, has 2.537. The ceiling, read "about 2.6",
// comes to 2.54, and the five rooms solved together (out/suites-b/joint.txt) have 2.53.
// Against it: the sill, 1.22 here and so 1.19, is 1.259 by H1731 from the promenade.
//
// Seen: the forward wall and the forward end of the outboard wall. The other walls follow the
// same rule of panels and are inferred.
import {place, mix} from '../core.mjs';
import {PI, range, face, sheet, rect, arched, oval, frame, strip, free, SKIRT, window, casing, door, curtain, plate, leafAt, BOLD} from './restaurant-lib.mjs';
import {run, across, upright, piece} from '../trades/suite-kit.mjs';
import {roundel} from '../pictures.mjs';

export const PRINT = 'H&W, st0283, no number on the print: Titanic’s parlour B-51', SCALE = .978;
const W = 'store/enamel-white', K = v => v * SCALE;
export const B51 = {flat: 2.530, foot: K(.83), head: K(2.36), line: K(2.44), cap: K(.69), shelf: K(1.31), glass: K(1.81), beam: K(.20), window: 155.521 - K(.675)};

// The table and her chairs as they stood for the photographer, not as the plan has them, a metre
// farther to port. Table: its edge at (153.99, -6.50) and (153.32, -6.86), .64 its half breadth.
// Seen of the six shield chairs of the plan: one each side of the fire, one abaft the table, and
// none on its forward or starboard side. The other three were out of sight: places inferred.
const TABLE = [153.46, -6.31];
export const CHAIRS = [[155.10, -8.73, PI], [155.10, -6.33, PI], [152.42, -6.48, 0], [153.46, -5.25, -PI / 2], [150.98, -8.55, 0], [150.98, -5.95, 0]];
export const placed = items => items.filter(i => i.kind !== 'shieldChair').map(i => i.kind === 'parlourTable' ? {...i, x: TABLE[0], y: TABLE[1]} : i);

// Shares of the forward wall, from the ship's side: read .04 to .82, .88 to 1.64, then the panel
// of the fire. Inboard of it only the first is seen in part; it is given the same breadth.
const FORE = c => { const a = [[.04, .82], [.88, 1.64]].map(q => q.map(K)), e = a[1][1] + K(.055); return [...a, [e, 2 * c - e], [2 * c - a[1][1], 2 * c - a[1][0]]]; };
const share = (a, b) => { const n = Math.max(1, Math.round((b - a) / .80)), q = (b - a + .055) / n; return range(0, n - 1, Math.max(1, n - 1)).slice(0, n).map(i => [a + i * q, a + (i + 1) * q - .055]); };

// A bold outer moulding and a fine line .05 inside it.
function panel(g, a, b, z0 = B51.foot, z1 = B51.head) {
  g.mat(W); frame(g, rect(a, z0, b, z1), .001, BOLD.map(([u, v]) => [u, v * 1.15]));
  if (b - a > .3) frame(g, rect(a + .085, z0 + .085, b - .085, z1 - .085), .001, [[0, 0], [-.003, .005], [-.008, .005], [-.011, 0]]);
}
// Cap of the dado, a rounded one under a flat band, with a thin line below; no panels under it.
const CAP = [[0, -.040], [.006, -.036], [.012, -.026], [.022, -.020], [.028, -.010], [.026, 0], [.014, .006], [0, .008]], LINE = [[0, -.004], [.005, -.003], [.005, .003], [0, .004]];

export function walls(g, w, H) {
  const l = w.l, fore = w.i === 1, out = w.i === 0; g.mat(W); sheet(g, l, H - .005, w.ops);
  for (const [a, b] of free(l, w.ops, 0, .085)) strip(g, a, b, 0, SKIRT);
  const arches = out ? w.ops.filter(o => o.type === 'window').map(o => { const m = (o.a + o.b) / 2, r = Math.min(m, l - m, .665) - .05; return {o, m, a: m - r, b: m + r, lo: 0, hi: 9}; }) : [];
  for (const [a, b] of free(l, [...w.ops, ...arches], B51.cap, .06)) { strip(g, a, b, B51.cap, CAP); strip(g, a, b, K(.62), LINE); }
  strip(g, 0, l, B51.line, [[0, -.006], [.007, -.003], [.007, .003], [0, .006]]);
  if (fore) { for (const [a, b] of FORE(MID(w))) panel(g, a, b); const e = 2 * MID(w) - K(.88) + .055; if (l - .04 - e > .2) panel(g, e, l - .04); }
  else for (const [a, b] of free(l, [...w.ops, ...arches], [B51.foot, B51.head], .10)) if (b - a > .2) for (const [p, q] of share(a + .04, b - .04)) panel(g, p, q);
  for (const o of w.ops.filter(o => o.type === 'door')) { g.mat('restLozRed'); g.quad([o.a, -.07, .003], [o.b - o.a, 0, 0], [0, .09, 0]); g.mat(W); casing(g, o, 0, .08, .024); door(g, o, {wood: W, trimMat: W, leaves: 1, panels: 2, light: false}); strip(g, o.a - .10, o.b + .10, o.hi + .09, [[0, 0], [.02, .008], [.045, .028], [.05, .04], [0, .045]]); }
  for (const q of arches) light(g, q);
  // The cornice of the forward wall has the face of a cased beam: upright flutes over a slope.
  // It stops square in the corner. On the ship's side a plain slope; so on the inner wall, inferred.
  g.mat(W);
  if (w.i % 2) { strip(g, 0, l, 0, [[0, 2.430], [.020, 2.436], [.028, 2.452], [.028, B51.flutes[0]]]); run(g, 'dentil', [[l, 0, 0], [0, 0, 0]], [.028, B51.flutes[0]], [.029, B51.flutes[1]], {long: .83}); g.mat(W); strip(g, 0, l, 0, [[.028, B51.flutes[1]], [.040, 2.518], [.044, H]]); }
  else strip(g, 0, l, 0, [[0, 2.452], [.008, 2.456], [.034, 2.500], [.040, 2.518], [.040, H]]);
}
B51.flutes = [K(2.53), K(2.57)];
const MID = w => Math.abs(-7.457 - w.p[1]);                                  // middle of the fire by the plan

// A window: low arch on two small pilasters, a box pelmet of wood, two short curtains drawn back
// low down so that they part as an A, a sunk panel under the sill. The field of the arch had
// carving, of which only curved stems can be read: a maker's piece, left out.
function light(g, {o, m, a, b}) {
  const z = K(2.17), top = K(2.37), p = .055, r = (b - a) / 2 - p / 2;
  g.mat(W); window(g, o, {d: .048, wood: W, cols: 1, rows: 2, bar: .03, thick: .024}); casing(g, {...o, hi: K(2.05)}, 0, .05, .014);
  for (const x of [a, b - p]) { g.box([x, 0, .115], [x + p, .012, z - .03], {bevel: .002, skip: '-y-z', step: .5}); g.box([x - .006, 0, z - .03], [x + p + .006, .022, z], {bevel: .004, skip: '-y'}); }
  g.mould([[.018, 0], [.016, .010], [.006, .015], [-.006, .012], [-.012, .004], [-.014, 0]], range(PI, 0, 22).map(t => [m + r * Math.cos(t), 0, z + (top - z) * Math.sin(t)]), {up: [0, 1, 0]});
  const e = K(.375), h0 = K(2.05), h1 = K(2.13); g.box([m - e, 0, h0], [m + e, .075, h1 - .012], {bevel: .003, skip: '-y'}); run(g, 'leaves', [[m + e, 0, 0], [m - e, 0, 0]], [.0765, h0 + .010], [.0765, h1 - .022]); g.mat(W); g.box([m - e - .008, 0, h1 - .012], [m + e + .008, .088, h1 + .010], {bevel: .003, skip: '-y'});
  g.mat(W); const s = K(.32); frame(g, rect(m - s, .22, m + s, K(1.13), .03), .001, [[0, 0], [-.003, .007], [-.010, .007], [-.016, 0]]);
}

// Two short curtains to each window, a part of their own: they hang before the glass, the lining does not.
export function curtains(g, w) {
  for (const o of w.ops.filter(o => o.type === 'window')) { const m = (o.a + o.b) / 2, e = K(.375), foot = K(1.33), top = K(2.05) + .01, tie = foot + .07; g.mat('restBlue'); curtain(g, m - e + .02, m + .01, foot, top, .030, {folds: 4, deep: .028, tie: -1, tieAt: tie}); curtain(g, m - .01, m + e - .02, foot, top, .034, {folds: 4, deep: .028, tie: 1, tieAt: tie}); }
}

// The beams of the deck, cased: every one over the room, each side with the flutes of the cornice.
export function beams(g, at, [x0, y0, x1, y1], xs, d) {
  const h = B51.beam / 2, H = B51.flat, f = [H - d + (B51.flutes[0] - 2.445), H - d + (B51.flutes[1] - 2.445)];
  for (const x of xs) {
    const path = [at(x, y0, 0), at(x, y1, 0)]; g.mat(W);
    // From the ceiling down one side, under, and up the other.
    g.mould([[-h - .012, H], [-h, H - .010], [-h, f[1]]], path, {step: .5}); g.mould([[-h, f[0]], [-h, H - d + .010], [-h + .010, H - d], [h - .010, H - d], [h, H - d + .010], [h, f[0]]], path, {step: .5}); g.mould([[h, f[1]], [h, H - .010], [h + .012, H]], path, {step: .5});
    run(g, 'dentil', path, [-h, f[1]], [-h, f[0]], {step: .5, long: .83}); run(g, 'dentil', path, [h, f[0]], [h, f[1]], {step: .5, long: .83});
  }
}

// Medallion, two plates and lamps of the forward wall, each at its own place.
export function hangings(g, w) {
  const c = MID(w), m = K(.47), z = K(1.73);
  g.mat(W); frame(g, oval(m, z, K(.205), K(.18), 36), .001, [[0, 0], [-.003, .024], [-.012, .030], [-.028, .024], [-.036, .012], [-.070, .012], [-.078, .020], [-.086, .010]]); roundel(g, 'medalB51', oval(m, z, K(.205) - .084, K(.18) - .084, 28), .010);
  for (const [x, a, b, rim] of [[K(1.844), .060, .095, .016], [K(3.204), .070, .070, 0]]) { const u = K(.74); if (rim) { g.mat(W); g.box([x - a / 2 - rim, 0, u - b / 2 - rim], [x + a / 2 + rim, .006, u + b / 2 + rim], {bevel: .002, skip: '-y'}); } g.mat('store/bronze-dark'); g.box([x - a / 2, 0, u - b / 2], [x + a / 2, .010, u + b / 2], {bevel: .002, skip: '-y'}); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, .010, u], flip: false}, () => { g.mat('dark'); g.turn([[.016, 0], [.014, .006], [0, .007]], 14); }); }
  for (const s of [-1, 1]) { const x = c + s * K(1.265); g.put('restaurant/sconce', x, .004, K(1.53) + .22, PI / 2); g.lamp([x, .17, K(1.94)], [1, .70, .46], 1.8, .05); }
}

// Chimneypiece about x = c: body 1.25, shelf 1.42, both read; its members from the print, st0283.
export function hearth(g, c) {
  const D = .20, h = K(.625), z = B51.shelf, o = K(.465), hi = K(.93), jamb = .095, f0 = hi + .112, f1 = z - .108; g.mat(W);
  const box = (a, b, y, u, v, k = '-y') => g.box([a, 0, u], [b, y, v], {bevel: .003, skip: k});
  for (const s of [-1, 1]) {
    const x = c + s * (h - jamb / 2); g.mat(W); box(x - jamb / 2, x + jamb / 2, D, 0, f0, '-y-z'); box(x - jamb / 2 - .006, x + jamb / 2 + .006, D + .010, 0, .115, '-y-z');
    piece(g, 'candelabrum', x - .034, f0 - .44, x + .034, f0 - .03, D + .0015); g.mat(W); frame(g, rect(x - .030, .15, x + .030, f0 - .47), D, [[0, 0], [-.004, -.003], [-.008, 0]]);
    // The architrave beside the opening, a beaded line in it.
    const a = c + s * o, b = c + s * (h - jamb), lo = Math.min(a, b), up = Math.max(a, b); g.mat(W); box(lo, up, D - .030, 0, hi, '-y-z+z'); upright(g, 'reel', (lo + up) / 2 - .005, .02, hi, .010, D - .028);
  }
  g.mat(W); box(c - h + jamb, c + h - jamb, D - .030, hi, f0); across(g, 'reel', c - o, c + o, hi + .035, .010, D - .028);
  g.mat(W); g.mould([[0, f0 - .022], [.010, f0 - .018], [.018, f0 - .006], [.018, f0], [-.02, f0]], [[c + h, 0, 0], [c + h, D, 0], [c - h, D, 0], [c - h, 0, 0]], {step: .5});
  // Frieze: a block over each jamb and a tablet stand forward, thirteen flutes on each side between.
  box(c - h, c + h, D - .012, f0, f1); const t = .165; for (const [a, b] of [[c - h, c - h + jamb], [c + h - jamb, c + h]]) box(a, b, D, f0, f1); box(c - t, c + t, D + .012, f0 - .010, f1);
  piece(g, 'tablet', c - t + .012, f0 + .012, c + t - .012, f1 - .012, D + .0135); g.mat(W);
  for (const s of [-1, 1]) { const a = t + .018, b = h - jamb - .014; for (let i = 0; i < 13; i++) { const x = c + s * mix(a, b, i / 12); g.box([x - .0055, D - .012, f0 + .018], [x + .0055, D - .004, f1 - .014], {skip: '-y', bevel: .002, step: 1}); } }
  // Shelf broken forward over the blocks and the tablet, a row of leaves under it.
  const steps = q => { const L = [[c + h + q, 0], [c + h + q, D + q], [c + h - jamb - q, D + q], [c + h - jamb - q, D - .012 + q], [c + t + q, D - .012 + q], [c + t + q, D + .012 + q], [c - t - q, D + .012 + q], [c - t - q, D - .012 + q], [c - h + jamb + q, D - .012 + q], [c - h + jamb + q, D + q], [c - h - q, D + q], [c - h - q, 0]]; return L.map(([x, y]) => [x, y, 0]); };
  run(g, 'leaves', steps(.002), [0, f1], [.012, f1 + .028], {step: .5}); g.mat(W);
  g.mould([[.012, f1 + .028], [.022, f1 + .032], [.026, f1 + .046], [.044, f1 + .062], [.052, f1 + .066]], steps(0), {step: .5}); const e = K(.71) - h; g.box([c - h - e, 0, z - .040], [c + h + e, D + .012 + e, z], {bevel: .008, skip: '-y', step: .4});
  fire(g, c, o, hi, D);
}
// Marble in broken pale pieces, a register grate with a bright plate over the fire, four bowed bars,
// cheeks that sweep out to two blocks, ash plate, a fender .52 from the wall.
function fire(g, c, o, hi, D) {
  const y = .09, w = K(.21); g.mat('store/marble-white'); for (const s of [-1, 1]) face(g, Math.min(c + s * w, c + s * o), 0, Math.max(c + s * w, c + s * o), hi, y); for (const s of [-1, 1]) g.quad(s < 0 ? [c - o + .0015, y, 0] : [c + o - .0015, y, hi], [0, D - .030 - y, 0], [0, 0, s < 0 ? hi : -hi]);
  const S = 'store/steel-turned'; g.mat(S); g.mould([[0, 0], [0, .014], [-.010, .022], [-.022, .022], [-.030, .012], [-.030, 0]], [[c - w, 0], [c - w, hi - .006], [c + w, hi - .006], [c + w, 0]].map(([x, z]) => [x, y, z]), {up: [0, 1, 0]});
  const b = w - .030, p0 = K(.695); g.mat(S); g.fill([[c - b, p0], ...range(-b, b, 8).slice(1, -1).map(x => [c + x, p0 - .012 * Math.cos(x / b * PI / 2)]), [c + b, p0], [c + b, hi - .03], [c - b, hi - .03]], ([x, z]) => [x, y + .012, z], {flip: true, step: .1});
  g.mat('soot'); face(g, c - b, .10, c + b, p0, .008); g.quad([c - b, .008, .10], [0, y, 0], [0, 0, p0 - .10]); g.quad([c + b, y + .008, .10], [0, -y, 0], [0, 0, p0 - .10]); g.quad([c - b, .008, .16], [2 * b, 0, 0], [0, y + .02, 0]);
  // The wall is not cut open behind the fire: her fireback lies .08 behind the frame here.
  g.mat('grate'); for (let i = 0; i < 9; i++) { const x = c + mix(-b + .02, b - .02, i / 8); g.box([x - .006, .008, .16], [x + .006, .020, p0 - .01], {skip: '-y-z+z', step: 1}); }
  g.mat(S); for (const z of [.29, .34, .39, .44]) g.tube(range(-1, 1, 8).map(t => [c + t * (b + .01), y + .018 + .055 * (1 - t * t), z]), .007, 6);
  // Cheeks: a plate whose upper edge falls in a curve from the frame to the block, .29 out.
  for (const s of [-1, 1]) { const e = .235, top = range(0, 1, 8).map(t => [c + s * mix(b + .02, e, t), .44 - .19 * Math.sin(t * PI / 2)]), P = [[c + s * (b + .02), .12], ...top, [c + s * e, .12]]; g.mat(S); g.fill(P, ([x, z]) => [x, y + .026, z], {flip: true, step: .1}); g.box([c + s * (e + .035) - .035, y, .17], [c + s * (e + .035) + .035, y + .085, .245], {bevel: .005, skip: '-y'}); g.at(place(c + s * (e + .035), y + .045, .245), () => g.turn([[.012, 0], [.010, .010], [.020, .030], [.022, .050], [.010, .062], [.006, .076], [0, .080]], 10)); }
  g.mat(S); g.box([c - b - .02, y + .01, .115], [c + b + .02, y + .075, .235], {bevel: .008, skip: '-y'}); g.mat('dark'); face(g, c - b, .02, c + b, .115, y + .012);
  g.mat('soot'); for (let i = 0; i < 15; i++) g.at(place(c - .13 + (i % 5) * .062, .0 + (i % 3) * .035, .28 + (i % 4) * .035), () => g.turn([[0, -.03], [.03, -.012], [.034, .012], [0, .03]], 6));
  const h = K(.625), out = K(.52); g.mat('store/marble-white'); g.box([c - h, 0, .004], [c + h, out - .02, .016], {bevel: .003}); g.mat('store/bronze-dark'); g.mould([[0, 0], [.016, 0], [.016, .012], [.006, .020], [.006, .125], [.016, .132], [.016, .146], [.004, .152], [-.006, .144], [-.004, .020], [-.004, 0]], [[c + h, D, .012], [c + h, out - .07, .012], ...range(0, PI / 2, 5).slice(1).map(t => [c + h - .07 + .07 * Math.cos(t), out - .07 + .07 * Math.sin(t), .012]), ...range(PI / 2, PI, 5).slice(0, -1).map(t => [c - h + .07 + .07 * Math.cos(t), out - .07 + .07 * Math.sin(t), .012]), [c - h, out - .07, .012], [c - h, D, .012]], {step: .5});
}
// The clock, read again on the enlarged print: props/clock-mantel.mjs.
export function clock(g, c) { if (g.props) g.put('prop/clock-mantel', c, .115, B51.shelf + .0005, PI / 2); }
// Stand-in of the oval glass with its brackets, beasts and garlands, at its own height and size.
export function glass(g, c) {
  const M = B51.glass, a = K(.395), b = K(.255), y = .012; g.mat('mirror'); plate(g, oval(c, M, a, b, 40), y + .004); g.mat('restGilt'); frame(g, oval(c, M, a + .088, b + .083, 40), y - .01, [[0, 0], [-.004, .020], [-.012, .024], [-.018, .014]]); frame(g, oval(c, M, a + .014, b + .014, 40), y, [[0, .004], [-.004, .016], [-.012, .014], [-.016, .004]]);
  g.mat('restGilt'); for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * PI, q = [c + (a + .044) * Math.cos(t), M + (b + .042) * Math.sin(t)]; g.tube(range(0, 2 * PI, 12).map(v => { const u = [.034 * Math.cos(v), .024 * Math.sin(v)], C = -Math.sin(t), S = Math.cos(t); return [q[0] + u[0] * C - u[1] * S, .012, q[1] + u[0] * S + u[1] * C]; }), .0045, 5); }
  g.mat('restGilt');
  for (const s of [-1, 1]) {
    const x = c + s * (a + .20), z = M + .01; g.box([x - .10, 0, z - .016], [x + .10, .055, z], {bevel: .004}); g.tube([[x - s * .03, .03, z], [x - s * .01, .03, z + .07], [x + s * .03, .03, z + .09], [x + s * .06, .03, z + .14]], .012, 6); for (let i = 0; i < 4; i++) leafAt(g, [x - s * .01, .03, z + .08], [-s * (.2 + i * .15), 0, .95 - i * .1], [.95, 0, s * .2], .13, .03, [0, 1, 0]);
    const hang = (p, q, d) => g.tube(range(0, 1, 14).map(t => [mix(p[0], q[0], t), .018, mix(p[1], q[1], t) - d * 4 * t * (1 - t)]), t => .0035 + .0025 * Math.abs(Math.sin(t * 26)), 5);
    hang([x + s * .085, z - .016], [x + s * .080, z - .30], 0); hang([x + s * .080, z - .016], [c + s * (a - .10), M - b - .045], .12); hang([c + s * (a - .10), M - b - .045], [c + s * .13, B51.shelf + .025], .035);
  }
}
