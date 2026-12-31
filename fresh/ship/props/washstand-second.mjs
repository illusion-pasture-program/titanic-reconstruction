// The folding washstand cabinet of a second-class cabin: E 89 and E 90 of
// Olympic, 3 ft 4 wide. One bay a writing flap, one bay a tray with the basin.
//
// How it works. Fresh water stands in a tank behind the looking glass; the
// glass is hinged at its foot, so that the steward can fill it. One tap runs it
// into the bowl. The bowl is fast on an enamelled tray, and the tray is a fall
// front: folded up, it pours the bowl out over the lip at its back into a
// trough, and the water runs to the waste tank behind the door below. Both
// flaps shut over the front with a pin at the end, near the free edge.
//
// Sizes: two cameras and one cabinet solved together from E 90 and E 89,
// scale 3 ft 4; the distance from the wall by the fit of tray, bowl, dishes and
// tap into one another when shut. crew/props/washstand-second.md has it all.
//
// Axes: x out of the wall, y to the RIGHT of whoever looks at it, z up.
import {place, add, mul, sub, cross, unit} from '../core.mjs';

const WOOD = 'store/mahogany', PLATE = 'store/nickel-plate', WARE = 'store/porcelain', ENAMEL = 'store/enamelled-iron', LINE = 'store/black-paint', ZINC = 'store/galvanised', GLASS = 'store/mirror';
const W = .508, FACE = .252, TAU = 2 * Math.PI, ZK = 1.535;
const HFLAP = [.256, 0, .733], HTRAY = [.286, 0, .740], HDOOR = [.262, 0, .298], HBASE = [.298, 0, .012], HGLASS = [.272, 0, 1.2195];
const BAY = .257;                       // middle of the basin's bay: tap, dishes, bowl
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const both = f => { f(-1); f(1); };

// --- the stay: two arms alike, a knuckle between, the head on a slide --------
// Drawn with the flap down. Shut, the head has gone up its slide and the arms
// lie folded along the stile. Each arm goes from one place to the other by one
// turn about a point of its own, which `pole` finds.
const ARM = .1725, P0 = [.2485, .906], P1 = [.2485, 1.026], E0 = [.548, .739], E1 = [HFLAP[0] - (E0[1] - HFLAP[2]), HFLAP[2] + E0[0] - HFLAP[0]];
const J0 = (() => { const m = [(P0[0] + E0[0]) / 2, (P0[1] + E0[1]) / 2], d = [E0[0] - P0[0], E0[1] - P0[1]], l = Math.hypot(...d), h = Math.sqrt(ARM ** 2 - l * l / 4); return [m[0] - d[1] / l * h, m[1] + d[0] / l * h]; })(), J1 = [P1[0], P1[1] - ARM];
function pole(a0, b0, a1, b1) {
  const way = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]); let t = way(a1, b1) - way(a0, b0); t = Math.atan2(Math.sin(t), Math.cos(t));
  // a1 = c + R (a0 - c), with R the turn by t about +y.
  const c = Math.cos(t), s = Math.sin(t), k = [a1[0] - (a0[0] * c + a0[1] * s), a1[1] - (-a0[0] * s + a0[1] * c)], D = (1 - c) ** 2 + s * s;
  return {how: 'turn', at: [((1 - c) * k[0] + s * k[1]) / D, 0, ((1 - c) * k[1] - s * k[0]) / D], axis: [0, 1, 0], from: 0, to: t * 180 / Math.PI, rest: 0};
}

export default {
  name: 'washstand-second', label: 'Folding washstand of a second-class cabin',
  evidence: 'Greenwich 20504 (E 90) and 20503 (E 89), Olympic; Olympic sale list 1935, lots 3029 to 3032, 3047 to 3049, 3133 to 3136, 1151, 1188; same pattern on other ships of the yard: Harland & Wolff H1760 (Arlanza), H1789, H1795, H1796, H1798 (Abosso), H1401 (Themistocles)',
  status: 'sister', ship: 'Olympic',
  note: 'Heights and widths measured from two photographs to about 8 mm. Depth from the wall, the tanks inside, the outer faces of the two flaps and the colour of the dark line on the ware are inferred.',
  mount: 'floor', budget: 23000, wear: 1, solid: true, foot: [0, -.52, .60, .52],
  material: WOOD,
  as: ['lower/washstand'],
  options: {plain: false, form: 'whole'},  // plain: about half the triangles, for the cabins nobody walks into
  forms: {far: {with: {form: 'far'}, at: 6, budget: 700}}, // boxes, for the 158 cabins it stands in
  // `water` and `waste` are inside; the rest are the places of other makers' things.
  joints: {
    water: [.05, .257, 1.24], waste: [.12, .257, .32],
    'glass-carafe-left': [.145, -.377, 1.511], 'glass-carafe-right': [.145, .377, 1.511], 'glass-tumbler-1': [.15, -.437, 1.325], 'glass-tumbler-2': [.15, -.337, 1.325], 'glass-tumbler-3': [.15, .337, 1.325], 'glass-tumbler-4': [.15, .437, 1.325],
    'cup-saucer-striped': [.45, -.297, .735], 'mirror-lamp-second': [.12, .268, 1.805],
  },
  look: [.42, .22, .86],
  moving: {
    flap: {how: 'turn', at: HFLAP, axis: [0, -1, 0], from: 0, to: 90, rest: 0},
    'stay-head': {how: 'slide', axis: [0, 0, 1], from: 0, to: P1[1] - P0[1], rest: 0},
    'stay-upper': pole(P0, J0, P1, J1), 'stay-lower': pole(J0, E0, J1, E1),
    tray: {how: 'turn', at: HTRAY, axis: [0, -1, 0], from: 0, to: 90, rest: 0},
    tap: {how: 'turn', at: [.138, BAY, 0], axis: [0, 0, 1], from: 0, to: -90, rest: 0},
    glass: {how: 'turn', at: HGLASS, axis: [0, 1, 0], from: 0, to: 55, rest: 0},
    'drawer-left': {how: 'slide', axis: [1, 0, 0], from: 0, to: .15, rest: 0}, 'drawer-right': {how: 'slide', axis: [1, 0, 0], from: 0, to: .15, rest: 0},
    'door-left': {how: 'turn', at: HDOOR, axis: [0, 1, 0], from: 0, to: 84, rest: 0}, 'door-right': {how: 'turn', at: HDOOR, axis: [0, 1, 0], from: 0, to: 84, rest: 0},
    'locker-left': {how: 'turn', at: HBASE, axis: [0, 1, 0], from: 0, to: 88, rest: 0}, 'locker-right': {how: 'turn', at: HBASE, axis: [0, 1, 0], from: 0, to: 88, rest: 0},
  },
  photos: [
    {file: 'other/gaps-quarters/img/cE90.jpg', crop: [500, 670, 1200, 1830], note: 'E 90, Olympic: Greenwich 20504', light: 'day', shift: true,
      points: [[.267, -.203, 1.843, 706.3, 721.5], [.267, .203, 1.843, 927.5, 723.8], [.267, -.203, 1.2635, 709.7, 1043.2], [.267, .203, 1.2635, 929, 1038], [.290, -.250, 1.890, 679, 692], [.290, .250, 1.890, 955.5, 695],
        [.270, -.514, 1.204, 536, 1080], [.270, .514, 1.204, 1097.5, 1067], [.270, .514, 1.324, 1098.8, 1002], [.255, .474, 1.506, 1076, 903.4], [.580, -.497, .735, 521, 1403], [.580, -.008, .735, 844.7, 1383.5],
        [.600, .021, .772, 868, 1365], [.600, .517, .772, 1178.5, 1344.7], [.600, .021, .683, 868, 1422.6], [.600, .517, .683, 1178.5, 1403.5], [.268, -.464, .298, 571, 1598.6], [.268, .464, .298, 1086, 1560.5], [.300, -.068, .167, 798, 1666], [.300, -.068, .055, 800.5, 1729.5], [.325, -.263, .192, 688, 1666], [.325, .263, .192, 987.7, 1644]]},
    {file: 'other/gaps-quarters/img/cE89.jpg', crop: [530, 780, 930, 1580], note: 'E 89, Olympic: Greenwich 20503', light: 'day'},
    {file: 'harland-wolff/H1789.jpg', crop: [330, 170, 830, 906], note: 'Same pattern, two basins: Abosso, December 1912', light: 'day'},
    {file: 'harland-wolff/H1760.jpg', crop: [400, 190, 960, 908], note: 'Same pattern: Arlanza, June 1912. A door stands open', light: 'day'},
    {file: 'harland-wolff/H1798.jpg', crop: [320, 380, 660, 1190], note: 'Single one, its glass tipped forward: Abosso', light: 'day'}],
  holds: [],

  draw(g, p) {
    g.step = 9; PLAIN = !!p.with.plain;
    if (p.with.form === 'far') return far(g, p);
    carcase(g, p); upper(g); flap(g, p); basin(g, p); glass(g, p);
    both(s => { drawer(g, p, s); door(g, p, s); locker(g, p, s); });
  },
};

