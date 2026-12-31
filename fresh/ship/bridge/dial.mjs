// The painted dials of Ray's telegraphs, for every stand and receiver. Axes of a dial: x out of the
// face, y to the reader's right, z up, the middle at the origin. Proportions measured on Oceanic's
// dial (Read, Fig. 7) in parts of the outer white ring: middle ring .63, inner ring .43. Words at the
// top follow the round, those at the sides stand along the radius and are read from left to right.
import {FONT, face, facing, round, tick} from '../props/_engine-letters.mjs';
import {bands} from '../rooms/machinery-fittings.mjs';
import {DIALS, STEERING} from './orders.mjs';

const RAD = Math.PI / 180, GAP = .26;
export const GROUND = 'store/slate-black', WHITE = 'store/enamelled-iron', RED = 'store/red-paint', GREEN = 'store/lamp-green';
export const RINGS = {outer: .93, middle: .585, inner: .40};

// Signwriter's letters: they fill the box they are given, narrow or wide, and the stroke stays even.
// `w`, `h` the size of the box in metres, `stroke` in metres, `at(u, v)` from -1..1 and 0..1 to [y, z].
export function letters(g, text, w, h, stroke, x, at) {
  const wide = c => FONT[c] ? Math.max(...FONT[c].flat().map(p => p[0]), .02) : .4, sum = [...text].reduce((s, c) => s + wide(c), 0), W = w / h, gap = Math.min(GAP, .3 * W / text.length), k = (W - gap * (text.length - 1)) / sum;
  let u = -W / 2;
  for (const c of text) {
    if (c !== ' ' && !FONT[c]) throw Error(`no letter ${c}`);
    for (const line of FONT[c] ?? []) for (const band of bands(line.map(([s, t]) => [s * k, t]), 2, stroke / h, 0, .4)) {
      const v = band.map(side => side.map(([s, t]) => { const [y, z] = at((u + s) / (W / 2), t); return g.vertex([x, y, z], [1, 0, 0], [y, z]); }));
      for (let i = 1; i < v.length; i++) { g.tri(v[i - 1][0], v[i][0], v[i][1]); g.tri(v[i - 1][0], v[i][1], v[i - 1][1]); }
    }
    u += wide(c) * k + gap;
  }
}
// The words of one field, `q` degrees clockwise from the top as the reader sees it, between two rings.
export function field(g, say, q, wide, r0, r1, x, {stroke, edge = .0055} = {}) {
  const n = say.length, half = wide / 2 * RAD, a = q * RAD, mid = (r0 + r1) / 2, s = Math.sign(q) || 1, st = stroke ?? [0, .0074, .0056, .0038][n]; // STOP, HALF: 8 pixels of 1050 to the metre; DEAD SLOW: 6
  const lo = r0 + edge + st / 2, hi = r1 - edge - st / 2;
  say.forEach((t, i) => {
    if (Math.abs(q) < 45) { // round the dial, the first line outermost
      const h = (hi - lo - (n - 1) * st * 1.9) / n, foot = hi - h - i * (h + st * 1.9), r = foot + h / 2, room = 2 * (half * r - edge - st / 2), w = Math.min(room, t.length === 2 ? h * 1.7 : 1e9);
      letters(g, t, w, h, st, x, (u, v) => { const R = foot + v * h, k = a + u * (w / room) * (half - (edge + st / 2) / r); return [R * Math.sin(k), R * Math.cos(k)]; });
    } else { // along the radius: the box opens outwards with the field
      const tall = r => r * Math.tan(half) - edge - st / 2, w = hi - lo, H = 2 * tall(mid), h = (H - (n - 1) * st * 1.9) / n, d = [Math.sin(a), Math.cos(a)], up = [-s * Math.cos(a), s * Math.sin(a)];
      letters(g, t, w, h, st, x, (u, v) => { const r = mid + s * u * w / 2, k = tall(r) / tall(mid), e = (H / 2 - h - i * (h + st * 1.9) + v * h) * k; return [d[0] * r + up[0] * e, d[1] * r + up[1] * e]; });
    }
  });
}
const ring = (g, r, w, x, n) => g.at(facing([x, 0, 0]), () => g.turn([[r + w / 2, 0], [r - w / 2, 1e-6]], n));
function arc(g, r, w, a0, a1, x) { // from a0 to a1 degrees clockwise from the top
  const N = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 6)), v = Array.from({length: N + 1}, (_, i) => { const t = (a0 + (a1 - a0) * i / N) * RAD; return [r - w / 2, r + w / 2].map(k => g.vertex([x, k * Math.sin(t), k * Math.cos(t)], [1, 0, 0], [k, t])); });
  for (let i = 1; i <= N; i++) { g.tri(v[i - 1][0], v[i - 1][1], v[i][1]); g.tri(v[i - 1][0], v[i][1], v[i][0]); }
}

