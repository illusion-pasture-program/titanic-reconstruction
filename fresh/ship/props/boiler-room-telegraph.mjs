// The boiler room telegraph of Evershed & Vignoles: a two-faced box over the
// heads of the firemen, with four windows to a face. One order is lit at a
// time, and a bell rings when it changes. crew/props/boiler-room-telegraph.md.
//
// NOT Kilroy's stoking indicator, by the same makers and in the same place.
// That is a round drum lettered FIRE FURNACE No with ONE small round window
// and a number. This one is a tall box with FOUR oblong windows and words.
//
// Millimetres, as fitted to the photograph: x out of the wall, y to the right
// hand of whoever looks at it, z from the middle of the top window, down
// negative.
// MID brings the origin to the middle of the case.
import {place} from '../core.mjs';

const MID = 205, PITCH = 101.6, TAU = Math.PI * 2, U = .001;
const mm = ([x, y, z]) => [x * U, y * U, (z + MID) * U];
// The photograph shows it new, in pale paint. Here it has hung over the fires.
// GLASS is a window that is not lit: ground glass with soot on it, in Fig. 69 a
// dull grey like the paint. The store's clean ground glass outshines the order.
const PAINT = 'store/white-sooted',BRASS = 'store/brass-dull', DARK = 'store/bronze-dark',GLASS = 'store/grey-paint',INK = 'store/ink-black', LEAD = 'store/lead';

const ORDERS = ['STOP', 'SLOW', 'HALF', 'FULL'];
// What comes through the glass, and how strongly it lights the stokehold.
const LIGHT = {STOP: {mat: 'red', color: [1, .045, .015], power: .045}, SLOW: {mat: 'blue', color: [.08, .25, 1], power: .035}, HALF: {mat: 'green', color: [.08, .85, .22], power: .045}, FULL: {mat: 'white', color: [1, .78, .52], power: .11}};

// The plane of the screws of a face, seen from above: its middle, and the way
// it looks. Measured: 56.5 degrees round from the front.
const FACE = {o: [139.8, 81.9], n: [.552, .834]};

export default {
  name: 'boiler-room-telegraph', label: 'Boiler room telegraph, with its bell',
  evidence: 'The Shipbuilder 1911, Fig. 69 (receiver, right) and p. 64; Evershed & Vignoles advertisement in the same number; F. Barrett, British inquiry q1860-1862 and US inquiry day 18, the second taken beside the instrument on board Olympic',
  status: 'maker', ship: 'Olympic',
  note: 'Case, windows, plates, glands and lugs measured from the makers’ photograph; scale from the makers’ drawings of the instrument beside it, within a tenth. Red, blue and white from Barrett. Inferred: green for HALF, the paint, the top lug behind the case, and the whole form of the bell, of which only the ringing is known.',
  mount: 'wall', up: 2.3, budget: 9000, wear: 5,
  material: PAINT,
  options: {order: 'FULL', cable: 0}, // order: STOP, SLOW, HALF, FULL or none. cable: metres of lead cable up the wall from the lower gland
  joints: {wire: mm([25, -4, -524]), side: mm([25, -184, -415])},
  look: [.12, .04, .02],
  as: {'machinery/telegraph-box': {at: [0, 0, 0], turn: 0}},
  moving: {hammer: {how: 'turn', at: mm([34, -292, -452]), axis: [-1, 0, 0], from: 0, to: 2.1, rest: 0}},
  photos: [{file: 'evidence/magazine/figures/p0257_fig_69.jpg', crop: [840, 80, 1500, 1360], note: 'The receiver, Fig. 69', light: 'day', shift: true, points: points()}],

  draw(g, p) {
    const {order, cable} = p.with;
    if (order !== 'none' && !ORDERS.includes(order)) throw Error(`order is one of ${ORDERS.join(', ')} or none, not ${order}`);
    g.step = .16;
    body(g); for (const s of [1, -1]) face(g, s, order);
    lugs(g); terminals(g, p); glands(g);
    if (cable) riser(g, cable);
    ringer(g, p);
  },
};