// From across a deck: the same outline and tones in plain boxes, every part that moves still by itself.
function far(g, p) {
  const b = (x0, y0, z0, x1, y1, z1, skip = '') => g.box([x0, Math.min(y0, y1), z0], [x1, Math.max(y0, y1), z1], {bevel: 0, skip}), side = s => s < 0 ? 'left' : 'right';
  g.mat(WOOD); b(0, -W, 0, .272, W, .30); b(.27, -W, .22, .305, W, .28); b(0, -W, .30, FACE, W, .705); b(0, -W, 1.05, FACE, W, 1.20); b(0, -W, 1.19, .27, W, 1.205);
  for (const s of [-1, 1]) { b(0, s * W, .70, FACE, s * (W - .02), 1.05); b(0, s * W, 1.205, .25, s * .26, 1.31); b(0, s * W, 1.31, .20, s * .26, 1.325); b(0, s * .46, 1.50, .19, s * .26, 1.512); b(0, s * .47, 1.325, .015, s * .25, 1.50); b(0, s * .40, 1.51, .015, s * .25, 1.74); }
  b(.13, -.012, .70, FACE, .035, 1.05); b(.23, -W + .02, .70, .243, -.012, 1.05); b(0, -.25, 1.205, .23, .25, 1.88);
  g.mat(ENAMEL); b(.09, .035, .70, .101, W - .02, 1.05);
  p.move('flap', () => { g.mat(WOOD); b(.256, -W + .02, .715, .58, -.01, .735); });
  for (const [n, a, z] of [['stay-head', P0, .02], ['stay-upper', P0, 0], ['stay-lower', J0, 0]]) p.move(n, () => { g.mat(PLATE); const q = n === 'stay-lower' ? E0 : n === 'stay-upper' ? J0 : [a[0], a[1] + z]; for (const y of [-W + .035, -.03]) g.tube([[a[0], y, a[1]], [q[0], y, q[1]]], .004, 3); });
  p.move('tray', () => { g.mat(WOOD); b(.29, .02, .683, .60, .515, .705); b(.585, .02, .70, .60, .515, .772); g.mat(WARE); g.at(place(.43, BAY, .705), () => g.turn([[.07, 0], [.13, .06], [.155, .14], [.145, .14], [.09, .05], [.0005, .03]], 10)); });
  p.move('tap', () => { g.mat(PLATE); b(.10, BAY - .01, .90, .19, BAY + .01, .925); });
  p.move('glass', () => { g.mat(WOOD); b(.245, -.25, 1.22, .27, .25, 1.89); g.mat(GLASS); g.quad([.2715, -.203, 1.2635], [0, .406, 0], [0, 0, .578]); });
  for (const s of [-1, 1]) {
    p.move(`drawer-${side(s)}`, () => { g.mat(WOOD); b(.24, s * (W - .02), 1.22, .256, s * .275, 1.30); });
    p.move(`door-${side(s)}`, () => { g.mat(WOOD); b(FACE, s * (W - .02), .31, FACE + .01, s * .02, .69); });
    p.move(`locker-${side(s)}`, () => { g.mat(WOOD); b(.27, s * (W - .02), .03, .28, s * .02, .215); g.mat(WARE); b(.28, s * .275, .12, .30, s * .245, .15); });
  }
}

