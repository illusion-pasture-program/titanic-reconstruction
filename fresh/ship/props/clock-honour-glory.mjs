// "Honour and Glory crowning Time": the carved panel with its clock, on the
// landing of the forward first-class staircase. See crew/props/clock-honour-glory.md.
//
// The carving begins with the owner's own clock (his method, his division of the
// clock into parts) and is worked anew from the panel of the Olympic: maps after
// the plate of 1911, joined and set to depth in clock-honour-glory/hg_solve.py,
// cut to triangles in hg_mesh.py. The clock is built here, part by part, to
// lengths read off the plate that shows the dial.
//
// Written in millimetres of the hall: sight edge 684 x 916, niche 95 deep, its
// ground 18 before the wall. For another size set it down with `scale`, so that the
// wheels keep their pitch. x out of the wall, y to the viewer's right, z up, from the
// middle of the panel. Frame and all outside the sight edge: clock-surround.
//
// The hands hang together by the usual motion work behind the dial: only the
// minute hand is driven, a wheel and pinion beside it bring the hour hand round
// once in twelve of its turns. Set at '23.40' with night: [{t: 0}] it keeps time.
import {readFileSync} from 'node:fs';
import {works} from '../works.mjs';

const CARVE = 'store/oak-carved', BOARD = 'store/oak', BRASS = 'store/brass-lacquered', STEEL = 'store/black-paint', GLASS = 'store/glass-clear';
const TAU = Math.PI * 2, GROUND = 18, FACE = 110;
const CLOCK = {y: 3.8, z: 115.3, r: 132}, U = .001;
// The carving in three forms, each with a sheet drawn against it: within arm's
// length all of it, from the hall a quarter of the triangles, from afar the figures.
const FORMS = {near: ['', 'panel'], plain: ['-plain', 'panel-plain'], far: ['-far', 'panel-far']}, relief = {};

// Motion work, in mm from the ground of the niche: first pair in the plane 24, second
// in the plane 29, the dial at 34. 12 into 36, 12 into 48: three times four is twelve.
// Both pairs stand 19.2 apart. All turn the way of the hands, so forward is clockwise.
const ASIDE = 19.2, PLANE = [24, 29], ROUND = [-1, 0, 0];
const on = (x, aside = 0) => [(GROUND + x) * U, CLOCK.y * U, (CLOCK.z - aside) * U];
const W = works({
  driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'the master clock in the chart room'},
  drives: {set: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 120, by: 'set by hand; the time is a guess'}},
  parts: {
    minute: {turn: ROUND, at: on(PLANE[0])},
    between: {turn: ROUND, at: on(PLANE[1], ASIDE)},
    hour: {turn: ROUND, at: on(PLANE[1])},
  },
  links: [
    {gear: ['minute', 'between'], name: 'first', teeth: [12, 36], module: .8 * U, form: 'cycloid', width: 3 * U},
    {gear: ['between', 'hour'], name: 'second', teeth: [12, 48], module: .64 * U, form: 'cycloid', width: 3 * U},
  ],
  ends: {hour: [0, 360, .001]},
  turns: {hour: [1, 1e-6], minute: [12, 1e-6]},
});