// Where the camera of Fig. 69 saw the screws of the windows and of the cover.
function points() {
  const px = [[961.5, 197.5, 1083.5, 159, 1320, 165, 1385.5, 206], [961.5, 360, 1083.5, 327.5, 1321, 331, 1386, 366], [961.5, 404, 1083.5, 374, 1321, 381, 1386.5, 409], [961.5, 563.5, 1085, 539, 1321.5, 543.5, 1386.5, 566.5], [962.5, 606.5, 1085, 586.5, 1321.5, 590, 1387.5, 614], [962.5, 771, 1085, 754, 1322.5, 758.5, 1388.5, 772.5], [962.5, 815, 1085, 804, 1321.5, 802.5, 1388.5, 817.5], [962.5, 977.5, 1085, 972.5, 1324, 971.5, 1389.5, 976]];
  const at = [[102.2, -106.8], [177.3, -57.1], [177.3, 57.1], [102.2, 106.8]], out = [];
  px.forEach((r, i) => { const z = -(i >> 1) * PITCH + (i % 2 ? -39.7 : 39.7); at.forEach(([x, y], j) => out.push([...mm([x, y, z]), r[j * 2], r[j * 2 + 1]])); });
  [[-106.6, -381, 952, 1052], [0, -381, 1160, 1051], [106.6, -381, 1364, 1051], [-106.6, -448.5, 952, 1184], [0, -448.5, 1160, 1183], [106.6,-448.5, 1365, 1183]].forEach(([y, z, a, b]) => out.push([...mm([49.5, y, z]), a, b]));
  return out;
}

// The skin of a loft lies on it straight and in true size, whatever its shape.
// Its rows are in metres, x out of the wall.
function skin(g, rows, more) {
  const at = (i, j) => rows[i][j % rows[i].length];
  g.loft(rows, {uv: (i, j) => { const [x, y, z] = at(i, j); return [y + x, z + .6 * x]; }, ...more});
}
// Turned work in millimetres about local z, foot first, the outside to the
// right. A profile that ends on the axis is closed with a flat fan.
function spin(g, profile, n, crease = 40) {
  const shut = profile.at(-1)[0] === 0, line = shut ? profile.slice(0, -1) : profile, sharp = [];
  for (let i = 1; i < line.length - 1; i++) { const a = Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]), b = Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]); if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > crease * Math.PI / 180) sharp.push(i); }
  const rows = line.map(([r, z]) => Array.from({length: n}, (_, j) => { const t = (j + .5) / n * TAU; return [r * Math.cos(t) * U, r * Math.sin(t) * U, z * U]; }));
  if (rows.length > 1) g.loft(rows, {closeU: true, creaseRow: sharp, uv: (i, j) => { const [x, y, z] = rows[i][j % n]; return [x + z, y + .6 * z]; }});
  if (!shut) return;
  const c = g.vertex([0, 0, profile.at(-1)[1] * U], [0, 0, 1], [0, 0]), ring = rows.at(-1).map(p => g.vertex(p, [0, 0, 1], [p[0], p[1]]));
  ring.forEach((v, j) => g.tri(c, v, ring[(j + 1) % n]));
}

// --- the case ---------------------------------------------------------------
// Plan of the casting under the frames, from the wall round the nose.
const HALF = [[0, 126], [18, 126], [31, 125.8], [36.5, 124.6], [43, 120.8],[100, 84.3], [150, 51.2], [182, 30.0], [187.6, 25.8], [189.6, 21],[190.2, 14], [190.4, 5]];
const PLAN = [...HALF, ...[...HALF].reverse().map(([x, y]) => [x, -y])];