// --- joiner's tools -----------------------------------------------------------
let cut = 0; // each board is cut from another place of the plank
let PLAIN = false; // the form for cabins nobody enters: fewer facets, no bevels, no screws
const few = n => PLAIN ? Math.max(5, Math.round(n / 2)) : n, thin = line => PLAIN && line.length > 6 ? line.filter((_, i) => i % 2 === 0 || i === line.length - 1) : line;
const board = (g, x0, y0, z0, x1, y1, z1, bevel = .002, more = {}) => g.box([x0, Math.min(y0, y1), z0], [x1, Math.max(y0, y1), z1], {bevel: PLAIN ? 0 : bevel, ...more});
// A flat face with its corner at o. The grain runs along `du`.
const sheet = (g, o, du, dv) => { const k = (cut = (cut + .37) % 1.2); g.quad(o, du, dv, {uv: (s, t) => [t + k, s + k * .6]}); };
// A moulding round a rectangle: corner o, sides a and b, its face along a x b.
// The outline runs from outside in: [how far in, how high].
const frame = (g, o, a, b, line) => g.mould(thin(line).map(([i, h]) => [-i, h]), [o, add(o, a), add(add(o, a), b), add(o, b)], {closed: true, up: unit(cross(a, b))});
// What all fronts have: a bead proud of the frame, a hollow down to a panel.
const SUNK = [[0, 0], [.0008, .0028], [.003, .0042], [.0052, .0032], [.0068, .0002], [.014, -.0022], [.021, -.0062], [.0245, -.0075], [.026, -.0052], [.029, -.0052], [.0305, -.0082]];
const LOW = [[0, 0], [.0008, .0022], [.0026, .0032], [.0045, .0022], [.0055, -.0006], [.0085, -.0028], [.0105, -.0032]];
const WALLS = [[0, 1, 0], [0, 0, 1]];
// A framed front looking along +x: rails, stiles, moulding, panel.
function front(g, x, y0, z0, y1, z1, T, m, line, depth) {
  const [a, b, c, d] = m, w = line.at(-1)[0];
  board(g, x - T, y0, z0, x, a, z1, .0015, {grain: 2}); board(g, x - T, c, z0, x, y1, z1, .0015, {grain: 2});
  board(g, x - T, a, z0, x, c, b, .0015, {grain: 1, skip: '-y+y'}); board(g, x - T, a, d, x, c, z1, .0015, {grain: 1, skip: '-y+y'});
  frame(g, [x, a, b], [0, c - a, 0], [0, 0, d - b], line);
  sheet(g, [x - depth, a + w, b + w], [0, c - a - 2 * w, 0], [0, 0, d - b - 2 * w]);
  sheet(g, [x - T + .002, a, b], [0, 0, d - b], [0, c - a, 0]);
}
// Any outline in x and z, or y and z, with a thickness along the third.
function cutout(g, ring, axis, a, b, skip = 0) {
  const L = v => ([u, w]) => axis === 'y' ? [u, v, w] : [v, u, w], area = ring.reduce((s, q, i) => { const r = ring[(i + 1) % ring.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0); if (area < 0) ring = [...ring].reverse();
  // x, z turns the other way round than y, z.
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)], [out, back] = axis === 'y' ? [lo, hi] : [hi, lo], uv = ([u, w]) => [u + lo, w];
  g.fill(ring, L(out), {uv}); if (skip !== 'back') g.fill(ring, L(back), {flip: true, uv});
  const n = ring.length, dirs = ring.map((q, i) => { const r = ring[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; }), N = v => axis === 'y' ? [v[0], 0, v[1]] : [0, v[0], v[1]];
  ring.forEach((q, i) => {
    const j = (i + 1) % n, r = ring[j], d = dirs[i], soft = e => e[0] * d[0] + e[1] * d[1] > .75 ? [e[0] + d[0], e[1] + d[1]] : d, na = unit(N(soft(dirs[(i + n - 1) % n]))), nb = unit(N(soft(dirs[j]))), t = Math.hypot(r[0] - q[0], r[1] - q[1]);
    if (skip === 'foot' && Math.abs(d[1] + 1) < .01) return;
    const v = [g.vertex(L(out)(q), na, [0, 0]), g.vertex(L(out)(r), nb, [0, t]), g.vertex(L(back)(r), nb, [hi - lo, t]), g.vertex(L(back)(q), na, [hi - lo, 0])];
    g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]);
  });
}
const along = (g, x, y, z, line, n = 12) => g.at(place(x, y, z, 0, {tilt: Math.PI / 2}), () => g.turn(thin(line), few(n)));   // turned, its axis out of the front
const rod = (g, a, b, r, n = 8) => g.tube([a, b], r, few(n), {caps: true});
// Points between the points of a sawn curve, so that it runs round and not in
// flats. Real corners stay corners.
function sawn(ring) {
  if (PLAIN) return ring; const n = ring.length, at = i => ring[(i + n) % n], turn = i => { const [a, b, c] = [at(i - 1), at(i), at(i + 1)], t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); };
  return ring.flatMap((p, i) => { const q = at(i + 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = turn(i) < .85, b = turn(i + 1) < .85; if (l > .05 || !a && !b) return [p];
    const u = a ? at(i - 1) : p, v = b ? at(i + 2) : q; return [p, [0, 1].map(k => (9 * (p[k] + q[k]) - u[k] - v[k]) / 16)]; });
}
// A little brass-founder's screw head on a face looking along +x or +z.
const screw = (g, q, r = .0028, up = false) => { if (PLAIN) return; const f = () => g.turn([[r, 0], [r * .7, r * .35], [.0004, r * .45]], 6); g.at(up ? place(...q) : place(...q, 0, {tilt: Math.PI / 2}), f); };
// The baluster of all the galleries: two bulbs, a neck, a collar at each end.
const BALUSTER = [[.0060, 0], [.0040, .09], [.0078, .22], [.0086, .32], [.0066, .43], [.0031, .53], [.0068, .64], [.0074, .73], [.0042, .87], [.0060, 1]];
const baluster = (g, x, y, z, h) => g.at(place(x, y, z), () => g.turn((PLAIN ? [0, 1, 3, 5, 7, 9].map(i => BALUSTER[i]) : BALUSTER).map(([r, t]) => [r, t * h]), PLAIN ? 5 : 7, {crease: 60}));