export default {
  name: 'clock-honour-glory', label: 'Clock with Honour and Glory crowning Time',
  evidence: 'Olympic: plate of about 1911 from the front (found/clock-honour-glory/panel-front-c1911-plate-mirror-added-by-hand.jpg) and the plate with the dial (surround-front-c1911-beside-taunay.jpg); Rau 1911; the panel itself in SeaCity Museum, Southampton. Begun from the owner’s model of the clock',
  status: 'sister', ship: 'Olympic',
  note: 'Outlines, folds, attributes, dial and depth after photographs of Olympic’s panel. The fine cut of faces, hair, feathers and laurel is inferred by a generated map laid over the plate. Whether Titanic’s clock was in place in April 1912 is not settled.',
  mount: 'wall', budget: 60000, wear: 1,
  material: CARVE,
  // time: ship's time, 'hours.minutes'. mirror: a plain glass in place of the clock, as Wilson told it.
  // open: dial and glass taken off and the teeth cut, to see the wheels.
  options: {time: '10.53', mirror: false, open: false, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 2.6, budget: 125000}, far: {with: {form: 'far'}, at: 10, budget: 15000}},
  look: [.10, 0, .03],
  works: W,
  photos: [
    {file: 'found/clock-honour-glory/panel-front-c1911-plate-mirror-added-by-hand.jpg', crop: [100, 96, 1488, 1952], note: 'Olympic, about 1911. The mirror is painted in, it is not in the plate', light: 'day', shift: true,
      points: [[.113, -.342, .458, 108, 105], [.113, .342, .458, 1480, 105], [.113, .342, -.458, 1480, 1945], [.113, -.342, -.458, 108, 1945], [.072, .004, .115, 807, 795], [.018, -.342, -.458, 140, 1918], [.018, -.342, .458, 140, 128]]},
    {file: 'found/stairs/rau-grand-staircase-olympic-1911.jpg', crop: [2190, 725, 2510, 1185], note: 'Olympic 1911, in place', light: 'lamp',
      points: [[.113, -.342, .458, 2215, 800], [.113, .342, .458, 2480, 767.3], [.113, .342, -.458, 2482.5, 1140.5], [.113, -.342, -.458, 2215.5, 1160.8], [.018, -.342, .458, 2224, 812.7]]},
    {file: 'found/clock-surround/honour-glory-seacity-2017-whole.jpg', note: 'The same panel now, painted and gilt, without its clock', light: 'day'}],
  as: ['stairs/clock'],

  draw(g, p) {
    const form = p.with.form; relief[form] ??= JSON.parse(readFileSync(new URL(`./clock-honour-glory/mesh${FORMS[form][0]}.json`, import.meta.url), 'utf8'));
    niche(g, U);
    carving(g, p, U);
    // On the clock's own axis: x and y in its face, z towards the viewer.
    g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [GROUND * U, CLOCK.y * U, CLOCK.z * U], flip: false}, () => {
      rim(g, U, form === 'far');
      face(g, p, U);
    });
    const [h, m] = clockTime(p.with.time), min = (h % 12) * 60 + (m || 0), cut = {far: !p.with.open, points: 5, rim: 2 * U};
    // Seen from the hall, about the axis of the hands or that of the wheel beside them.
    const about = (aside, turn, draw) => { const c = Math.cos(turn * TAU), s = Math.sin(turn * TAU); g.at({X: [0, c, -s], Y: [0, s, c], Z: [1, 0, 0], o: on(0, aside), flip: false}, draw); };
    if (p.with.mirror) { for (const n of W.names) p.move(n, () => about(0, 0, () => speck(g, U))); return; }
    about(0, 0, () => movement(g));
    p.move('hour', () => {
      about(0, 0, () => {
        g.mat(BRASS); plate(g, 30.5, 2.8, 13); plate(g, 27.5, 2.8, 13, true);
        // The pipe, with a collar behind the dial, comes through it and carries the hand.
        pipe(g, [[2.8, 27.5], [2.8, 35.6]], true); pipe(g, [[4, 30.5], [4, 32.2], [8, 32.2], [8, 33.4], [4.6, 33.4], [4.6, 35.6]]);
      });
      W.teeth(g, 'hour', cut);
      about(0, min / 720, () => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 35.6 * U], flip: false}, () => hand(g, U, HOUR, 2.8)));
    });
    p.move('minute', () => {
      about(0, 0, () => { g.mat(BRASS); pipe(g, [[2.2, 14], [2.2, 39], [3.2, 39], [3.2, 39.8], [2.4, 40.6], [.01, 40.9]]); });
      W.teeth(g, 'minute', {...cut, rim: 1.4 * U});
      about(0, (min % 60) / 60, () => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 37.6 * U], flip: false}, () => hand(g, U, MINUTE)));
    });
    p.move('between', () => {
      about(ASIDE, 0, () => { g.mat(BRASS); plate(g, 25.5, 1.6, 12.2); plate(g, 22.5, 1.6, 12.2, true); pipe(g, [[1.6, 22.5], [1.6, 30.5]], true); pipe(g, [[2.4, 25.5], [2.4, 30.5]]); plate(g, 30.5, 1.6, 2.4); });
      W.teeth(g, 'between', {...cut, link: 'first'}); W.teeth(g, 'between', {...cut, link: 'second', rim: .9 * U});
    });
  },
};

