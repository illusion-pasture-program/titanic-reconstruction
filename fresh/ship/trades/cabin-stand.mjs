// STAND-INS for the stock furniture of the ordinary first-class cabins: pieces of the right
// size, outline and wood, without their carving, handles and galleries. Each gives way to an
// object of props/ with a maker of its own (crew/props/list.json). Nothing here is finished.
// Axes: x to the front, y along the breadth, foot at z 0; wall things stand at x 0.
import {place} from '../core.mjs';
import {PI, range, frame, rect, curtain, pad} from '../rooms/restaurant-lib.mjs';

const WOOD = 'store/mahogany-dark', PALE = 'store/nickel-plate';
export const TABLE = {deep: .473, broad: .838, up: .784, high: 1.955};
const post = (g, x, y, pts, n = 10) => g.at(place(x, y, 0), () => g.turn(pts, n));
const wallwise = (g, x, draw) => g.at(place(x, 0, 0, -PI / 2), draw);

// H1485 and The Shipbuilder 1911, Figs 107 and 108, solved together (out/cabin-a37/table3.py).
function table(g) {
  const {deep: D, broad: B, up: H, high: T} = TABLE, h = D / 2, b = B / 2, back = -h + .035; g.mat(WOOD);
  for (const x of [-1, 1]) for (const y of [-1, 1]) post(g, x * (h - .041), y * (b - .041), [[0, 0], [.013, 0], [.015, .05], [.024, .37], [.034, .42], [.034, .46], [.018, .50], [.026, .53], [.026, .60]]);
  g.box([-h + .015, -b + .015, .655], [h - .015, b - .015, H - .018], {bevel: .003}); for (const s of [-1, 1]) g.box([h - .20, s > 0 ? b - .225 : -b + .015, .615], [h - .015, s > 0 ? b - .015 : -b + .225, .66], {bevel: .003});
  g.box([-h, -b, H - .018], [h, b, H], {bevel: .005});
  for (const [y0, y1, z0] of [[-b + .03, -b + .21, .63], [-.175, .175, .665], [b - .21, b - .03, .63]]) { g.mat(WOOD); g.box([h - .016, y0, z0], [h - .008, y1, H - .03], {bevel: .003, skip: '-x'}); g.mat(PALE); const m = (y0 + y1) / 2, z = (z0 + H - .03) / 2; g.tube(range(-1, 1, 6).map(t => [h + .010 * (1 - t * t) - .004, m + t * .045, z - .016 * (1 - t * t)]), .004, 5, {caps: true}); }
  // The back: shoulders, neck and the head with hollow corners.
  const half = [[.400, H], [.400, 1.082], [.372, 1.10], [.352, 1.15], [.347, 1.20], [.347, 1.80], [.378, 1.855], [.378, 1.866], ...range(0, PI / 2, 6).map(t => [.263 + .115 * (1 - Math.sin(t)), 1.866 + (T - 1.866) * (1 - Math.cos(t))])], ring = [...half.map(([y, z]) => [-y, z]), ...half.slice().reverse()];
  g.mat(WOOD); wallwise(g, back, () => { g.fill(ring, ([x, z]) => [x, .012, z], {flip: true, step: .15}); g.fill(ring, ([x, z]) => [x, -.012, z], {step: .15}); g.loft([ring.map(([x, z]) => [x, -.012, z]), ring.map(([x, z]) => [x, .012, z])], {closeU: true, both: true, creaseCol: range(0, ring.length - 1, ring.length - 1)});
    frame(g, rect(-.245, 1.125, .245, 1.815), .012, [[.016, 0], [.014, .010], [.004, .012], [0, .003], [0, 0]]); g.mat('mirror'); g.quad([.245, .0135, 1.125], [-.49, 0, 0], [0, 0, .69], {step: .2}); g.mat(PALE); for (const s of [-1, 1]) g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [s * .262, .012, 1.50], flip: false}, () => g.turn([[.006, 0], [.011, .012], [0, .022]], 8)); });
  g.mat(WOOD); for (const s of [-1, 1]) { const y0 = s > 0 ? b - .23 : -b + .02, y1 = y0 + .21; g.box([back + .01, y0, .92], [back + .17, y1, 1.045], {bevel: .004}); for (const y of [y0 + .02, y1 - .02]) post(g, back + .15, y, [[.007, H], [.010, .84], [.007, .90], [.009, .92]], 8); g.mat(PALE); g.tube([[back + .17, (y0 + y1) / 2, .98], [back + .186, (y0 + y1) / 2, .98]], .007, 8, {caps: true}); g.mat(WOOD); }
  g.box([back + .01, -.15, .92], [back + .10, .15, .932], {bevel: .002});
  // Galleries: only the rail over the pins.
  g.mat('firstIvory'); const rail = (pts, z) => g.tube(pts.map(p => [...p, z]), .0025, 4); rail([[-h + .02, -b + .012], [h - .012, -b + .012], [h - .012, b - .012], [-h + .02, b - .012]], H + .026); for (let i = 0; i <= 40; i++) g.tube([[h - .012, -b + .012 + i * (B - .024) / 40, H], [h - .012, -b + .012 + i * (B - .024) / 40, H + .026]], .0013, 3);
}
// H1485 and Fig. 110. Head at -x, guard on the side `s`. The bedding is a plain mattress and pillows.
function bedstead(g, s, W = .76) {
  const L = 1.97, h = L / 2, y = s * (W / 2 - .03), a = Math.min(y, -y), b = -a; g.mat(WOOD);
  for (const x of [-h + .03, h - .03]) for (const q of [a, b]) { g.box([x - .024, q - .024, 0], [x + .024, q + .024, .93], {bevel: .004}); post(g, x, q, [[.024, .93], [.012, .945], [.026, .97], [.014, 1.0], [.018, 1.05], [.010, 1.14], [.020, 1.17], [.018, 1.19], [0, 1.195]]); }
  for (const x of [-h + .03, h - .03]) g.box([x - .012, a, .25], [x + .012, b, .88], {bevel: .004}); for (const q of [a, b]) g.box([-h + .05, q - .012, .43], [h - .05, q + .012, .57], {bevel: .004});
  // The guard: a top rail on turned balusters, rolled up at its fore end.
  const X = u => -h + .05 + u; g.box([X(0), y - .020, .765], [X(.95), y + .020, .795], {bevel: .006}); for (let i = 0; i < 7; i++) post(g, X(.20 + i * .11), y, [[.010, .57], [.018, .60], [.011, .64], [.020, .70], [.010, .75], [.012, .768]], 8);
  g.tube(range(0, 1, 18).map(t => { const r = .075 * (1 - .7 * t), q = PI / 2 - t * 3.2 * PI; return [X(.95 + r * Math.cos(q)), y, .72 + r * Math.sin(q)]; }), .013, 6, {caps: true}); g.tube([[X(1.02), y, .70], [X(1.07), y, .62], [X(1.10), y, .565]], .014, 6, {caps: true});
  g.mat('linen'); g.at(place(0, 0, .46), () => pad(g, L - .12, W - .10, .20)); g.at(place(-h + .28, 0, .64), () => pad(g, .40, W - .16, .22)); g.at(place(-h + .27, 0, .85), () => pad(g, .38, W - .18, .21));
  // The frill under the side rail, gathered.
  g.mat('firstValance'); g.at(place(0, y - s * .004, 0, s > 0 ? 0 : PI), () => curtain(g, -h + .06, h - .06, .04, .44, 0, {folds: 16, deep: .014}));
}
// st0376 and Fig. 109: shut, .73 high, its front .12 from the wall, the under side open.
function berth(g) {
  const L = 1.94, H = .73, d = .12; g.mat(WOOD); g.box([d - .022, -L / 2, 0], [d, L / 2, H], {bevel: .004, step: .3}); for (const s of [-1, 1]) g.box([.004, s > 0 ? L / 2 - .02 : -L / 2, .02], [d - .022, s > 0 ? L / 2 : -L / 2 + .02, H], {bevel: .003}); g.box([.004, -L / 2, H - .02], [d, L / 2, H], {bevel: .003});
  wallwise(g, d, () => frame(g, rect(-L / 2 + .05, .05, L / 2 - .05, H - .05), 0, [[0, 0], [-.004, .008], [-.014, .009], [-.022, .001]])); g.box([d, -.02, .03], [d + .008, .02, H - .03], {bevel: .002, skip: '-x'});
  g.mat(PALE); g.box([d + .008, -.012, .04], [d + .013, .012, .09], {bevel: .002}); for (const y of [-.72, .72]) { g.box([0, y - .02, -.10], [.006, y + .02, .02], {bevel: .002}); g.tube([[.006, y, -.08], [.06, y, -.03], [.10, y, 0]], .009, 6, {caps: true}); g.mat('store/bronze-dark'); g.tube([[.005, y, -.09], [.035, y, -.09]], .016, 10, {caps: true}); g.mat(PALE); }
}
export function stands(s) {
  const K = (n, label, evidence, status, solid, draw) => s.kind('first/stand-' + n, {label: 'STAND-IN: ' + label, material: WOOD, evidence, status, ...(status === 'sister' && {ship: 'Olympic'}), solid, note: 'Stand-in of the right size and outline; its maker is still to be found: crew/props/list.json'}, draw), A = 'st0375 and st0376, Titanic A-37';
  K('dressing-table-cabin', 'dressing table, 2 ft 9 in', A + '; H1485; The Shipbuilder 1911, Figs 107, 108 (Olympic)', 'inferred', true, table);
  for (const [n, k] of [['fore', 1], ['back', -1]]) K('bed-scroll-' + n, 'bedstead with scroll guards', A + '; H1485, Fig. 110 (Olympic)', 'inferred', true, g => bedstead(g, k));
  K('berth-folding', 'folding upper berth, shut', A + '; Fig. 109 (Olympic); sale list of 1935', 'inferred', false, berth);
  K('lamp-bell', 'bracket lamp with a bell glass', A, 'inferred', false, g => { g.mat(PALE); g.tube([[0, 0, .10], [.012, 0, .10]], .035, 14, {caps: true}); g.tube([[.01, 0, .10], [.09, 0, .15], [.17, 0, .14], [.18, 0, .10]], .006, 6); g.mat('firstShade'); g.at(place(.18, 0, 0), () => g.turn([[.075, 0], [.062, .025], [.045, .06], [.022, .095], [0, .10]], 18)); });
  K('lamp-reading', 'reading lamp with a dark shade', A + '; H1485 (Olympic)', 'inferred', false, g => { g.mat(PALE); g.turn([[0, 0], [.055, 0], [.052, .010], [.012, .018], [.007, .03], [.007, .20], [0, .20]], 14); g.mat('store/bronze-dark'); g.loft([range(0, 2 * PI, 16).slice(0, -1).map(t => [.10 * Math.cos(t), .10 * Math.sin(t), .17]), range(0, 2 * PI, 16).slice(0, -1).map(t => [.028 * Math.cos(t), .028 * Math.sin(t), .26])], {closeU: true, both: true}); g.mat(PALE); g.tube(range(0, 2 * PI, 12).map(t => [0, .016 * Math.cos(t), .28 + .016 * Math.sin(t)]), .003, 5); });
  K('basket-paper', 'waste-paper basket', A, 'inferred', false, g => { g.mat('basket'); g.turn([[0, .012], [.105, .012], [.11, 0], [.115, .02], [.095, .10], [.10, .20], [.135, .30], [.128, .30], [.092, .20], [.088, .02], [0, .02]], 20); });
  K('chair-wicker-tub', 'wicker tub chair', A, 'inferred', true, g => { g.mat('wicker'); const at = (t, z) => { const c = Math.cos(t), r = .29 + .05 * z; return [r * c, r * Math.sin(t), z]; }, up = t => .58 + .24 * Math.max(0, -Math.cos(t)) ** .7, ts = range(.62, 2 * PI - .62, 26); g.loft(range(0, 1, 5).map(k => ts.map(t => at(t, .05 + (up(t) - .05) * k))), {both: true}); g.tube(ts.map(t => at(t, up(t))), .022, 7, {caps: true}); g.at(place(0, 0, .36), () => pad(g, .52, .50, .10)); g.box([.20, -.24, .05], [.24, .24, .38], {bevel: .01}); });
}
