// Carved oak clock case in the arch over the landing of the after first-class stair.
//
// The case itself survives and was photographed square on (survivors/ro_adeckaftgrand
// .jpg, clock taken out): every share below is read off that picture, 240 dots from
// foot to head, middle at dot 261. H1579 gives the size in the ship, .79 high (z 25.96
// to 26.75), so 3.29 mm to a dot; H1576 the dial, .8 of its rim across, white, with
// thin hands. Not seen: the back, the inside. Husks: seven on a side.
//
// Metres. x out of the wall, y to the viewer's right, z up from the middle of the case.
// The hands hang together by motion work behind the dial, as in the other clock of
// this ship: 12 into 36 and 12 into 48 make one turn of twelve.
import {works} from '../works.mjs';
import {clockTime} from './clock-honour-glory.mjs';

const OAK = 'store/oak', CARVED = 'store/oak-carved', WHITE = 'store/enamelled-iron', INK = 'store/black-paint', BRASS = 'store/brass-lacquered', GLASS = 'store/glass-clear', TAU = Math.PI * 2;
export const SIZE = {wide: .572, high: .79, cornice: .632, dial: .22};
const H = SIZE.wide / 2, BODY = .085, DIAL = {z: -.066, r: SIZE.dial / 2, x: .064};
const Z = {foot: -.395, shoulder: .224, neck: .303, top: .395}, NECK = .132, EDGE = .059, FIELD = BODY - .014;      // EDGE: breadth of the moulding round the outline
const ASIDE = .0192, PLANE = [.050, .055], on = (x, aside = 0) => [x, 0, DIAL.z - aside], WAY = [-1, 0, 0];
const W = works({
  driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'the master clock in the chart room'},
  drives: {set: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 120, by: 'set by hand; the time is a guess'}},
  parts: {minute: {turn: WAY, at: on(PLANE[0])}, between: {turn: WAY, at: on(PLANE[1], ASIDE)}, hour: {turn: WAY, at: on(PLANE[1])}},
  links: [
    {gear: ['minute', 'between'], name: 'first', teeth: [12, 36], module: .0008, form: 'cycloid', width: .003},
    {gear: ['between', 'hour'], name: 'second', teeth: [12, 48], module: .00064, form: 'cycloid', width: .003}],
  ends: {hour: [0, 360, .001]}, turns: {hour: [1, 1e-6], minute: [12, 1e-6]},
});

export default {
  name: 'clock-after', label: 'Carved clock case of the after stair',
  evidence: 'Olympic: H1576 and H1579, after first-class stair; sale list 1935, lot 804, a clock of the after stair',
  status: 'sister', ship: 'Olympic',
  note: 'Outline, cornice, scrolls, tablet, frame, dial, husks and foot after the surviving case and two photographs on board. Depth of the case (.1) and the form of the hands are inferred.',
  mount: 'wall', budget: 14000, wear: 1, material: CARVED,
  options: {time: '10.53', form: 'plain'},
  forms: {far: {with: {form: 'far'}, at: 9, budget: 4500}},
  look: [.05, 0, 0],
  photos: [
    {file: 'found/survivors/ro_adeckaftgrand.jpg', crop: [150, 255, 372, 525], note: 'Olympic: the case itself, clock taken out'},
    {file: 'found/cherub-torch/olympic-after-stair-cherub-H1576-4929.jpg', crop: [0, 0, 1000, 1300], note: 'Olympic, after stair, H1576', light: 'day'}],
  works: W,
  as: ['stairs/clock-after'],

  draw(g, p) {
    const far = p.with.form === 'far';
    casing(g, far); cornice(g, far);
    for (const e of [-1, 1]) { scroll(g, e, far); husks(g, e, far); }
    face(g, far);
    const [h, m] = clockTime(p.with.time), min = (h % 12) * 60 + (m || 0), cut = {far: true, points: 4, rim: .002};
    const about = (aside, turn, draw) => { const c = Math.cos(turn * TAU), s = Math.sin(turn * TAU); g.at({X: [0, c, -s], Y: [0, s, c], Z: [1, 0, 0], o: [0, 0, DIAL.z - aside], flip: false}, draw); };
    p.move('hour', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0028, .056], [.0028, .0675]], 10); }); W.teeth(g, 'hour', cut); about(0, min / 720, () => hand(g, .0675, .062, .0042)); });
    p.move('minute', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0022, .046], [.0022, .0695], [.0032, .0700], [.0002, .0712]], 10); }); W.teeth(g, 'minute', {...cut, rim: .0014}); about(0, (min % 60) / 60, () => hand(g, .0692, .092, .0030)); });
    p.move('between', () => { about(ASIDE, 0, () => { g.mat(BRASS); g.turn([[.0016, .046], [.0016, .058]], 8); }); W.teeth(g, 'between', {...cut, link: 'first'}); W.teeth(g, 'between', {...cut, link: 'second', rim: .0009}); });
  },
};