// Turned pieces of the works, in mm from the ground of the niche.
function pipe(g, line, inside = false) { g.turn(line.map(([r, z]) => [r * U, z * U]), 16, inside ? {flip: true} : {}); }
function plate(g, z, r0, r1, back = false) {
  const n = 24, N = [0, 0, back ? -1 : 1], [a, b] = [r0, r1].map(r => Array.from({length: n}, (_, i) => { const q = i / n * TAU, x = r * Math.cos(q) * U, y = r * Math.sin(q) * U; return g.vertex([x, y, z * U], N, [x, y]); }));
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; if (back) { g.tri(a[i], b[k], b[i]); g.tri(a[i], a[k], b[k]); } else { g.tri(a[i], b[i], b[k]); g.tri(a[i], b[k], a[k]); } }
}
// What stands still behind the dial: a round case for the electric part, whose inside
// is not known and not drawn, the hole the arbor comes out of, and the stud of the wheel.
function movement(g) {
  g.mat(BRASS); pipe(g, [[46, 0], [46, 18]]); plate(g, 18, 2.7, 46);
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, -ASIDE * U, 0], flip: false}, () => pipe(g, [[2.4, 18], [2.4, 22], [1.2, 22], [1.2, 31.4], [.01, 31.6]]));
}

// '23.40', '23:40' or the number 23.4, which is what is left of 23.40 when an
// option is read as a number: after a point one figure means tens of minutes.
export function clockTime(t) {
  const s = String(t), [h, m = '0'] = s.split(/[.:]/);
  return [+h, +(s.includes(':') ? m : m.padEnd(2, '0'))];
}

// Boards of the niche: ground, floor, soffit and cheeks, 2 mm wider all round
// than the sight edge, so that the moulding of the frame covers the joint.
function niche(g, U) {
  const Y = 344 * U, Z = 460 * U, x0 = GROUND * U, x1 = FACE * U, d = x1 - x0, up = {step: .03, uv: (a, b) => [a + .31, b + .07]}, along = {step: .03, uv: (a, b) => [b + .52, a + .11]}, shut = {step: 1};
  g.mat(BOARD);
  // A shut box behind the ground: light is taken at the points, and those in the corners
  // of the niche and at the feet of the figures look into the gap behind the panel.
  const xb = 2 * U, b = x0 - xb;
  g.quad([xb, Y, -Z], [0, -2 * Y, 0], [0, 0, 2 * Z], shut);
  g.quad([xb, -Y, -Z], [b, 0, 0], [0, 0, 2 * Z], shut);
  g.quad([x0, Y, -Z], [-b, 0, 0], [0, 0, 2 * Z], shut);
  g.quad([xb, Y, -Z], [0, -2 * Y, 0], [b, 0, 0], shut);
  g.quad([xb, -Y, Z], [0, 2 * Y, 0], [b, 0, 0], shut);
  // The ground itself is a piece of the carving, 'ground' (hg_mesh.py, board).
  g.quad([x1, -Y, -Z], [-d, 0, 0], [0, 0, 2 * Z], up);                    // cheek on the left
  g.quad([x0, Y, -Z], [d, 0, 0], [0, 0, 2 * Z], up);                       // on the right
  g.quad([x1, -Y, -Z], [0, 2 * Y, 0], [-d, 0, 0], along);                  // floor
  g.quad([x0, -Y, Z], [0, 2 * Y, 0], [d, 0, 0], along);                    // soffit
}