// --- what stands still ---------------------------------------------------------
function carcase(g, p) {
  g.mat(WOOD); cut = 0;
  both(s => {
    board(g, 0, s * (W - .020), .286, FACE, s * W, 1.053, .0018, {grain: 2});     // sides
    board(g, 0, s * (W - .020), 0, .2790, s * W, .286, .0015, {grain: 2});
  });
  board(g, .004, -W + .020, .012, .2780, W - .020, .026, 0, {grain: 1, skip: '-y+y'});  // floor of the chamber cupboards
  board(g, .130, -.012, .640, FACE, .035, 1.053, .0018, {grain: 2});             // post between the bays
  board(g, .200, -.022, .286, FACE, .022, .640, 0, {grain: 2});
  board(g, .130, -W + .020, .640, FACE, W - .020, .706, .0015);                // rail over the doors
  board(g, 0, -W + .020, .280, .258, W - .020, .292, 0); board(g, .02, -.008, .02, .24, .008, .280, 0, {grain: 0});
  sheet(g, [.006, -W + .02, .006], [0, 2 * W - .04, 0], [0, 0, .69]);         // back
  // The bold roll over the foot, with its fillets.
  const roll = [[.250, .2875], [.262, .2875], [.272, .2868], [.283, .2838], [.293, .2775], [.3005, .2685], [.3050, .2570], [.3060, .2465], [.3045, .2365], [.3005, .2290], [.3005, .2195], [.2985, .2165], [.2985, .2100], [.250, .2100]];
  g.loft(roll.slice(1, 13).reverse().map(([x, z]) => [[x, -W - .002, z], [x, W + .002, z]]), {creaseRow: [1, 2, 3], uv: (i, j) => [i * .012, j * 1.02]});
  both(s => cutout(g, roll, 'y', s * (W + .002), s * (W - .016)));
  // Writing bay: a panel close behind the front, in a small bead, on it the slides of the stays.
  sheet(g, [.243, -.488, .706], [0, .476, 0], [0, 0, .347]);
  frame(g, [.243, -.488, .737], [0, .476, 0], [0, 0, .316], [[0, .009], [.004, .009], [.006, .0066], [.009, .0066], [.011, .003], [.015, .0004]]);
  // Basin bay: white enamelled sheet, back, cheeks, head, and the trough below.
  g.mat(ENAMEL); const [y0, y1, z0, z1] = [.035, .478, .700, 1.0535];
  g.quad([.1012, y0, .886], [0, y1 - y0, 0], [0, 0, z1 - .886]); g.quad([.100, y0, z0], [0, y1 - y0, 0], [0, 0, .186]);
  g.quad([.1012, y1, .886], [0, y0 - y1, 0], [-.0012, 0, 0]);
  g.quad([.100, y0, z0], [0, 0, z1 - z0], [.152, 0, 0]); g.quad([.100, y1, z0], [.152, 0, 0], [0, 0, z1 - z0]); g.quad([.100, y0, z1], [0, y1 - y0, 0], [.152, 0, 0]);
  // The trough falls to a round outlet with a strainer.
  const c = [.165, BAY, .676], rim = [[.252, y0], [.252, (y0 + y1) / 2 - .1], [.252, (y0 + y1) / 2 + .1], [.252, y1], [.100, y1], [.100, (y0 + y1) / 2 + .1], [.100, (y0 + y1) / 2 - .1], [.100, y0]].map(([x, y]) => [x, y, z0 + .008]), hole = rim.map(q => { const d = Math.atan2(q[0] - c[0], q[1] - c[1]); return [c[0] + .024 * Math.sin(d), c[1] + .024 * Math.cos(d), c[2]]; });
  g.loft([rim, hole], {closeU: true, flip: true, creaseCol: [0, 3, 4, 7]});
  g.mat('store/rubber-black'); g.at(place(...c), () => g.turn([[.0225, -.004], [.0005, -.004]].reverse().map(([r, z]) => [r, z]), 12)); g.mat(PLATE); g.at(place(...c), () => g.turn([[.025, .001], [.022, .002], [.0215, -.003]], 14)); for (const k of [-1, 0, 1]) rod(g, [c[0] - .022, c[1] + k * .011, c[2]], [c[0] + .022, c[1] + k * .011, c[2]], .0016, 5);
  both(s => { for (const z of [.80, .93, 1.035]) screw(g, [.1018, s > 0 ? y1 - .008 : y0 + .008, z], .0022); });
  // Hooks on which the enamelled tray turns, one in each back corner.
  both(s => { const y = s > 0 ? y1 + .004 : y0 - .004; g.mat(PLATE); board(g, .2525, y - .004, .742, .258, y + .004, .782, .001); });
  // Under the basin the waste tank with its funnel. Behind the left door a shelf's room.
  g.mat(ZINC); board(g, .030, .050, .294, .215, .470, .560, .006); g.at(place(c[0] - .02, BAY, .560), () => g.turn([[.022, 0], [.022, .02], [.050, .052], [.052, .052]], 14)); g.at(place(c[0] - .02, BAY, .560), () => g.turn([[.022, 0], [.022, .02], [.050, .052], [.052, .052]].reverse(), 14));
  g.tube([[.215, .43, .330], [.232, .43, .330], [.238, .43, .322], [.238, .43, .312]], .007, 8, {caps: true}); g.mat(PLATE); rod(g, [.226, .43, .337], [.226, .43, .352], .003, 6); rod(g, [.226, .416, .352], [.226, .444, .352], .003, 6);
  tap(g, p); dishes(g);
  // Keeps for the pins of the flaps: a small winged plate on each side, and hinges.
  both(s => {
    // A turn button: plate, post, two leaf-shaped wings upright, a nose to take hold of.
    const y = s * W; g.mat(PLATE); board(g, .2360, y, 1.0165, .2495, y + s * .0020, 1.0365, .0008);
    g.at(place(.2428, y + s * .0020, 1.0265, s * Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.0062, 0], [.0056, .0018], [.0036, .0030], [.0034, .0062], [.0050, .0072], [.0048, .0096], [.0030, .0110], [.0024, .0140], [.0036, .0160], [.0034, .0178], [.0004, .0188]], 9));
    both(k => cutout(g, [[.0012, .0030], [.0055, .0085], [.0066, .0135], [.0040, .0165], [0, .0150], [-.0040, .0165], [-.0066, .0135], [-.0055, .0085], [-.0012, .0030]].map(([u, v]) => [.2428 + u, 1.0265 + k * v]), 'y', y + s * .0066, y + s * .0094));
    // Keep for the bolt of the door.
    board(g, .240, y, .598, .2495, y + s * .002, .618, .0007);
  });
  g.mat(PLATE);
  for (const [a, b] of [[-.4640, -.4110], [-.1165, -.0635]]) { board(g, .2432, a, .7372, .2527, b, .7580, .0006, {skip: '-x'}); for (const t of [.2, .5, .8]) screw(g, [.2527, mix(a, b, t), .748], .0024); }
  for (const y of [-.4735, -.0205]) board(g, .2430, y - .004, .892, .2452, y + .004, 1.040, .0005, {skip: '-x'});
}