// A moulding round a figure of upright and level lines, in the plane of the wall:
// `line` is [inwards, out of the wall] from its outer edge; corners are mitred.
function band(g, ring, line, open = false) {
  const n = ring.length, way = i => { const a = ring[(i + n) % n], b = ring[(i + 1) % n]; return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; };
  const rows = line.map(([k, x]) => ring.map(([y, z], i) => { const a = way(i - 1), b = way(i); return [x, y - k * (a[1] + b[1]), z + k * (a[0] + b[0])]; }));
  g.loft(rows, {closeU: !open, creaseCol: Array.from({length: n + 1}, (_, i) => i), creaseRow: line.map((_, i) => i), uv: grain([...ring, ring[0]])});
}
// Grain along a moulding: v runs with it, u over its profile.
function grain(way) { const at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + Math.hypot(...way[i].map((v, k) => v - way[i - 1][k]))); return (row, col) => [row * .006, at[col]]; }
const rect = (y, z0, z1) => [[-y, z0], [y, z0], [y, z1], [-y, z1]];                      // seen from the front, against the clock
// Boards from bottom to top as [z, half breadth], all in one plane.
const board = (g, x, y0, z0, y1, z1) => g.quad([x, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], {step: .2, uv: (a, b) => [a + y0, b + z0]});