function carving(g, p, U) {
  const s = p.sheet(FORMS[p.with.form][1]), side = p.sheet('wall');
  for (const m of Object.values(relief[p.with.form])) {
    const at = [], n = m.v.length / 3, front = new Uint8Array(n);
    for (let i = 0; i < m.front * 3; i++) front[m.f[i]] = 1;
    for (let i = 0; i < n; i++) {
      const [x, y, z] = m.v.slice(i * 3, i * 3 + 3), k = m.n.slice(i * 3, i * 3 + 3);
      // A side wall stands in the shade of the cut and has a sheet of its own, dark and
      // without slopes: slopes of the front, drawn on a wall, sent its light astray and
      // left white slivers along the outlines.
      const uv = front[i] ? s.uv(m.uv[i * 2], m.uv[i * 2 + 1]) : side.uv(1 + z * .4, 4 + (x + y + 804) * .5);
      g.mat(front[i] ? s.mat : side.mat);
      // The foot of a wall goes 2 mm into the ground: in its very plane it let light through.
      at.push(g.vertex([(GROUND + (!front[i] && z < .05 ? -2 : z)) * U, x * U, y * U], [k[2], k[0], k[1]], uv));
    }
    // Walls that lie in the very plane of a cheek, floor or soffit are not seen, and fought with it.
    const out = i => [Math.abs(m.v[i * 3]) > 343.8 && Math.sign(m.v[i * 3]), Math.abs(m.v[i * 3 + 1]) > 459.3 && 2 * Math.sign(m.v[i * 3 + 1])], lost = (a, b, c) => { const [p, q, r] = [a, b, c].map(out); return [0, 1].some(k => p[k] && p[k] === q[k] && p[k] === r[k]); };
    for (let i = 0; i < m.f.length; i += 3) if ((g.mat(i < m.front * 3 ? s.mat : side.mat), i < m.front * 3) ||!lost(m.f[i], m.f[i + 1], m.f[i + 2])) g.tri(at[m.f[i]], at[m.f[i + 1]], at[m.f[i + 2]]);
  }
}

