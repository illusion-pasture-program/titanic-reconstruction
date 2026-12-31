// Joinery of a cabin with a dark dado under white panels, after A-37 (st0375, st0376).
// Drawn in the frame of a wall as in rooms/restaurant-lib.mjs: x along it to the LEFT of
// whoever looks, y into the room, z up from the floor. Every size is a field of SIZES and
// can be given anew by a room whose own picture says otherwise.
//
// Heights by the camera of crew/photos/a37.json, scale from the plan and the dressing table
// of 2 ft 9 in (sale list of 1935, lot 901; the table's height from H1485 and The Shipbuilder
// 1911, Figs 107 and 108): good to .02. Withheld: the head of the inner door comes out at
// 2.05 (plan 2.02), the top of the cornice at 2.60 (lining under the beams 2.607).
import {mix, place} from '../core.mjs';
import {PI, sheet, free, frame, rect, casing} from '../rooms/restaurant-lib.mjs';

export const SIZES = {
  cap: .975, capFoot: .925, dadoPanel: [.17, .846], skirt: .115,
  panel: [1.058, 2.36], inner: .10, stile: .15, broad: 1.2,   // outer moulding, foot and head; second frame inside it
  over: [2.15, 2.37], cornice: [2.51, .085],                  // panel over a door; foot of the cornice and its reach
  chamfer: .029, stop: [1.049, 1.088], stopLow: .86, strip: .06,
  wood: 'store/mahogany-dark', paint: 'firstPaint',
};
const DEEP = [[0, 0], [0, .010], [-.006, .020], [-.018, .022], [-.026, .012], [-.034, .003], [-.042, .0006]], FINE = [[0, 0], [-.002, .005], [-.008, .006], [-.014, .001]];

// Panels between a and b: none broader than `broad`, a stile between two and half a one at each end.
export function divide(a, b, {broad, stile} = SIZES) {
  const w = b - a, n = Math.max(1, Math.ceil((w - stile) / (broad + stile)));
  return w < .22 ? [] : Array.from({length: n}, (_, i) => [mix(a, b, i / n) + stile / 2, mix(a, b, (i + 1) / n) - stile / 2]);
}
// A frame within a frame. A narrow panel keeps the outer one only.
export function doubled(g, a, z0, b, z1, inner = SIZES.inner) {
  frame(g, rect(a, z0, b, z1), 0, DEEP); if (Math.min(b - a, z1 - z0) > inner * 2 + .06) frame(g, rect(a + inner, z0 + inner, b - inner, z1 - inner), 0, FINE);
}
// Dado, cap and skirting of a wall, broken by its openings. `list`: the panels, those of the wall above.
export function dado(g, l, ops, list, k = SIZES) {
  g.mat(k.wood); sheet(g, l, k.capFoot + .01, ops, {rows: [.02, .13, .3, .6, .85]});
  for (const [a, b] of free(l, ops, .3, .05)) skirting(g, [[b, 0], [a, 0]], k);
  for (const [a, b] of free(l, ops, k.cap, .05)) cap(g, [[b, 0], [a, 0]], k);
  for (const [a, b] of list) frame(g, rect(a, k.dadoPanel[0], b, k.dadoPanel[1]), 0, [[0, 0], [-.004, .006], [-.012, .007], [-.022, -.0004], [-.030, .0006]]);
}
// The cap along any path of [x, y] points of the wall, so that it breaks round a step.
export const cap = (g, path, k = SIZES) => { const h = k.cap, f = k.capFoot; g.mould([[0, f], [.006, f + .002], [.010, f + .014], [.016, f + .026], [.030, h - .016], [.034, h - .010], [.032, h - .002], [0, h]], path.map(([x, y]) => [x, y, 0])); };
export const skirting = (g, path, k = SIZES) => g.mould([[0, 0], [.018, 0], [.018, k.skirt - .02], [.010, k.skirt - .006], [0, k.skirt]], path.map(([x, y]) => [x, y, 0]));
// The white field over the dado and what is on it. `list`: panels as [from, to] or [from, to, 'plain'].
export function field(g, l, top, ops, list, k = SIZES) {
  const z = k.capFoot + .01; g.mat(k.paint);
  g.at(place(0, 0, z), () => sheet(g, l, top - z, ops.filter(o => o.hi > z).map(o => ({...o, lo: Math.max(0, o.lo - z), hi: o.hi - z})), {rows: [.06, .3, .7, 1.1, 1.4, top - z - .06]}));
  for (const [a, b, plain] of list) if (plain) frame(g, rect(a, k.panel[0], b, k.panel[1]), 0, FINE); else doubled(g, a, k.panel[0], b, k.panel[1], k.inner);
  for (const o of ops) if (o.type === 'door') { doubled(g, o.a, k.over[0], o.b, k.over[1], .05); }
}
// Flat border of an opening: in the glass of the dresser no broad casing is seen.
export const border = (g, o, k = SIZES) => { g.mat(k.paint); casing(g, o, 0, .045, .010); };
export const cornice = (g, path, top, k = SIZES) => { const [f, r] = k.cornice; g.mat(k.paint); g.mould([[0, f], [.010, f + .004], [.014, f + .020], [.022, f + .024], [.040, f + .050], [r - .020, top - .018], [r - .006, top - .012], [r, top]], path, {closed: true, step: .5}); };
// Corner of a step, going up at (0, 0): the wall runs off along -x, the return along -y.
// Chamfered over `stop` and again under `stopLow`; square between, where the cap goes round.
export function arris(g, top, k = SIZES) {
  const c = k.chamfer, [s0, s1] = k.stop, low = k.stopLow, n = [Math.SQRT1_2, Math.SQRT1_2, 0], flat = (z0, z1) => g.quad([0, -c, z0], [-c, c, 0], [0, 0, z1 - z0], {step: .3});
  g.mat(k.wood); square(0, k.skirt); flat(k.skirt, low - .035); square(low, k.capFoot + .01); end(low - .035, low, false);
  g.mat(k.paint); square(k.capFoot + .01, s0); end(s0, s1, true); flat(s1, top);
  function square(a, b) { g.quad([0, 0, a], [-c, 0, 0], [0, 0, b - a], {step: .3}); g.quad([0, -c, a], [0, c, 0], [0, 0, b - a], {step: .3}); }
  // The stop: the square edge dies into the flat.
  function end(a, b, up) { const [z, y] = up ? [a, b] : [b, a], p = [[0, 0, z], [-c, 0, y], [0, -c, y], [-c, 0, z], [0, -c, z]], t = up ? [[0, 1, 2], [3, 1, 0], [0, 2, 4]] : [[0, 2, 1], [3, 0, 1], [0, 4, 2]]; t.forEach((q, j) => g.tri(...q.map(i => g.vertex(p[i], [n, [0, 1, 0], [1, 0, 0]][j], [p[i][0], p[i][2]])))); }
}
// Four plug sockets on a pale strip that stands on the cap; its end nearest the bed at x.
export function plugs(g, x, k = SIZES, n = 4) {
  const w = .045 * n + .02, z = k.cap + .002; g.mat('firstIvory'); g.box([x, 0, z], [x + w, .016, z + .060], {bevel: .003, skip: '-y'});
  g.mat('store/bronze-dark'); for (let i = 0; i < n; i++) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x + .032 + i * .045, .016, z + .028], flip: false}, () => g.turn([[.013, 0], [.012, .003], [.006, .003], [.005, .0005], [0, .0005]], 12));
}
export {PI};