// The gallery under the ledge, the boxes of the drawers, shelves and scrolls.
function upper(g) {
  g.mat(WOOD);
  board(g, .010, -W - .001, 1.053, .2535, W + .001, 1.0695, .0032); board(g, .2375, -W + .021, 1.1075, .2520, W - .021, 1.1178, .0025, {skip: '-y+y'});
  // The panel stands close behind the rail: in E 90 the spindles are mirrored in it.
  sheet(g, [.2120, -W + .02, 1.0695], [0, 2 * W - .04, 0], [0, 0, .135]);
  const S = [[.135, 1.2040], [.2620, 1.2040], [.2635, 1.2010], [.2620, 1.1975], [.2585, 1.1955], [.2585, 1.1905], [.2510, 1.1880], [.2410, 1.1810], [.2330, 1.1700], [.2305, 1.1580], [.2330, 1.1460], [.2400, 1.1370], [.2490, 1.1330], [.2535, 1.1300], [.2545, 1.1240], [.2545, 1.0695], [.135, 1.0695]];
  for (const [a, b] of [[-W, -W + .021], [-.0115, .0095], [W - .021, W]]) cutout(g, S, 'y', a, b, 'foot');
  both(s => board(g, 0, s * (W - .020), 1.0695, .135, s * W, 1.204, 0, {skip: '-z+z-x', grain: 2}));
  for (let i = 0; i < 10; i++) both(s => baluster(g, .2445, s * (.483 - i * .0516) - (s > 0 ? 0 : 0), 1.0695, .038));
  board(g, 0, -W - .006, 1.2040, .2700, W + .006, 1.2165, .0048);
  both(s => {
    const B = (x0, a, z0, x1, b, z1, bev, more) => board(g, x0, s * a, z0, x1, s * b, z1, bev, more);
    // Box of the drawer: open in front, the inner cheek is the standard of the glass.
    B(0, .490, 1.2165, FACE, W, 1.3130, .0015, {grain: 0, skip: '-z+z-x'}); sheet(g, [.006, s > 0 ? .268 : -.490, 1.2165], [0, .222, 0], [0, 0, .0965]);
    B(0, .262, 1.3130, .2700, .514, 1.3250, .0042); B(0, .262, 1.4995, .2550, .4745, 1.5105, .0040);
    // Rails: along the front and back to the wall.
    for (const [x, y, z] of [[.2690, .5130, 1.3632], [.2540, .4735, 1.5590]]) { B(x - .0145, .268, z, x, y, z + .0115, .0036); B(.014, y - .0145, z, x - .0145, y, z + .0115, .0036, {skip: '+x'}); }
    for (const y of [.332, .411]) baluster(g, .2618, s * y, 1.3250, .0382); for (const x of [.2618, .190, .118, .046]) baluster(g, x, s * .5055, 1.3250, .0382);
    for (const y of [.322, .391]) baluster(g, .2468, s * y, 1.5105, .0485); for (const x of [.2468, .180, .113, .046]) baluster(g, x, s * .4662, 1.5105, .0485);
    // Scrolled boards flat against the wall.
    const m = r => r.map(([y, z]) => [s * y, z]);
    const top = [[.268, 1.5105], [.476, 1.5105], [.478, 1.600], [.4775, 1.614], [.470, 1.630], [.456, 1.640], [.441, 1.6435], [.418, 1.6440], [.394, 1.650], [.371, 1.666], [.352, 1.690], [.337, 1.717], [.325, 1.745], [.3175, 1.775], [.3145, 1.797], [.3180, 1.8035], [.3265, 1.8070], [.3325, 1.8150], [.3330, 1.8260], [.3270, 1.8375], [.3140, 1.8440], [.3000, 1.8500], [.2890, 1.8580], [.2880, 1.8710], [.268, 1.8710]];
    const low = [[.268, 1.3250], [.512, 1.3250], [.5150, 1.392], [.5130, 1.411], [.5020, 1.4270], [.4840, 1.4360], [.4660, 1.4420], [.4530, 1.4530], [.4470, 1.4690], [.4500, 1.4880], [.4620, 1.5000], [.268, 1.5000]];
    cutout(g, m(sawn(top)), 'x', 0, .014, 'back'); cutout(g, m(sawn(low)), 'x', 0, .014, 'back');
    // The eye of the scroll, and the sunk line that follows its edge.
    along(g, .014, s * .3180, 1.8220, [[.0075, 0], [.0070, .0018], [.0045, .0010], [.0030, .0024], [.0004, .0032]], 10);
    g.tube([[.290, 1.612], [.290, 1.790], [.303, 1.783], [.3085, 1.755], [.319, 1.722], [.335, 1.692], [.352, 1.668]].map(([y, z]) => [.0147, s * y, z]), .0012, 4);
    // The standard: a board from the wall, with a rounded horn over the glass.
    cutout(g, [[0, 1.2165], [.2500, 1.2165], [.2500, 1.7900], [.2560, 1.7940], [.2640, 1.8060], [.2680, 1.8220], [.2680, 1.8480], [.2640, 1.8650], [.2560, 1.8780], [.2440, 1.8860], [.2280, 1.8880], [.2080, 1.8860], [0, 1.8680]], 'y', s * .2520, s * .2680, 'foot');
  });
  board(g, 0, -.252, 1.8480, .2480, .252, 1.8600, 0);
  // Fresh-water tank behind the glass: a lid to fill it, a pipe down to the tap.
  g.mat(ZINC); board(g, .012, -.236, 1.2260, .232, .236, 1.7300, .008); g.at(place(.120, 0, 1.7300), () => g.turn([[.055, 0], [.055, .014], [.060, .016], [.060, .022], [.012, .027], [.012, .036], [.0005, .038]], 16)); g.mat(PLATE); along(g, .232, -.200, 1.245, [[.010, 0], [.009, .004], [.0005, .006]], 8);
}

// One tap: a barrel on a round plate, a straight spout, a lever with a ball, a cap under it.
function tap(g, p) {
  g.mat(PLATE); const y = BAY, z = .915;
  along(g, .1012, y, z, [[.0215, 0], [.0215, .0016], [.0190, .0042], [.0125, .0065], [.0100, .0085], [.0088, .014], [.0092, .030]], 26);
  g.at(place(.138, y, 0), () => g.turn([[.0005, .8740], [.0060, .8748], [.0098, .8785], [.0108, .8830], [.0098, .8872], [.0066, .8898], [.0072, .8915], [.0130, .8945], [.0158, .9010], [.0168, .9100], [.0162, .9200], [.0136, .9275], [.0108, .9310], [.0116, .9325], [.0116, .9358], [.0080, .9370]], few(26)));
  // What the hand turns: a short spindle, a small cap, a thin bar with a ball at each end.
  p.move('tap', () => {
    g.at(place(.138, y, 0), () => g.turn([[.0050, .9365], [.0046, .9400], [.0062, .9412], [.0072, .9440], [.0066, .9475], [.0046, .9500], [.0030, .9512], [.0022, .9526], [.0004, .9532]], 14));
    const u = [Math.cos(.45), Math.sin(.45), 0], q = [.138, y, .9444], end = k => add(q, mul(u, k * .0225));
    g.tube([end(-1), add(q, mul(u, -.007)), add(q, mul(u, .007)), end(1)], t => t > .3 && t < .7 ? .0032 : .0024, 8); ball(g, end(-1), .0048); ball(g, end(1), .0048);
  });
  // The spout: thick, a little drooping, open at the end.
  const line = [[.146, .9135], [.166, .9135], [.186, .9115], [.208, .9070], [.228, .9010], [.243, .8950]].map(([x, h]) => [x, y, h]); g.tube(line, t => t < .1 ? .0098 : t > .9 ? .0090 : .0080, few(18));
  const M = few(18), e = line.at(-1), d = unit(sub(e, line.at(-2))), n = [d[2], 0, -d[0]], ring = (r, k) => Array.from({length: M}, (_, i) => { const a = i / M * TAU; return add(add(e, mul(d, k)), add([0, r * Math.cos(a), 0], mul(n, r * Math.sin(a)))); });
  g.loft([ring(.0090, 0), ring(.0082, .0012), ring(.0066, .0006), ring(.0060, -.012)], {closeU: true, creaseRow: [1, 2]}); g.mat('store/rubber-black'); g.loft([ring(.0060, -.010), ring(.0002, -.010)], {closeU: true});
}