// The turned case: plain roll, then a band of pearl and leaf, 34 times round
// (counted in both plates), then a hollow down to the bezel.
const RIM = [[1, 0], [1, 45], [.998, 49], [.988, 53], [.974, 55], [.962, 54], [.953, 49.5], [.945, 46.4], [.878, 46.4], [.874, 51.6], [.864, 52.4], [.855, 51], [.849, 47], [.846, 32]];
function rim(g, U, far) {
  const R = CLOCK.r * U, seg = far ? 40 : 72;
  g.mat(CARVE);
  g.turn((far ? RIM.filter((_, i) => [0, 1, 3, 5, 7, 8, 10, 13].includes(i)) : RIM).map(([r, z]) => [r * R, z * U]), seg);
  if (far) return; // a pearl is half a pixel at ten metres
  for (let i = 0; i < 34; i++) {
    const a = (i + .5) / 34 * TAU, w = TAU / 34;
    // Sunk 3 mm between the plain half round and the fillet: a dark tick stands beside every bead.
    pearl(g, .932 * R, a, 46.3 * U, 2.9 * U, 2.75 * U, 4.2 * U, 8, 2);
    for (const e of [-1, 1]) pearl(g, .934 * R, a + e * w * .33, 46.3 * U, 1.9 * U, 1.5 * U, 2.6 * U, 6, 1);
    tongue(g, R, a, w, U);
  }
}
// Half a ball on the ring: `t` along it, `r` across, `h` out.
function pearl(g, at, a, z, t, r, h, n, rows) {
  const c = Math.cos(a), s = Math.sin(a), v = (q, b) => { const o = Math.cos(b), i = Math.sin(b), x = Math.cos(q) * o, y = Math.sin(q) * o, m = [x / r, y / t, i / h], l = Math.hypot(...m); const X = at + x * r, Y = y * t; return g.vertex([X * c - Y * s, X * s + Y * c, z + i * h], [(m[0] * c - m[1] * s) / l, (m[0] * s + m[1] * c) / l, m[2] / l], [X, Y]); };
  const ring = j => Array.from({length: n}, (_, i) => v(i / n * TAU, j / (rows + 1) * Math.PI / 2 * 1.08)), R = [];
  for (let j = 0; j <= rows; j++) R.push(ring(j));
  const top = v(0, Math.PI / 2);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; g.tri(R[j][i], R[j][k], R[j + 1][k]); g.tri(R[j][i], R[j + 1][k], R[j + 1][i]); }
  for (let i = 0; i < n; i++) g.tri(R[rows][i], R[rows][(i + 1) % n], top);
}
// A rounded leaf inside each pearl, its end to the dial.
function tongue(g, R, a, w, U) {
  const P = (r, q, z) => { const b = a + q * w; return [r * R * Math.cos(b), r * R * Math.sin(b), z * U]; }, N = (q, k) => { const b = a + q * w, l = Math.hypot(1, k, .5); return [(.5 * -Math.cos(b) - k * Math.sin(b)) / l, (-.5 * Math.sin(b) + k * Math.cos(b)) / l, 1 / l]; };
  const row = [[.916, .44, 46.3, 47.4], [.904, .42, 46.3, 49.4], [.890, .32, 46.3, 50.0], [.878, .10, 46.3, 48.2]].map(([r, q, e, m]) => [g.vertex(P(r, -q, e), N(-q, -1.2), [0, r]), g.vertex(P(r, 0, m), N(0, 0), [.1, r]), g.vertex(P(r, q, e), N(q, 1.2), [.2, r])]);
  for (let j = 0; j < 3; j++) for (const i of [0, 1]) { const [A, B, C, D] = [row[j][i], row[j][i + 1], row[j + 1][i + 1], row[j + 1][i]]; g.tri(A, B, C); g.tri(A, C, D); }
}

// Bezel, dial, boss of the hands and the glass; or the mirror.
function face(g, p, U) {
  const R = CLOCK.r * U, k = CLOCK.r / 130.6;
  g.mat(BRASS);
  g.turn([[.847, 40], [.846, 45.5], [.836, 47.4], [.826, 47], [.822, 45.2], [.812, 44.6], [.800, 43], [.790, 39.5], [.788, 33]].map(([r, z]) => [r * R, z * U]), 72);
  if (p.with.mirror) { g.mat('store/mirror'); cap(g, .80 * R, 72, (x, y) => 42 * U, false, (x, y) => [x, y]); return; }
  if (p.with.open) return;
  const s = p.sheet('dial'), q = 1000 / (U * 1000) / k;
  g.mat(s.mat);
  cap(g, .795 * R, 72, () => 34 * U, true, (x, y) => s.uv(s.w / 2 + x * q, s.h / 2 + y * q));
  g.mat(GLASS); cap(g, .806 * R, 48, r => (44 + 4.5 * (1 - r * r)) * U, false, (x, y) => [x, y]);
}
// A round sheet, flat or domed. z takes the share of the radius.
function cap(g, R, n, z, flat, uv) {
  // The baked light is taken at the points. A disc with points in its middle and on its
  // rim alone has them all hidden, under the boss of the hands and behind the bezel, and
  // the white dial came out grey. So rings that lie open, the first just outside the boss.
  // The dial is bored for the pipe of the hour hand: its first ring is the hole.
  const rows = flat ? [5 * U / R, .058, .2, .4, .6, .8, .93, .978, 1] : [0, .35, .65, .86, 1], v = rows.map((r, j) => Array.from({length: j || flat ? n : 1}, (_, i) => { const a = i / n * TAU, x = r * R * Math.cos(a), y = r * R * Math.sin(a), d = (z(Math.min(1, r + .01)) - z(Math.max(0, r - .01))) / ((Math.min(1, r + .01) - Math.max(0, r - .01)) * R), l = Math.hypot(1, d); return g.vertex([x, y, z(r)], [-d * Math.cos(a) / l, -d * Math.sin(a) / l, 1 / l], uv(x, y)); }));
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; if (!flat) g.tri(v[0][0], v[1][i], v[1][k]); for (let j = flat ? 0 : 1; j < rows.length - 1; j++) { g.tri(v[j][i], v[j + 1][i], v[j + 1][k]); g.tri(v[j][i], v[j + 1][k], v[j][k]); } }
}
function speck(g, U) { g.mat(BRASS); g.quad([-1 * U, -1 * U, 0], [2 * U, 0, 0], [0, 2 * U, 0]); }