function body(g) {
  g.mat(PAINT);
  const ring = (z, d, up = 0) => PLAN.map(([x, y]) => { const k = 1 - d / 128; return mm([x ? x * (1 - d / 190) : 0, y * k, z + up * (1 - (y / 40) ** 2) * Math.max(0, 1 - Math.abs(y) / 40) * (x > 100 ? 1 : 0)]); });
  // Foot to top: the rounded foot, the walls, the rounded top edge.
  const rows = [ring(-366, 15), ring(-364.6, 7), ring(-360, 1.8), ring(-353, 0), ...[-254, -152.4, -50.8].map(z => ring(z, 0)), ring(45, 0), ring(50.6, 2, 1.5), ring(53.2, 10, 3.5)];
  skin(g, rows, {flip: true, creaseCol: [0, PLAN.length - 1]});
  g.fill(PLAN.map(([x, y]) => [x * (1 - 10 / 190), y * (1 - 10 / 128)]).reverse(), ([x, y]) => mm([x, y, 53.2]), {step: 90});
  g.fill(PLAN.map(([x, y]) => [x * (1 - 15 / 190), y * (1 - 15 / 128)]).reverse(), ([x, y]) => mm([x, y, -366]), {step: 90, flip: true});
  // The case opens at a joint along its sides, held by four nuts.
  for (const s of [1, -1]) g.box(mm([24, s * 120, -350]), mm([42, s * 128, 42]), {bevel: .0016, step: .16});
}

// An outline with round corners: `a` across, `b` up, from its middle.
function round(a, b, r, n = 3) {
  const out = []; r = Math.max(.5, r);
  for (const [sy, sz, t0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const t = (t0 + i / n) * Math.PI / 2; out.push([sy * (a - r) + r * Math.cos(t), sz * (b - r) + r * Math.sin(t)]); }
  return out;
}

function face(g, s, order) {
  const n = [FACE.n[0], s * FACE.n[1], 0], y = [-n[1], n[0], 0];
  ORDERS.forEach((word, i) => g.at({X: n, Y: y, Z: [0, 0, 1], o: mm([FACE.o[0], s * FACE.o[1], -i * PITCH]), flip: false}, () => pane(g, word, word === order, s)));
}

// One window: x out of the plane of its rim, y and z on it. `s` is the side
// away from the nose.
function pane(g, word, lit, s) {
  const row = (x, a, b, r, z = 0) => round(a, b, r).map(([y, h]) => [x * U, y * U, (h + z) * U]);
  // The hollow at the foot runs out on the casting, but stops at the nose.
  const foot = (x, a, b, r) => row(x, a, b, r).map(([, y, z]) => [(y * s < 0 ? x - 1.6 : x) * U, y * s < -71.6 * U ? -s * 71.6 * U : y, z]);
  g.mat(PAINT);
  // Hollow, wall, rim; then the sloping inside down to the glass.
  skin(g, [foot(-20.4, 80, 50.75, 14), foot(-16.6, 73.4, 49.1, 10),row(-1.6, 71, 47.2, 8), row(0, 69.4, 45.8, 7), row(0, 66, 42.4, 5), row(-1.2, 64.8, 41.2, 4.4), row(-15.4, 54.6, 22, 1.4, -1.5)],
    {closeU: true});
  // Black packing between the opening and the glass: the dark line that Fig. 69
  // shows at the top and the outer end of every window.
  g.mat(INK); g.loft([-15.4, -19.4].map(x => round(54.6, 22, 1.4, 1).map(([y, h]) => [x * U, y * U, (h - 1.5) * U])), {closeU: true});
  // Screws let into round pillars of the rim.
  for (const q of [1, -1]) for (const k of [1, -1]) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, q * 45 * U, k * 39.7 * U], flip: false}, () => {
    g.mat(PAINT); spin(g, [[7.4, -9], [6.8, .5], [4.8, .6], [4.6, -2.4]], 9, 50);
    g.mat(DARK); spin(g, [[4.7, -2.1], [0, -1.5]], 9);
    g.mat(INK); const a = (q * 1.3 + k * .7 + word.charCodeAt(1)) % Math.PI, c = Math.cos(a) * 3.7 * U, d = Math.sin(a) * 3.7 * U, e = .14; g.quad([-c - d * e, -d + c * e, -1.4 * U], [2 * d * e, -2 * c * e, 0], [2 * c, 2 * d, 0]);
  });
  // The casting behind the frame comes to -20: the glass stands clear of it.
  g.mat(lit ? `store/lamp-${LIGHT[word].mat}` : GLASS); g.quad([-19.2 * U, -57.2 * U, -23.7 * U], [0, 114.4 * U, 0], [0, 0, 44.4 * U], {step: .06});
  if (!lit) return;
  // They stand 5 mm nearer the nose in the picture: letters on a plate behind
  // the glass, seen askew. The page cannot look through ground glass.
  g.mat(INK); g.at(place(0, -s * 5 * U, 0), () => letters(g, word, 77, 25.6, -1.5 - 12.8, -18.8, 2.8));
  g.lamp([22 * U, 0, -1.5 * U], LIGHT[word].color, LIGHT[word].power, .03);
}