// Soap dishes, one on each side: a trough with a back cut in two waves.
function dishes(g) {
  both(s => {
    const y0 = BAY + s * .0785, X = .1012;
    // Half outline from the wall round the front: a rounded oblong.
    const loop = (w, d, z, x = X + .004) => { const r = .020, P = [[x, -w]]; for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; P.push([x + d - r + r * Math.sin(a), -w + r - r * Math.cos(a)]); } return [...P, ...[...P].reverse().map(([u, v]) => [u, -v])].map(([u, v]) => [u, y0 + v, z]); };
    g.mat(WARE);
    const rows = [loop(.0495, .0400, .8660), loop(.0525, .0430, .8685), loop(.0580, .0480, .8850), loop(.0628, .0525, .9000), loop(.0640, .0538, .9035), loop(.0628, .0528, .9055), loop(.0605, .0505, .9050), loop(.0590, .0490, .9010), loop(.0545, .0445, .8850), loop(.0500, .0400, .8740)];
    g.loft(rows, {creaseRow: [], uv: (i, j) => [j * .01, i * .01]});
    const cap = (row, up) => { const L = row, m = L.length / 2; for (let i = 0; i < m - 1; i++) { const q = [L[i], L[i + 1], L[L.length - 2 - i], L[L.length - 1 - i]], v = q.map(r => g.vertex(r, [0, 0, up], [r[0], r[1]])); if (up > 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } } };
    cap(rows[0], -1); cap(rows.at(-1), 1);
    // The back: two waves, a screw through each.
    const B = [[-.0500, .8670], [.0500, .8670], [.0640, .9035]]; for (let i = 0; i <= 14; i++) { const t = 1 - i / 7; B.push([t * .064 * (i === 0 || i === 14 ? .995 : 1), .9080 + .0265 * (1 - Math.abs(t) ** 5) ** .6 * (.86 + .14 * Math.cos((Math.abs(t) - .5) * TAU))]); } B.push([-.0640, .9035]);
    cutout(g, B.map(([y, z]) => [y0 + y, z]), 'x', X, X + .0045, 'back');
    both(k => { g.mat('store/rubber-black'); const q = [X + .0048, y0 + k * .029, .9215]; g.quad([q[0], q[1] - .0022, q[2] - .0040], [0, .0044, 0], [0, 0, .0095]); g.mat(PLATE); screw(g, [q[0], q[1], q[2] - .0015], .0036); });
    g.mat(LINE); g.loft([loop(.0637, .0535, .8995), loop(.0645, .0543, .9026)], {uv: (i, j) => [i * .003, j * .01]});
  });
}

// --- the writing flap and its stays ----------------------------------------------
function flap(g, p) {
  const [a, b] = [-.497, -.0085];
  p.move('flap', () => {
    g.mat(WOOD); board(g, .2500, a, .7080, .5800, b, .7350, .0032);
    // Its outer face, seen when it is shut: a sunk panel as on the doors, inferred.
    frame(g, [.292, a + .045, .7080], [0, b - a - .09, 0], [.246, 0, 0], LOW.map(([i, h]) => [i, Math.max(0, h)]).slice(0, 5));
    grip(g, .560, (a + b) / 2, .7080);
    g.mat(PLATE); for (const [q, r] of [[-.4640, -.4110], [-.1165, -.0635]]) { board(g, .2540, q, .7345, .2790, r, .7359, .0006, {skip: '-z'}); for (const t of [.2, .5, .8]) screw(g, [.270, mix(q, r, t), .7359], .0024, true); rod(g, [.2552, q, .7360], [.2552, r, .7360], .0028, 8); }
    // Lugs for the stays, and the bolt whose pin keeps the flap shut.
    for (const y of [-.4735, -.0205]) { board(g, E0[0] - .018, y - .0055, .7350, E0[0] + .012, y + .0055, .7368, .0006, {skip: '-z'}); g.at(place(E0[0], y, .7368), () => g.turn([[.0040, 0], [.0036, .0050], [.0004, .0062]], 8)); }
    bolt(g, .5525, a, .7350, -1);
  });
  g.mat(PLATE);
  for (const y of [-.4735, -.0205]) {
    p.move('stay-head', () => { board(g, P0[0] - .0035, y - .0050, P0[1] - .008, P0[0] + .0025, y + .0050, P0[1] + .012, .0010); });
    const arm = (A, B, r) => { const q = [A[0], y, A[1]], w = [B[0], y, B[1]], d = unit(sub(w, q)); g.tube([q, add(q, mul(d, .004)), add(q, mul(d, .010)), sub(w, mul(d, .010)), sub(w, mul(d, .004)), w], t => t < .1 || t > .9 ? r * 1.25 : r, 8, {caps: true}); ball(g, q, r * 1.75); };
    p.move('stay-upper', () => arm(P0, J0, .0031)); p.move('stay-lower', () => { arm(J0, E0, .0027); });
  }
}
const ball = (g, q, r) => g.at(place(...q), () => g.turn(Array.from({length: 7}, (_, i) => { const a = -Math.PI / 2 + i / 6 * Math.PI; return [Math.max(.0002, r * Math.cos(a)), r * Math.sin(a)]; }), few(12)));
// Bolt lying on a flap near its free edge; the pin stands out over the end.
function bolt(g, x, y, z, s) { g.mat(PLATE); board(g, x - .0065, y - s * .001, z, x + .0065, y - s * .030, z + .0022, .0006, {skip: '-z'}); g.tube([[x, y - s * .024, z + .0048], [x, y + s * .0145, z + .0048]], .0027, 8, {caps: true}); rod(g, [x, y - s * .018, z + .004], [x, y - s * .018, z + .0115], .0022, 6); board(g, x - .0052, y - s * .003, z, x + .0052, y - s * .009, z + .0085, .0014, {skip: '-z'}); }
// Half-moon grip on the under side of a flap, open towards the free edge.
function grip(g, x, y, z) {
  g.mat(PLATE); const R = .0215, row = k => Array.from({length: 11}, (_, j) => { const a = Math.PI + j / 10 * Math.PI, e = k / 4 * Math.PI / 2; return [x + R * .80 * Math.sin(a) * Math.cos(e), y + R * Math.cos(a) * Math.max(.02, Math.cos(e)), z - .0105 * Math.sin(e)]; });
  g.loft([0, 1, 2, 3, 4].map(row), {both: true, uv: (i, j) => [i * .004, j * .004]}); board(g, x - .0005, y - R - .003, z - .0016, x + .0030, y + R + .003, z, .0005);
}