// The foot is notched in the middle, 5 dots up over 52; the moulding follows it.
const SHAPE = [[-H, Z.foot], [-.086, Z.foot], [-.086, Z.foot + .016], [.086, Z.foot + .016], [.086, Z.foot], [H, Z.foot], [H, Z.shoulder], [NECK, Z.shoulder], [NECK, Z.neck], [-NECK, Z.neck], [-NECK, Z.shoulder], [-H, Z.shoulder]];
const FRAME = .188, HOLE = .150;
function casing(g, far) {
  g.mat(OAK);
  // Sides back to the wall, then the moulding that follows the whole outline.
  band(g, SHAPE, [[0, 0], [0, BODY - .012]]);
  band(g, SHAPE, far ? [[0, BODY - .012], [.006, BODY], [.027, BODY - .006], [EDGE, FIELD]] : [[0, BODY - .012], [.001, BODY - .002], [.004, BODY], [.009, BODY], [.011, BODY - .006], [.014, BODY - .007], [.022, BODY - .002], [.025, BODY - .003], [.027, BODY - .008], [.030, BODY - .008], [.046, BODY - .006], [.049, BODY - .008], [.053, FIELD], [EDGE, FIELD]]);
  // Bead inside it, on the long sides, as small ticks of light in the prints.
  if (!far) { g.mat(CARVED); for (const e of [-1, 1]) for (let i = 0; i < 44; i++) dome(g, FIELD, e * (H - .056), Z.foot + .070 + i * .0112, .0026, .0036); g.mat(OAK); }
  const x = FIELD, k = EDGE, y = H - k, f = FRAME, d = DIAL.z;
  board(g, x, -y, Z.foot + k + .016, y, d - f); for (const e of [-1, 1]) board(g, x, e > 0 ? .086 + k : -y, Z.foot + k, e > 0 ? y : -.086 - k, Z.foot + k + .016); board(g, x, -y, d - f, -f, d + f); board(g, x, f, d - f, y, d + f); board(g, x, -y, d + f, y, Z.shoulder - k); board(g, x, -NECK + k, Z.shoulder - k, NECK - k, Z.neck - k);
  // Small tablet over the dial, in a fillet of its own.
  const t = [.053, .178, .224];
  band(g, rect(t[0] + .004, t[1] - .004, t[2] + .004), [[0, x], [.001, x + .003], [.003, x + .003], [.004, x + .001]]);
  board(g, x + .001, -t[0], t[1], t[0], t[2]);
  // Square frame round the dial: steps down to a sunk field.
  band(g, rect(f, d - f, d + f), far ? [[0, x], [.004, x + .012], [.024, x + .008], [f - HOLE, .062]] : [[0, x], [.001, x + .008], [.003, x + .013], [.006, x + .013], [.008, x + .008], [.012, x + .006], [.018, x + .007], [.023, x + .009], [.025, x + .012], [.029, x + .012], [.031, x + .006], [.035, x + .002], [f - HOLE, .064], [f - HOLE, .062]]);
  // The field with a round hole for the dial: four corners about a ring.
  const N = far ? 24 : 48, R = .137, rows = [Array.from({length: N}, (_, i) => { const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), q = HOLE / Math.max(Math.abs(c), Math.abs(s)); return [.062, c * q, d + s * q]; }), Array.from({length: N}, (_, i) => { const a = i / N * TAU; return [.062, R * Math.cos(a), d + R * Math.sin(a)]; })];
  g.loft(rows, {closeU: true});
}
function dome(g, x, y, z, r, h) { const o = Array.from({length: 5}, (_, i) => { const a = i / 5 * TAU, n = [.5, .87 * Math.cos(a), .87 * Math.sin(a)]; return g.vertex([x, y + r * Math.cos(a), z + r * Math.sin(a)], n, [z, y]); }), t = g.vertex([x + h, y, z], [1, 0, 0], [z, y]); for (let i = 0; i < 5; i++) g.tri(o[i], o[(i + 1) % 5], t); }

// Cornice and foot: a profile [out of the wall, z] carried along the front, further
// out over the middle third, with its returns to the wall.
function run(g, line, half, mid, out) {
  const path = [[-half, 0], [-half, 1], [-mid, 1], [-mid, 2], [mid, 2], [mid, 1], [half, 1], [half, 0]];
  const rows = line.map(([x, z]) => path.map(([y, k]) => { const e = Math.sign(y), over = x - line[0][0]; return [k ? x + (k === 2 ? out : 0) : 0, y + e * over * .9, z]; }));
  g.loft(rows, {closeU: false, creaseCol: path.map((_, i) => i), creaseRow: line.map((_, i) => i), uv: grain(rows[0])});
  for (const [r, up] of [[rows[0], -1], [rows.at(-1), 1]]) { const v = r.map(q => g.vertex(q, [0, 0, up], [q[0], q[1]])); for (const [a, b, c, d] of [[0, 1, 6, 7], [2, 3, 4, 5], [1, 2, 5, 6]]) if (up > 0) { g.tri(v[a], v[b], v[c]); g.tri(v[a], v[c], v[d]); } else { g.tri(v[a], v[c], v[b]); g.tri(v[a], v[d], v[c]); } }
}
function cornice(g, far) {
  g.mat(OAK);
  const l = [[.078, Z.neck], [.082, .309], [.082, .314], [.094, .326], [.098, .335], [.098, .338], [.122, .339], [.122, .366], [.126, .369], [.130, .376], [.140, .386], [.148, .390], [.148, Z.top]], mid = .130, out = .022;
  run(g, far ? [l[0], l[5], l[7], l[12]] : l, SIZE.cornice / 2 - (.148 - .078) * .9, mid, out);
  if (far) return;
  // Leaves in the bed under the middle, ten to the 97 dots, and the small beads above the plain face.
  g.mat(CARVED);
  for (let i = 0; i < 9; i++) blob(g, [.090 + out, (i - 4) * .032, .322], [.008, .012, .012], Math.PI / 2, 6, 3);
  for (let i = 0; i < 57; i++) { const y = (i - 28) * .0104, m = Math.abs(y) < mid + (.130 - .078) * .9; dome(g, .127 + (m ? out : 0), y, .3725, .0034, .0036); }
}