// --- the words ----------------------------------------------------------------
// Narrow block capitals one inch high, as FULL is in the picture. Of the other
// three words only the place is known: the picture shows them unlit.
const oval = (x, y, r, s, a, b, n) => Array.from({length: n + 1}, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + r * Math.cos(t), y + s * Math.sin(t)]; });
const TYPE = {
  S: [.50, [...oval(.25, .745, .22, .225, 25, 270, 10).slice(0, -1), ...oval(.25, .275, .235, .245, 90, -155, 10)]],
  T: [.52, [[0, .97], [.52, .97]], [[.26, .97], [.26, 0]]],
  O: [.54, oval(.27, .5, .24, .47, 0, 360, 20)],
  P: [.50, [[.03, 0], [.03, .97], ...oval(.24, .735, .23, .235, 90, -90, 7), [.03, .50]]],
  L: [.44, [[.03, 1], [.03, .03], [.44, .03]]],
  W: [.74, [[.02, 1], [.19, .02], [.37, .86], [.55, .02], [.72, 1]]],
  H: [.52, [[.03, 0], [.03, 1]], [[.49, 0], [.49, 1]], [[.03, .52], [.49, .52]]],
  A: [.56, [[.02, 0], [.28, .97], [.54, 0]], [[.11, .32], [.45, .32]]],
  F: [.44, [[.03, 0], [.03, .97], [.44, .97]], [[.03, .52], [.38, .52]]],
  U: [.54, [[.03, 1], ...oval(.27, .27, .24, .24, 180, 360, 8), [.51, 1]]],
};
// A line of letters `w` wide and `h` high, its foot at `z`, `x` out.
function letters(g, word, w, h, z, x, stroke = 3.1) {
  const own = [...word].reduce((t, c) => t + TYPE[c][0] * h, 0), gap = (w - own) / (word.length - 1), r = stroke / 2; let u = -w / 2;
  for (const c of word) {
    for (const line of TYPE[c].slice(1)) {
      // One ribbon with mitred corners, so no stroke lies on another.
      const P = line.map(([a, b]) => [u + a * h, z + b * h]), N = P.length, ring = Math.hypot(P[0][0] - P[N - 1][0], P[0][1] - P[N - 1][1]) < .01;
      const side = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
      const v = P.map((q, i) => { const a = i ? side(P[i - 1], q) : ring ? side(P[N - 2], q) : side(q, P[1]), b = i < N - 1 ? side(q, P[i + 1]) : ring ? side(q, P[1]) : a, m = [a[0] + b[0], a[1] + b[1]], k = 2 / (m[0] ** 2 + m[1] ** 2); const e = [m[0] * k, m[1] * k], f = Math.min(1, 1.9 / Math.hypot(...e)); return [1, -1].map(s => g.vertex([x * U, (q[0] + s * r * e[0] * f) * U, (q[1] + s * r * e[1] * f) * U], [1, 0, 0], [0, 0])); });
      for (let i = 1; i < N; i++) { g.tri(v[i - 1][0], v[i - 1][1], v[i][1]); g.tri(v[i - 1][0], v[i][1], v[i][0]); }
    }
    u += TYPE[c][0] * h + gap;
  }
}