// A whole dial. `ahead`: +1 when a handle that leans forward goes to the reader's right (starboard
// face, and the men at the levers, who look forward: see engine-telegraph), -1 on the port face.
export function dial(g, {kind, side = 'S', ahead = 1, R, x = 0, hole = .017, ink = WHITE, ground = GROUND, far = false, n = far ? 24 : 60}) {
  const D = DIALS[kind], words = D[side], X = x + .0008, o = R * RINGS.outer, m = R * RINGS.middle, i = R * RINGS.inner, end = D.field * D.fields / 2, L = .0036;
  g.mat(ground); face(g, R, x, {from: hole, n, rings: far ? 2 : 4});
  g.mat(ink);
  if (far) { ring(g, o, L, X, n); for (const [a] of words) tick(g, a * ahead, m + .02, o - .02, .034, X * 1.02); return; }
  ring(g, o, L, X, n); arc(g, m, L, -end, end, X);
  for (let k = 0; k <= D.fields; k++) tick(g, -end + k * D.field, k && k < D.fields ? m : hole + .022, o, L, X);
  for (const [a, ...say] of words) field(g, say, a * ahead, D.field, m, o, X);
  if (D.bands) for (const [t, s] of [['AHEAD', ahead], ['ASTERN', -ahead]]) { // the band inside the ring, from the edge of STOP to the wedge
    const from = kind === 'engine' ? D.field * 1.5 : D.field / 2, h = m - i - .012 - L, mid = s * (from + end) / 2, span = Math.min((end - from) * .74, t.length * 15);
    arc(g, i, L, s * from, s * end, X); tick(g, s * from, i, m, L, X);
    letters(g, t, span * RAD * (i + m) / 2, h, .0066, X, (u, v) => { const r = i + (m - i - h) / 2 + v * h, k = (mid + u * span / 2) * RAD; return [r * Math.sin(k), r * Math.cos(k)]; });
  }
  if (D.steering && side === 'S') { // Read, Fig. 13: orders for the wheel aft, then the degrees of helm on green and red
    const b = m - .022, c = b - .017, e = c - .008;
    arc(g, b, .0022, -end, end, X); arc(g, c, .0022, -end, end, X); arc(g, e, .0022, -end, end, X);
    for (let k = 0; k <= 7; k++) tick(g, -end + k * D.field, b, m, .0022, X);
    for (const [a, t] of STEERING) { const w = D.field * .84 * RAD * (b + .011); letters(g, t, Math.min(w, t.length * .0155), .0125, .0021, X, (u, v) => { const r = b + .0048 + v * .0125, k = a * ahead * RAD + u * Math.min(w, t.length * .0155) / 2 / (b + .011); return [r * Math.sin(k), r * Math.cos(k)]; }); }
    for (let k = -40; k <= 40; k += 5) { tick(g, k * 2.9, e, c, .0016, X); round(g, String(Math.abs(k)), k * 2.9, c + .0042, .0088, X, {weight: .17, low: false}); }
    for (const [s, mat] of [[-1, GREEN], [1, RED]]) { g.mat(mat); arc(g, (hole + .024 + e) / 2, e - hole - .026, s * 1.2, s * (end - 1.5), X * .7); } g.mat(ink);
  }
  maker(g, -.70 * R, R / .254, X);
}
// The maker's name in the wedge, as on Oceanic's dial.
export function maker(g, z, k, X) {
  const curve = (t, w, h, st, foot, bow) => letters(g, t, w, h, st, X, (u, v) => { const y = u * w / 2; return [y, z + foot * k + v * h - bow * (y / .05) ** 2]; });
  curve('J.W.RAY & Co', .098 * k, .0125 * k, .0026, .026, .010); curve('PATENTEES &', .046 * k, .0046 * k, .0010, .0165, 0); curve('MANUFACTURERS', .058 * k, .0046 * k, .0010, .0085, 0);
  curve('17 SOUTH CASTLE ST', .088 * k, .0072 * k, .0015, -.0035, 0); curve('LIVERPOOL', .070 * k, .0098 * k, .0021, -.019, -.006);
}
// The little dial that looks aft on the main stands: does the engine really go ahead or astern? Ray's
// patent, US 526,259; words by Read, Fig. 11. Port hand to the left, starboard hand to the right.
export function telltale(g, {R, x = 0, hole = .012, n = 40, far = false}) {
  const X = x + .0008, o = R * .97, m = R * .74, L = .0022; g.mat(GROUND); face(g, R, x, {from: hole, n, rings: far ? 1 : 3}); g.mat(WHITE); ring(g, o, L, X, n); if (far) return ring(g, m, L, X, n);
  for (const s of [-1, 1]) {
    for (const a of [70, 110]) tick(g, s * a, hole + .004, o, L, X);
    arc(g, m, L, s * .5, s * 70, X); arc(g, m, L, s * 110, s * 179.5, X);
    for (const [t, q, low] of [['AHEAD', 36, false], ['ASTERN', 144, true]]) { const h = o - m - .009, w = 52 * RAD * (o + m) / 2; letters(g, t, w, h, .0024, X, (u, v) => { const r = low ? o - .0045 - v * h : m + .0045 + v * h, k = s * q * RAD + (low ? -1 : 1) * u * 26 * RAD; return [r * Math.sin(k), r * Math.cos(k)]; }); }
    letters(g, 'STOP', R * .42, R * .24, .0026, X, (u, v) => [s * R * .70 + u * R * .21, (v - .5) * R * .24 * (1 + s * u * .3)]);
    g.mat(s < 0 ? RED : GREEN); arc(g, R * .30, R * .22, s * 72, s * 108, X); g.mat(WHITE);
  }
  for (const s of [-.4, .4]) tick(g, s, m, o, L * .6, X), tick(g, 180 + s, m, o, L * .6, X);
  round(g, 'J.W.RAY & Co', 0, R * .42, R * .10, X, {weight: .15}); round(g, 'LIVERPOOL', 180, R * .42, R * .10, X, {weight: .15, low: true});
}