// --- the tray with the basin ----------------------------------------------------------
function basin(g, p) {
  const [a, b] = [.0210, .5170];
  p.move('tray', () => {
    g.mat(WOOD);
    board(g, .5740, a, .7060, .6000, b, .7720, .0026, {grain: 1}); board(g, .5760, a + .001, .7025, .5975, b - .001, .7065, 0, {skip: '-x-z+z'}); board(g, .5740, a, .6830, .6000, b, .7030, .0040, {grain: 1});
    for (const [q, r] of [[a, a + .026], [b - .026, b]]) board(g, .2560, q, .6880, .5745, r, .7720, .0024, {grain: 0, skip: '+x'});
    sheet(g, [.2560, a + .02, .6890], [0, b - a - .04, 0], [.320, 0, 0]); sheet(g, [.2570, a + .02, .6890], [0, 0, .052], [0, b - a - .04, 0]);
    frame(g, [.300, a + .046, .6890], [0, b - a - .092, 0], [.240, 0, 0], LOW.map(([i, h]) => [i, Math.max(0, h)]).slice(0, 5)); grip(g, .584, (a + b) / 2, .6830);
    enamel(g, a + .026, b - .026); bowl(g);
    // Folded straps along the outer cheek, as on H1798, and the pin that locks it shut.
    g.mat(PLATE); for (const [s, y] of [[-1, a], [1, b]]) {
      for (const [z, l] of [[.7350, .135], [.7180, .150]]) { board(g, .2620, y, z - .0045, .2620 + l, y + s * .0024, z + .0045, .0008); g.at(place(.2620 + l - .006, y + s * .0024, z, s * Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.0056, 0], [.0050, .0022], [.0004, .0034]], 8)); }
      board(g, .5700, y, .7120, .5900, y + s * .0018, .7320, .0006); g.at(place(.5800, y + s * .0018, .7220, s * Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[.0050, 0], [.0036, .0020], [.0034, .0060], [.0024, .0078], [.0004, .0084]], 9));
    }
  });
}
// White enamelled sheet lining the tray, with an ear in each back corner.
function enamel(g, y0, y1) {
  g.mat(ENAMEL); const [x0, x1, z, h] = [.2600, .5745, .7565, .7695], e = .007, R = (d, k) => [[x0 + d, y0 + d, k], [x1 - d, y0 + d, k], [x1 - d, y1 - d, k], [x0 + d, y1 - d, k]];
  g.quad([x0 + e, y0 + e, z], [x1 - x0 - 2 * e, 0, 0], [0, y1 - y0 - 2 * e, 0]);
  const out = R(0, h + .0035), top = R(.0022, h + .0035), rows = [out, top, R(.0030, h), R(.0042, z + .003), R(e, z)];
  g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: [1]});
  for (const [y, s] of [[y0, 1], [y1, -1]]) { g.at(place(.274, y + s * .014, .7700), () => g.turn([[.0005, .0030], [.0110, .0030], [.0125, .0014], [.0125, -.007]].reverse(), 12)); g.mat('store/rubber-black'); g.at(place(.274, y + s * .014, .7731), () => g.turn([[.0034, 0], [.0004, .0002]], 8)); g.mat(ENAMEL); }
  // Two dark screws hold the sheet down at the front, one on each side of the bowl.
  g.mat('store/gunmetal'); for (const y of [.112, .345]) g.at(place(.5715, y, h + .0034), () => g.turn([[.0068, 0], [.0062, .0014], [.0038, .0028], [.0005, .0034]], 9));
}
// The bowl. The rim climbs from the front to a broad lip at the back: when the
// tray is folded up the water leaves over it. A dark line follows the inner edge.
function bowl(g) {
  const N = PLAIN ? 28 : 72, CX = .4370, CY = .2640, AX = .1400, AY = .1885, FOOT = .7570;
  // The columns stand closer together at the back, where the lip rises.
  const at = i => { const u = i / N * TAU, t = u + .5 * Math.sin(u), c = Math.cos(t), s = Math.sin(t), y = s * AY, back = smooth(.15, -.55, c), hump = back * (1 - smooth(.010, .122, Math.abs(y))); return {c, s, hump, rim: .8545 + .0175 * smooth(1, -.75, c) + .0240 * hump}; };
  const cols = Array.from({length: N}, (_, i) => at(i));
  // k: size against the outline of the rim; z: height, by the rim of this column.
  const ring = f => cols.map(q => { const [k, z, dx = 0] = f(q); return [CX + (AX * k) * q.c + dx, CY + AY * k * q.s, z]; });
  const H = (q, t) => mix(FOOT, q.rim, t), thick = q => mix(.108, .026, q.hump);
  const outer = [[.725, 0], [.765, .025], [.825, .095], [.893, .220], [.945, .370], [.976, .530], [.993, .680], [1.001, .820], [1.004, .920]].map(([k, t]) => ring(q => [k, H(q, t)]));
  // A round roll: highest a third of the way in, then falling over to the inside.
  const lip = [[0, -.0034], [.10, -.0010], [.30, 0], [.55, -.0004], [.78, -.0022], [.93, -.0046], [1, -.0078]].map(([k, z]) => ring(q => [1.0 - thick(q) * k, q.rim + z]));
  // Inside: a plain band, a small undercut, then the round of the bowl. At the
  // back a smooth slope runs up to the lip instead.
  const LOWEST = .7690, inner = [[.116, .013, .046], [.120, .023, .062], [.104, .030, .086], [.140, .042, .130], [.225, .057, .205], [.360, .070, .340], [.560, .080, .560], [.780, .0845, .780]].map(([k, d, r]) => ring(q => [1 - mix(k, r, q.hump), Math.max(LOWEST, q.rim - d * (1 + .28 * q.hump) + .002 * q.hump - (q.rim - .8545) * smooth(.024, .08, d) * (1 - q.hump * .2))]));
  const mid = ring(() => [.0008, LOWEST]);
  g.mat(WARE); g.loft([...thin(outer), ...thin(lip), ...thin(inner), mid], {closeU: true, uv: (i, j) => [j * .02, i * .02]});
  // The line lies on the inner fall of the roll, .3 mm proud: from the front the roll hides it.
  g.mat(LINE); g.loft([[.84, -.0027], [.93, -.0043], [.985, -.0066]].map(([k, z]) => ring(q => [1.0 - thick(q) * k - .0012, q.rim + z])), {closeU: true, uv: (i, j) => [i * .002, j * .02]});
}