// --- lugs, terminal box, glands -----------------------------------------------
const outward = o => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: mm(o), flip: false});
// A flat tongue against x0..x1 with a round end: from `a` out to the middle of
// the round at `b`. `hole` sinks a dark well into it for its stud.
function tongue(g, a, b, r, x0, x1) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), e = [d[0] / l, d[1] / l], n = [-e[1], e[0]];
  const ring = k => [[a[0] + n[0] * (r - k), a[1] + n[1] * (r - k)], ...Array.from({length: 9}, (_, i) => { const t = Math.PI / 2 - i / 8 * Math.PI, R = r - k; return [b[0] + (e[0] * Math.cos(t) + n[0] * Math.sin(t)) * R, b[1] + (e[1] * Math.cos(t) + n[1] * Math.sin(t)) * R]; }), [a[0] - n[0] * (r - k), a[1] - n[1] * (r - k)]];
  const at = (x, k) => ring(k).map(([y, z]) => mm([x, y, z]));
  skin(g, [at(x0, 0), at(x1 - 2, 0), at(x1, 2)], {flip: true});
  g.fill(ring(2).reverse(), ([y, z]) => mm([x1, y, z]), {step: 99});
}
// A nut on its stud, or a slotted cheese head.
function nut(g, o, r, h, stud = 0, turn = 0) {
  g.mat(DARK); g.at(outward(o), () => g.at(place(0, 0, 0, turn), () => {
    spin(g, [[r * 1.24, 0], [r * 1.22, 1.5], [r * .9, 1.6]], 10); hex(g, r, 1.4, h);
    if (stud) spin(g, [[stud, h - .2], [stud * .9, h + 3.8], [0, h + 4.2]], 8);
  }));
}
// Six flats with sharp edges between them, the top chamfered.
function hex(g, r, a, b) {
  const row = (k, z) => Array.from({length: 7}, (_, j) => [k * Math.cos(j / 6 * TAU) * U, k * Math.sin(j / 6 * TAU) * U, z * U]);
  g.loft([row(r, a), row(r, b - 1)], {creaseCol: [1, 2, 3, 4, 5]}); g.at(place(0, 0, 0, Math.PI / 6), () => spin(g, [[r, b - 1], [r * .84, b], [0, b]], 6));
}
function cheese(g, o, r, h, a) {
  g.at(outward(o), () => { g.mat(DARK); spin(g, [[r, 0], [r, h - .5], [r - .8, h], [0, h]], 12);g.mat(INK); g.at(place(0, 0, 0, a), () => g.quad([-r * .93 * U, -.75 * U, (h + .06) * U], [r * 1.86 * U, 0, 0], [0, 1.5 * U, 0])); });
}

function lugs(g) {
  for (const s of [1, -1]) {
    for (const z of [-54, -255]) { g.mat(PAINT); tongue(g, [s * 124, z], [s * 136, z], 15, 26, 48); nut(g, [48, s * 135, z], 9, 9.5, 5, z * s); }
    g.mat(PAINT); tongue(g, [s * 122, -325], [s * 138.4, -325], 20, 0, 13); nut(g, [13, s * 138.4, -325], 11, 11, 7.9, s * .3);
  }
  // The third, at the top, is the makers' habit; the nose hides it in Fig. 69.
  g.mat(PAINT); tongue(g, [0, 44], [0, 74], 20, 0, 13); nut(g, [13, 0, 76], 11, 11, 7.9, .1);
}

function terminals(g, p) {
  g.mat(PAINT);
  const row = (x, a, b, r) => round(a, b, r, 4).map(([y, z]) => mm([x, y, z - 414]));
  skin(g, [row(0, 117, 43, 9), row(34.4, 117, 43, 9), row(34.4, 120, 45, 11), row(47.6, 120, 45, 11), row(49.5, 118, 43, 10)], {closeU: true, creaseRow: [1, 2]});
  g.fill(round(118, 43, 10, 4), ([y, z]) => mm([49.5, y, z - 414]), {step: 60});
  // The case stands on it with a neck set back all round: the dark line of Fig. 69.
  g.box(mm([0, -108, -372]), mm([40, 108, -362]), {step: .2});
  for (const z of [-381, -448.5]) [106.6, 0, -106.6].forEach((y, i) => cheese(g, [49.5, y, z], 7, 3.4, z * 1.7 + i * 2.1));
  const edge = (y0, y1, z0, z1) => { g.mat(BRASS); g.box(mm([49.4, y0, z0]), mm([50.6, y1, z1]), {skip: '+x-x'}); };
  edge(-110, 110, -412, -391.6); p.face('title', mm([50.6, -110, -412]), [0, 220 * U, 0], [0, 0, 20.4 * U]);
  edge(-68, 60, -438, -416.6); p.face('maker', mm([50.6, -68, -438]), [0, 128 * U, 0], [0, 0, 21.4 * U]);
}