// Hands after Rau, who shows them near seven minutes to eleven: a pierced-looking
// heart far out on the hour hand, and a lozenge as counterpoise. The plate beside the
// Taunay, near three o'clock, gives the boss (.015 across), the heart .018 broad that ends
// at the rim of the gilt disc, and a swelling a third of the way up the minute hand.
// Half breadths along the hand.
const HOUR = [[-27, 0], [-24, 1.3], [-19, 3.6], [-14, 2.0], [-9, 1.3], [-6, 3.4], [-3, 4.8], [0, 5.2], [3, 4.8], [6, 3.2], [10, 2.0], [24, 2.4], [32, 1.8], [35, 3.0], [39, 7.4], [44, 9.2], [48, 8.0], [52, 4.0], [55, 1.6], [58, 0]];
const MINUTE = [[-30, 0], [-26, 1.4], [-21, 3.0], [-15, 1.5], [-10.5, 1.1], [-7.4, 4.0], [-5, 6.0], [0, 7.6], [5, 6.0], [7.4, 4.0], [10.5, 1.5], [24, 1.8], [29, 3.4], [34, 4.2], [39, 3.4], [44, 1.6], [64, 1.2], [67, 2.2], [71, 3.0], [76, 1.5], [90, 0]];
// `bore`: radius of the hole for the pipe that comes through it.
function hand(g, U, S, bore = 0) {
  g.mat(STEEL);
  if (bore) {
    const width = y => { const i = S.findIndex((r, k) => k && r[0] >= y), [a, u] = S[i - 1], [b, v] = S[i]; return u + (v - u) * (y - a) / (b - a); };
    S = [...S.filter(([y]) => Math.abs(y) > bore), ...Array.from({length: 9}, (_, i) => -bore * Math.cos(i / 8 * Math.PI)).map(y => [y, width(y)])].sort((a, b) => a[0] - b[0]);
  }
  const T = 1.1, rows = S.map(([y, w]) => [Math.max(w, .05), y].map(v => v * U)), hole = y => Math.sqrt(Math.max(0, (bore * U) ** 2 - y * y));
  // Two flanks that meet in a low ridge, and the edge down to the dial.
  for (const e of [-1, 1]) for (let i = 0; i + 1 < rows.length; i++) {
    const [w0, y0] = rows[i], [w1, y1] = rows[i + 1], h = T * U, n = [e * .35, 0, .937];
    const a = g.vertex([e * hole(y0), y0, h], n, [0, y0]), b = g.vertex([e * hole(y1), y1, h], n, [0, y1]), c = g.vertex([e * w1, y1, h * .55], n, [w1, y1]), d = g.vertex([e * w0, y0, h * .55], n, [w0, y0]);
    if (e > 0) { g.tri(a, d, c); g.tri(a, c, b); } else { g.tri(a, c, d); g.tri(a, b, c); }
    const l = Math.hypot(y1 - y0, w1 - w0), m = [e * (y1 - y0) / l, -(w1 - w0) / l, 0], q = [[e * w0, y0, h * .55], [e * w1, y1, h * .55], [e * w1, y1, 0], [e * w0, y0, 0]].map(v => g.vertex(v, m, [v[1], v[2]]));
    if (e > 0) { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); } else { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
  }
}