// A leaf scroll lying on the shoulder either side under the cornice.
function scroll(g, e, far) {
  g.mat(CARVED);
  const c = [e * .177, Z.shoulder + .034], line = [], T = far ? 14 : 40;
  for (let i = 0; i <= T; i++) { const t = i / T, a = t * TAU * 2.1 + .4, r = .005 + .029 * t; line.push([c[0] - e * r * Math.cos(a), c[1] + r * Math.sin(a), .0040 + .0040 * t]); }
  // Then over the top, down to the corner of the case and a little over its edge.
  for (const [y, z, w] of [[.207, .056, .0082], [.229, .040, .0080], [.250, .023, .0074], [.272, .013, .0062], [.290, .009, .0050], [.301, -.001, .0036], [.303, -.015, .0012]]) line.push([e * y, Z.shoulder + z, w]);
  const x = BODY - .004, rows = line.map(([y, z, w], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [[-1, -.030], [-.9, .002], [-.45, .010], [0, .006], [.45, .010], [.9, .002], [1, -.030]].map(([k, h]) => [x + h, y + n[0] * w * k, z + n[1] * w * k]); });
  g.loft(rows, {flip: true});
  // What fills it behind, down to the shoulder.
  const N = 18, disc = [[x + .001, .034], [x - .060, .034]].map(([d, r]) => Array.from({length: N}, (_, i) => { const a = i / N * TAU; return [d, c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }));
  g.loft(disc, {closeU: true, flip: true});
  const m = g.vertex([x + .001, c[0], c[1]], [1, 0, 0], [0, 0]), o = disc[0].map(q => g.vertex(q, [1, 0, 0], [q[1], q[2]])); for (let i = 0; i < N; i++) g.tri(m, o[i], o[(i + 1) % N]);
  const s = [[e * .176, Z.shoulder], [e * .272, Z.shoulder], [e * .246, Z.shoulder + .024], [e * .204, Z.shoulder + .052]].map(([y, z]) => g.vertex([x + .001, y, z], [1, 0, 0], [y, z])); if (e > 0) { g.tri(s[0], s[1], s[2]); g.tri(s[0], s[2], s[3]); } else { g.tri(s[0], s[2], s[1]); g.tri(s[0], s[3], s[2]); }
  // Leaves that lie out of the coil over the slope.
  if (!far) for (let i = 0; i < 4; i++) { const y = .221 + i * .012, z = Z.shoulder + .026 - i * .0060, w = .0060 - i * .0008; blob(g, [x + .004, e * y, z], [.006, .010, w], e * -.55); }
}
// A soft pointed body: half breadths [out, along, across], turned by `a` in the plane of the wall.
function blob(g, [x, y, z], [h, l, w], a, N = 6, K = 4) {
  const c = Math.cos(a), s = Math.sin(a), rows = Array.from({length: K + 1}, (_, j) => { const t = j / K * 2 - 1, r = Math.sqrt(Math.max(1e-4, 1 - t * t)) * (1 - .3 * t); return Array.from({length: N}, (_, i) => { const q = i / N * TAU, u = t * l, v = r * w * Math.cos(q); return [x + r * h * Math.sin(q), y + u * c - v * s, z + u * s + v * c]; }); });
  g.loft(rows, {closeU: true});
}

// A string of seven husks down each side, on the flank of the case, hung from a cord.
function husks(g, e, far) {
  g.mat(CARVED);
  const x = BODY * .56, y = e * (H + .010);
  g.box([x - .003, Math.min(e * H, e * (H + .008)), -.30], [x + .003, Math.max(e * H, e * (H + .008)), .222], {step: 1});
  for (let i = 0; i < 7; i++) {      // a small one under the scroll, then six
    const z = i ? .148 - (i - 1) * .087 : .205, k = i ? 1 : .62;
    blob(g, [x, y, z], [.017 * k, .031 * k, .013 * k], Math.PI / 2, far ? 5 : 8, far ? 2 : 6);
    if (!far) { for (const s of [-1, 1]) blob(g, [x + s * .013 * k, y + e * .002, z + .010], [.0075, .022, .008], Math.PI / 2 + e * .1, 6, 4); blob(g, [x, y + e * .004, z - .034 * k], [.006, .008, .006], Math.PI / 2, 6, 3); }
  }
}

// Round moulded rim, white dial, black Roman numerals, glass.
function face(g, far) {
  const {r, x, z} = DIAL, N = far ? 28 : 56;
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, z], flip: false}, () => {
    g.mat(OAK); g.turn((far ? [[.140, .060], [.133, .077], [.118, .070]] : [[.140, .060], [.140, .068], [.1385, .073], [.134, .077], [.130, .078], [.1275, .0755], [.1265, .071], [.121, .070], [.118, .069]]), N);
    // Brass ring that holds dial and glass: four screw holes for it are left in the case.
    g.mat(BRASS); g.turn(far ? [[.119, .069], [.114, .073], [r, x]] : [[.119, .068], [.119, .071], [.117, .0735], [.113, .0735], [r, .070], [r, x]], N);
    const ring = (q, d) => Array.from({length: N}, (_, i) => { const a = i / N * TAU; return g.vertex([q * Math.cos(a), q * Math.sin(a), d], [0, 0, 1], [q * Math.cos(a), q * Math.sin(a)]); }), disc = (rs, d) => { const R = rs.map(q => ring(q, d)); for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N; g.tri(R[j][i], R[j + 1][i], R[j + 1][k]); g.tri(R[j][i], R[j + 1][k], R[j][k]); } };
    g.mat(WHITE); disc([.0045, .02, .05, .08, .101, r], x);
    g.mat(INK);
    const stroke = (a, x0, r0, x1, r1, w) => { const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(x1 - x0, r1 - r0), n = [(r1 - r0) / l * w / 2, -(x1 - x0) / l * w / 2], v = [[x0 + n[0], r0 + n[1]], [x1 + n[0], r1 + n[1]], [x1 - n[0], r1 - n[1]], [x0 - n[0], r0 - n[1]]].map(([p, q]) => g.vertex([p * c + q * s, -p * s + q * c, x + .0004], [0, 0, 1], [p, q])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); };
    const IN = .068, OUT = .092, wide = {I: .0055, V: .0115, X: .0115};
    'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((t, i) => {
      const a = i / 12 * TAU; let at = -[...t].reduce((s, c) => s + wide[c], 0) / 2;
      for (const c of t) { const m = at + wide[c] / 2, h = wide[c] / 2 - .0015; if (c === 'I') stroke(a, m, IN, m, OUT, .0024); else if (c === 'V') { stroke(a, m - h, OUT, m, IN, .0024); stroke(a, m + h, OUT, m, IN, .0009); } else { stroke(a, m - h, OUT, m + h, IN, .0024); stroke(a, m + h, OUT, m - h, IN, .0009); } at += wide[c]; }
      if (!far) for (const q of [IN, OUT]) stroke(a, at, q, -at, q, .0008);
    });
    if (!far) for (let i = 0; i < 60; i++) stroke(i / 60 * TAU, 0, .0965, 0, i % 5 ? .0985 : .100, i % 5 ? .0007 : .0016);
    g.mat(GLASS); disc([.0002, .05, r], .0735);
  });
}
// A plain hand with a swelling two thirds out, and a short tail.
function hand(g, z, long, w) {
  g.mat(INK);
  const S = [[-.018, .0008], [-.012, w * .5], [-.004, w], [.004, w], [.010, w * .45], [long * .6, w * .45], [long * .74, w], [long * .86, w * .35], [long, .0002]];
  for (let i = 0; i + 1 < S.length; i++) { const [a, u] = S[i], [b, v] = S[i + 1], q = [[-u, a], [u, a], [v, b], [-v, b]].map(([p, r]) => g.vertex([p, r, z], [0, 0, 1], [p, r])); g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
}