// Turned and oval work of a gland, along its cable. `o` where it leaves the box.
function gland(g, frame, {neck, flange, stem, cap, reach}) {
  g.at(frame, () => {
    const oval = (z, a, b, e = 2.6) => Array.from({length: 20}, (_, i) => { const t = (i + .5) / 20 * TAU, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / e) * b * U, Math.sign(s) * Math.abs(s) ** (2 / e) * a * U, z * U]; });
    const coat = rows => ({closeU: true, uv: (i, j) => { const [x, y, z] = rows[i][j % 20]; return [x + y, z + .6 * x]; }});
    let rows = [oval(-2, neck[0] + 3, neck[1], 4), oval(2, neck[0] + .8, neck[1], 4), oval(neck[2], neck[0] - 2.4, neck[1] - 1, 4)];
    g.mat(PAINT); g.loft(rows, coat(rows));
    const z = neck[2], [a, b, t] = flange; rows = [oval(z - .2, a, b), oval(z + t - 1, a, b), oval(z + t, a - 1, b - 1), oval(z + t + .1, stem - 2, stem - 2, 2)];
    g.mat(DARK); g.loft(rows, {...coat(rows), creaseRow: [1, 2]});
    for (const s of [1, -1]) g.at(place(0, s * (a - 9) * U, (z + t) * U, .4), () => hex(g, 7, 0, 6.2));
    const e = z + t; spin(g, [[stem, e - 1], [stem, reach - 17], [cap - 1, reach - 16], [cap, reach - 14.6], [cap, reach - 2.6], [cap - 2.6, reach], [11, reach]], 16);
    g.mat(INK); spin(g, [[11.2, reach + .1], [0, reach + .1]], 12);
  });
}
const DOWN = o => ({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: mm(o), flip: false}), LEFT = o => ({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: mm(o), flip: false});
function glands(g) {
  gland(g, DOWN([25, -4, -459]), {neck: [42, 21, 21], flange: [40, 22, 15], stem: 19.5, cap: 22.7, reach: 63});
  gland(g, LEFT([25, -117, -415]), {neck: [38, 21, 35], flange: [35.5, 22, 12], stem: 15.5, cap: 18.5, reach: 67});
}

// Lead-covered cable from the lower gland, back to the wall and up beside the case.
const bend = (a, b, c, n = 6) => Array.from({length: n + 1}, (_, i) => { const t = i / n; return a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[k] + t * t * c[k]); });
function riser(g, up) {
  const Y = 186, top = up * 1000 - MID, d = 12, n = Math.max(1, Math.ceil(up / .4));
  g.mat(LEAD); g.tube([[25, -4, -515], ...bend([25, -4, -540], [25, -4, -590], [d, 44, -590]), ...bend([d, 120, -590], [d, Y, -590], [d, Y, -524]), ...Array.from({length: n}, (_, i) => [d, Y, -524 + (top + 524) * (i + 1) / n])].map(mm), 10.4 * U, 8);
  for (let z = -470; z < top - 60; z += 380) saddle(g, Y, z);
}
function saddle(g, y, z, r = 11) {
  g.mat(BRASS); const arc = Array.from({length: 7}, (_, i) => { const t = i / 6 * Math.PI; return [1.4 + 12 * Math.sin(t) * .9 + (i % 6 ? r * .12 : 0), y + (r + 1) * Math.cos(t)]; }), line = [[1.4, y + r + 15], ...arc, [1.4, y - r - 15]];
  g.loft([z - 8, z + 8].map(h => line.map(([x, b]) => mm([x, b, h]))), {creaseCol: [1, 7], flip: true});
  for (const s of [1, -1]) cheese(g, [1.4, y + s * (r + 9), z], 3.6, 1.6, z + s);
}