// --- the looking glass ------------------------------------------------------------------
function glass(g, p) {
  p.move('glass', () => {
    const X = .2620, z0 = 1.2180, z1 = 1.8900, a = .2500, w = .0475; g.mat(WOOD);
    frame(g, [X, -a, z0], [0, 2 * a, 0], [0, 0, z1 - z0], [[0, -.006], [0, .0240], [.0025, .0275], [.0070, .0280], [.0095, .0262], [.0100, .0205], [.0155, .0205], [.0162, .0240], [.0185, .0258], [.0208, .0240], [.0216, .0190], [.0270, .0160], [.0325, .0115], [.0350, .0105], [.0356, .0140], [.0385, .0152], [.0415, .0136], [.0425, .0090], [.0465, .0070], [w, .0050]]);
    g.quad([X - .006, -a, z0], [0, 0, z1 - z0], [0, 2 * a, 0]);
    g.mat(GLASS); const B = .0095; frame(g, [X, -a + w - .0005, z0 + w - .0005], [0, 2 * (a - w) + .001, 0], [0, 0, z1 - z0 - 2 * w + .001], [[0, .0049], [B, .0056]]);
    g.quad([X + .0056, -a + w - .0005 + B, z0 + w - .0005 + B], [0, 2 * (a - w - B) + .001, 0], [0, 0, z1 - z0 - 2 * w - 2 * B + .001]);
    // Two small wooden knobs to draw the glass forward; they take the light as the frame does.
    both(s => { g.mat(WOOD); along(g, X + .0115, s * .2240, ZK, [[.0056, 0], [.0042, .0050], [.0040, .0110], [.0070, .0135], [.0088, .0170], [.0090, .0205], [.0070, .0240], [.0005, .0255]], 12); g.mat(PLATE); rod(g, [.2745, s * .1480, 1.2195], [.2745, s * .1900, 1.2195], .0034, 8); });
  });
}

// --- drawers, doors and lockers ------------------------------------------------------------
function drawer(g, p, s) {
  p.move(s < 0 ? 'drawer-left' : 'drawer-right', () => {
    const X = .2545, [a, b] = s < 0 ? [-.4885, -.2700] : [.2700, .4885], [c, d] = s < 0 ? [-.4830, -.2755] : [.2755, .4830]; g.mat(WOOD);
    front(g, X, a, 1.2185, b, 1.3110, .016, [c, 1.2275, d, 1.3045], LOW, .0032);
    // The box: sides, foot and back, of thinner stuff.
    for (const y of [a + .002, b - .009]) board(g, .040, y, 1.2210, X - .014, y + .007, 1.2960, 0, {grain: 0}); board(g, .040, a + .008, 1.2210, .047, b - .008, 1.2900, 0); g.quad([.044, a + .008, 1.2260], [X - .058, 0, 0], [0, b - a - .016, 0]); g.quad([.044, a + .008, 1.2215], [0, b - a - .016, 0], [X - .058, 0, 0]);
    // Turned knob of the same wood, 27 mm: a rim and a dimple in its face (E 90, right-hand drawer).
    along(g, X - .0032, s * .3735, 1.2635, [[.0100, 0], [.0096, .0016], [.0062, .0034], [.0056, .0080], [.0084, .0108], [.0128, .0136], [.0136, .0164], [.0130, .0190], [.0108, .0206], [.0082, .0198], [.0060, .0194], [.0042, .0208], [.0004, .0216]], 16);
  });
}
function door(g, p, s) {
  p.move(s < 0 ? 'door-left' : 'door-right', () => {
    const X = .2665, L = .024, R = .5045, c = .0670, d = .4650, Y = (a, b) => s < 0 ? [-b, -a] : [a, b], [a, b] = Y(L, R), [m, n] = Y(c, d); g.mat(WOOD);
    front(g, X, a, .3000, b, .6370, .020, [m, .3400, n, .5850], SUNK, .0082);
    g.mat(PLATE); for (const [q, r] of [[.0635, .1160], [.4115, .4640]]) { rod(g, [X + .0015, s * q, .2985], [X + .0015, s * r, .2985], .0036, 8); for (const t of [q, r]) rod(g, [X + .0015, s * (t - .001), .2985], [X + .0015, s * (t + .001), .2985], .0044, 8); }
    // Spring bolts at the two upper corners: a plate on the edge, a pin to draw it by.
    for (const y of [s * .0400, s * .4860]) { board(g, X - .013, y - .0150, .6368, X - .003, y + .0150, .6388, .0006); rod(g, [X - .008, y, .6385], [X - .008, y, .6460], .0024, 6); }
  });
}
function locker(g, p, s) {
  p.move(s < 0 ? 'locker-left' : 'locker-right', () => {
    const X = .3000, Y = (a, b) => s < 0 ? [-b, -a] : [a, b], [a, b] = Y(.0015, .5085), [m, n] = Y(.0670, .4650); g.mat(WOOD);
    front(g, X, a, .0060, b, .2095, .020, [m, .0540, n, .1680], LOW, .0032);
    // China knob with a winged brass turn behind it.
    const y = s * .2620, z = .1935; g.mat(PLATE); along(g, X, y, z, [[.0085, 0], [.0080, .0020], [.0050, .0032], [.0042, .0125]], 12);
    both(k => { const w = [[.0010, .0015], [.0070, .0110], [.0125, .0165], [.0150, .0150], [.0135, .0090], [.0105, .0055], [.0125, .0005], [.0060, -.0030]].map(([u, v]) => [y + k * u, z + .0015 + v]); cutout(g, w, 'x', X + .0035, X + .0062); });
    g.mat(WARE); along(g, X + .0095, y, z - .0035, [[.0060, 0], [.0085, .0020], [.0140, .0065], [.0158, .0110], [.0150, .0155], [.0110, .0190], [.0050, .0205], [.0004, .0208]], 16);
  });
}