// --- the bell --------------------------------------------------------------------
// It rang with each order. No picture shows it. Drawn as the same makers' works
// would send it: a single-stroke bell in a watertight box, on the side gland.
const BELL = {y: -314, z: -415, gong: [-314, -546], r: 74};
function ringer(g, p) {
  const {y, z, gong: [gy, gz], r} = BELL;
  g.mat(LEAD); g.tube([[25, -180, z], [25, -205, z - 3], [25, -232, z - 3], [25, -256, z]].map(mm), 10.4 * U, 10);
  // Back plate with its three lugs, box and lid.
  const plate = (x, k) => [...Array.from({length: 9}, (_, i) => { const t = -i / 8 * Math.PI; return [y + (44 - k) * Math.cos(t), gz - 12 + (44 - k) * Math.sin(t)]; }),...[[-50, 40], [-42, 48], [42, 48], [50, 40]].map(([a, b]) => [y + a + Math.sign(a) * -k, z + b - k])].map(([b, c]) => mm([x, b, c]));
  g.mat(PAINT); skin(g, [plate(0, 0), plate(6.6, 0), plate(8, 1.4)], {closeU: true, flip: true, creaseRow: [1]}); g.fill(plate(8, 1.4).map(v => [v[1] / U, v[2] / U - MID]).reverse(), ([a, b]) => mm([8, a, b]), {step: 60});
  for (const [a, b] of [[[y - 40, z + 20], [y - 66, z + 20]], [[y + 30, z + 36], [y + 30, z + 62]],[[y, gz - 40], [y, gz - 66]]]) { g.mat(PAINT); tongue(g, a, b, 13, 0, 9); nut(g, [9, ...b], 7.5, 7.5, 5, a[0]); }
  const row = (x, a, b, c) => round(a, b, c, 4).map(([v, w]) => mm([x, v + y, w + z]));
  g.mat(PAINT); skin(g, [row(6, 42, 37, 8), row(44, 41, 36, 8), row(44, 45, 40, 10), row(55, 45, 40, 10), row(57.4, 41.6, 36.6, 8.5)], {closeU: true, creaseRow: [1, 2]}); g.fill(round(41.6, 36.6, 8.5, 4), ([a, b]) => mm([57.4, a + y, b + z]), {step: 60});
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => cheese(g, [57.4, y + a * 34, z + b * 29], 4.6, 2.4, i * 1.9 + .4));
  // Its gland for the cable, and the bush the hammer hangs through.
  g.mat(DARK); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: mm([25, y + 41, z]), flip: false}, () => spin(g, [[19, -2], [19, 5], [15, 6], [15, 13], [17.5, 14], [17.5, 22], [15.5, 24], [10.4, 24]], 12));
  g.at(DOWN([34, -292, z - 36]), () => spin(g, [[11, -2], [11, 5], [8.6, 7], [5, 7]], 10));
  // Gong: bell metal, on a turned pillar, its mouth to the wall.
  g.at(outward([0, gy, gz]), () => {
    g.mat(PAINT); spin(g, [[15, 7], [13, 12], [9, 16], [9, 50]], 10);
    g.mat('store/gunmetal'); spin(g, [[r, 21], [r + .4, 24], [r - .8, 31], [r - 5.4, 39.5], [r - 14, 47.2], [r - 28, 53.2], [12, 57.2], [0, 57.4]], 30);
    spin(g, [[14, 53.5], [r - 27, 49.4], [r - 9, 38], [r - 3.4, 21], [r, 21]], 30, 60);
  });
  nut(g, [57, gy, gz], 9.5, 9, 5, .5);
  // The hammer: a ball on a bent rod. It rests clear of the gong and swings to it.
  p.move('hammer', () => {
    g.mat('store/steel-forged'); g.tube([[34, -292, z - 34], [34, -291, z - 48], [32, -262, gz + 74], [31, -254, gz + 66]].map(mm), 2.6 * U, 6);
    g.mat(DARK); g.at(outward([31, -251.6, gz + 62.6]), () => spin(g, Array.from({length: 7}, (_, i) => { const t = (i / 6 - .5) * Math.PI; return [i === 6 ? 0 : 9 * Math.cos(t) + .01, 9 * Math.sin(t)]; }), 10, 90));
  });
}
