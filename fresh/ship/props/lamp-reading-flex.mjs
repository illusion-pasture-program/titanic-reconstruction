// The movable reading lamp at the head of the bed in A-37: a slim plated body on a holder at the
// wall, a stem that leans out over the headboard, a dark shade like a flat tent, tilted, and
// six metres of twisted flex, most of it in a heap of ten turns between a hook and the headboard.
// Titanic, st0375 and st0376. Why it hangs, sizes and what is inferred: crew/props/lamp-reading-flex.md.
// Sizes that the flex needs too: lamp-reading-flex/shape.mjs. Its way was laid by
// lamp-reading-flex/flex.mjs and is kept in _lamp-reading-flex.json.
//
// Axes: x out of the wall, y to the right, z up; origin on the wall behind the holder.
// In A-37: 89.733, -6.635 of the plan, 1.060 over the floor, turn 0. The flex is laid over the
// pillows of that bed and into the plug strip of that wall: it fits no other place.
import {readFileSync} from 'node:fs';
import {BODY, HOOK, PLUG, SHADE, STEM, STUD} from './lamp-reading-flex/shape.mjs';

const LINE = JSON.parse(readFileSync(new URL('./_lamp-reading-flex.json', import.meta.url), 'utf8')).line;
const PLATED = 'store/nickel-plate', CLOTH = 'store/bookcloth-green', FLEX = 'store/rope-tarred', TAU = Math.PI * 2;
const mm = a => typeof a === 'number' ? a / 1000 : a.map(mm), range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], along = (a, d, t) => a.map((v, i) => v + d[i] * t);
// A frame at `o` (mm) with its Z along `z`.
const frame = (o, z) => { const Z = unit(z), X = unit(cross(Math.abs(Z[1]) < .9 ? [0, 1, 0] : [1, 0, 0], Z)); return {X, Y: cross(Z, X), Z, o: mm(o), flip: false}; };

const RING = [108, 8, 381];       // middle of the ring on top

const N = {
  near: {turn: 16, small: 9, cone: 36, stem: 9, ring: 18, wire: 4, body: 1},
  plain: {turn: 9, small: 6, cone: 20, stem: 6, ring: 9, wire: 3, body: 2},
  far: {cone: 8},
};

export default {
  name: 'lamp-reading-flex', label: 'Reading lamp with its flex',
  evidence: 'Father Browne, Titanic A-37, 1912 (st0375, st0376); for the kind, and that it hangs on the wall with its flex over a hook: Harland & Wolff H1485 and The Shipbuilder 1911, Fig. 110; for holder and cleat: Fig. 111 (Olympic)', status: 'photograph',
  note: 'From the picture: outline and tilt of the shade, stem, collar, ring on top, breadth and place of the coil, the loop over the pillow, the plug. Inferred: the lower part of the body and the holder, hidden by the pillows and drawn after Olympic; socket and bulb; the hook; every hue; the way of each single turn of the flex.',
  mount: 'wall', up: 1.06, budget: 2820, wear: 1, material: PLATED,
  options: {form: 'plain', lit: false},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 7000}, far: {with: {form: 'far'}, at: 8, budget: 220}},
  joints: {plug: mm([16, PLUG.y, PLUG.z])},
  look: mm([110, -30, 200]),
  photos: [
    // These points are no measurement. They hand the solved camera of A-37 (crew/photos/a37.json) to
    // the bench: places in the axes of the lamp, and where that camera sees them.
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0375.png', crop: [720, 300, 1090, 620], note: 'Titanic, A-37', light: 'day', points: POINTS()},
    {file: '../cleanTitanic2/evidence/video-every-picture/stills/st0376.png', crop: [430, 250, 730, 560], note: 'Titanic, A-37, the second picture', light: 'day'},
    {file: 'harland-wolff/H1485.jpg', crop: [500, 250, 620, 410], note: 'Olympic: hangs on the wall', light: 'day'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_110.jpg', crop: [2230, 740, 2540, 1160], note: 'Olympic, Fig. 110: dark shade, slim body, flex over a hook', light: 'day'}],

  draw(g, p) {
    const {form, lit} = p.with, n = N[form]; g.step = 9;
    if (form === 'far') far(g, n); else { holder(g, n); lamp(g, n, lit); shade(g, n); flex(g, form === 'near'); }
    if (lit) { // out of the wide mouth, and a little by the top
      g.lamp(mm(along(SHADE.o, SHADE.axis, 12)), [1, .72, .42], .55, .03); g.lamp(mm(along(SHADE.o, SHADE.axis, 96)), [1, .72, .42], .12, .02);
    }
  },
};

function POINTS() {
  const C = {eye: [92.9928, -8.0661, 25.9684], f: [-.9798027, .1937135, .049617], u: [.0487902, -.0090397, .9987681], focal: 1763.42, w: 1132, h: 1080}, r = cross(C.f, C.u);
  return [[0, -475, -50], [0, 90, 350], [0, 300, -60], [0, -300, 420], [130, 0, 225], [260, -250, 0], [400, 200, 100], [500, -270, 25], [350, -100, 330]].map(q => { const d = sub([89.733 + q[0] / 1000, -6.635 + q[1] / 1000, 26.151 + q[2] / 1000], C.eye), z = dot(d, C.f); return [...mm(q), C.w / 2 + C.focal * dot(d, r) / z, C.h / 2 - C.focal * dot(d, C.u) / z]; });
}

// --- at the wall: the holder, the hook for the flex, a small stud ---------------------------------------
function holder(g, n) {
  const {x, y, foot} = BODY; g.mat(PLATED);
  g.box(mm([0, y - 10, foot - 4]), mm([3, y + 10, 54]), {bevel: n.body === 1 ? .0008 : 0, skip: '-x'});
  g.tube([[1, -11], [18, -21], [36, -23], [50, -13], [53, 0], [50, 13], [36, 23], [18, 21], [1, 11]].filter((_, i) => n.body === 1 || i % 2 === 0).map(([a, b]) => mm([a, y + b, foot - 2.4])), mm(2.4), n.wire);
  g.tube([mm([2, y, 36]), mm([x - 12, y, 36])], mm(4), n.small);
  g.at(frame([0, HOOK.y, HOOK.z], [1, 0, 0]), () => g.turn((n.body === 1 ? [[25, 0], [24, 4], [18, 10], [9, 14], [2, 15]] : [[25, 0], [20, 9], [2, 15]]).map(mm), n.turn));
  g.tube(HOOK.line.map(([a, z]) => mm([a, HOOK.y, HOOK.z + z])), mm(HOOK.r), n.wire + 1, {caps: true});
  g.at(frame([0, STUD.y, STUD.z], [1, 0, 0]), () => g.turn([[11, 0], [10, 3], [6, 4.5]].map(mm), n.small));
  g.mat('store/ebonised'); g.at(frame([0, STUD.y, STUD.z], [1, 0, 0]), () => g.turn([[6, 4], [6, 10], [4, 12], [0, 12.5]].map(mm), n.small));
}

// --- body, stem, socket and bulb ----------------------------------------------------------------------------
function lamp(g, n, lit) {
  g.mat(PLATED);
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: mm([BODY.x, BODY.y, BODY.foot]), flip: false}, () => g.turn(BODY.line.filter((_, i) => n.body === 1 || ![0, 3, 5, 6, 8, 10, 11, 15].includes(i)).map(mm), n.turn));
  const {a, b, ra, rb} = STEM, d = unit(sub(b, a)), ball = (o, r) => g.at(frame(o, d), () => g.turn(range(-70, 70, n.body === 1 ? 7 : 3).map(t => mm([r * Math.cos(t * Math.PI / 180), r * Math.sin(t * Math.PI / 180)])), n.small));
  ball(along(a, d, 2), 9.5);
  g.tube(range(0, 1, 2).map(t => mm(a.map((v, i) => v + (b[i] - v) * t))), t => mm(ra + (rb - ra) * t), n.stem);
  ball(b, 7);
  // The socket stands in the axis of the shade; an elbow joins it to the stem.
  const at = h => along(SHADE.o, SHADE.axis, h), Z = h => frame(at(h), SHADE.axis);
  g.tube([mm(b), mm(at(9))], mm(4), n.wire + 1);
  g.at(Z(0), () => {
    g.turn([[0, 5], [9, 5], [12, 8], [12, 24], [13.6, 25], [13.6, 29], [12, 30], [11.5, 40], [9, 40]].filter((_, i) => n.body === 1 || ![0, 6].includes(i)).map(mm), n.small);
    g.mat(lit ? 'store/lamp-glass' : 'store/glass-obscured'); g.turn([[9, 40], [11, 45], [17, 55], [18.5, 63], [16, 71], [9, 77], [2, 80], [0, 81]].filter((_, i) => n.body === 1 || i % 2 === 0 || i === 7).map(mm), n.small);
  });
}

// --- the shade -------------------------------------------------------------------------------------------------
const SLOPE = (SHADE.rim - SHADE.top) / Math.hypot(SHADE.rim - SHADE.top, SHADE.high), rolled = (r, k) => (i, j) => { const s = r[i] / SLOPE, a = j / k * TAU * SLOPE; return mm([s * Math.cos(a), s * Math.sin(a)]); };
function shade(g, n) {
  const {o, axis, rim, top, high, thick} = SHADE, F = frame(o, axis), R = h => rim + (top - rim) * h / high;
  const row = (r, h, k = n.cone) => Array.from({length: k}, (_, j) => mm([r * Math.cos(j / k * TAU), r * Math.sin(j / k * TAU), h]));
  g.at(F, () => {
    g.mat(CLOTH);
    // Outside, over the edge, and up inside.
    // Rolled out flat, a cone is a piece of a ring: so was the cloth cut.
    const roll = r => rolled(r, n.cone);
    g.loft([row(rim - .4, -.6), row(R(high * .5), high * .5), row(top, high)], {closeU: true, uv: roll([rim, R(high * .5), top])});
    g.loft([row(top - thick, high), row(R(high * .5) - thick, high * .5), row(rim - thick - .8, -.6)], {closeU: true, uv: roll([top, R(high * .5), rim])});
    // The bound edge at the mouth.
    g.tube([...range(0, 1, n.cone).map(t => mm([rim * Math.cos(t * TAU), rim * Math.sin(t * TAU), .6]))], mm(1.7), n.wire);
    g.mat(PLATED);
    // Three wires carry it from the socket; a gallery closes the top.
    for (let i = 0; i < 3; i++) { const t = (i + .3) / 3 * TAU, q = (r, h) => mm([r * Math.cos(t), r * Math.sin(t), h]); g.tube([q(12.5, 27), q(34, 34), q(R(50) - 1.4, 50)], mm(1.2), n.wire); }
    g.turn((n.body === 1 ? [[top + .4, high - 3], [top + 1.6, high - 1], [top + 1.2, high + 1.6], [top - 3, high + 2.6], [9, high + 3.4]] : [[top + 1.6, high - 2], [top + 1.4, high + 2], [9, high + 3.4]]).map(mm), n.turn);
    g.mat('store/bronze-dark'); g.turn([[9, high + 3], [9.5, high + 6], [8.5, high + 10], [5, high + 12.5], [0, high + 13]].map(mm), n.small);
  });
  // The ring by which it is carried has fallen over to the left; place and size from the picture.
  const head = along(o, axis, high + 5), c = RING, d = unit(sub(c, head)), near = along(c, d, -17); g.mat(PLATED);
  g.tube([mm(along(head, d, 6)), mm(near)], mm(2.6), n.wire + 1);
  g.at(frame(near, d), () => g.turn([[2.4, -7], [5, -4], [5.6, 0], [3.5, 4]].map(mm), n.small));
  const e = unit(cross([1, 0, 0], d)); g.tube(range(0, 1, n.ring).map(t => mm(c.map((v, i) => v + 17 * (d[i] * Math.cos(t * TAU) + e[i] * Math.sin(t * TAU))))), mm(2.3), n.wire + 1);
}

// --- the flex ---------------------------------------------------------------------------------------------------------
const R = 2.5;
// Leaves out points that lie within `off` of the line without them.
function thin(P, off) {
  const keep = new Set([0, P.length - 1]), go = (a, b) => { const d = sub(P[b], P[a]), l = dot(d, d); let far = 0, k = -1; for (let i = a + 1; i < b; i++) { const w = sub(P[i], P[a]), t = Math.min(1, Math.max(0, dot(w, d) / l)), q = len(sub(w, d.map(v => v * t))); if (q > far) { far = q; k = i; } } if (far > off) { keep.add(k); go(a, k); go(k, b); } }; go(0, P.length - 1);
  return P.filter((_, i) => keep.has(i));
}
export const PLAIN = thin(LINE, 1.9);
export const FINE = thin(LINE.slice(0, -1).flatMap((b, i) => { const a = LINE[Math.max(0, i - 1)], c = LINE[i + 1], d = LINE[Math.min(LINE.length - 1, i + 2)]; return [0, 1 / 3, 2 / 3].map(t => b.map((_, m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); }).concat([LINE.at(-1)]), .7);
function flex(g, near) {
  // The lay of the two cords is in the figure of the stuff. With three sides a cord has to be a
  // little fatter to look as broad.
  // It begins in the foot of the socket and ends in the plug.
  const way = L => [along(SHADE.o, SHADE.axis, 11), ...L, [38, PLUG.y, PLUG.z]].map(mm);
  g.mat(FLEX); if (near) g.tube(way(FINE), mm(R), 5); else g.tube(way(PLAIN), mm(R * 1.12), 3);
  g.mat('store/ebonised'); g.at(frame([16, PLUG.y, PLUG.z], [1, 0, 0]), () => g.turn([[10, 0], [11, 2], [11, 14], [8, 20], [4, 27], [2, 28]].map(mm), near ? 16 : 8));
}

// --- from 8 m on: the outline ------------------------------------------------------------------------------------------------
function far(g, n) {
  const {o, axis, rim, top, high} = SHADE, row = (r, h) => Array.from({length: n.cone}, (_, j) => mm([r * Math.cos(j / n.cone * TAU), r * Math.sin(j / n.cone * TAU), h]));
  g.mat(CLOTH); g.at(frame(o, axis), () => { g.loft([row(rim, 0), row(top, high)], {closeU: true, both: true, uv: rolled([rim, top], n.cone)}); });
  // The coil: every third link of four turns, as flat bands of the same cover; and the runs.
  const band = (P, w) => g.loft(P.map((p, i) => { const t = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), s = unit(cross([1, 0, 0], t)); return [-w, w].map(k => mm(p.map((v, q) => v + s[q] * k))); }), {both: true});
  g.mat(FLEX); const end = Math.round(LINE.length * .62); band(LINE.slice(12, Math.round(end * .4)).filter((_, i) => i % 7 === 0), 11); band(thin(LINE.slice(end), 13), 2.6);
  g.mat(PLATED); g.tube([mm([BODY.x, BODY.y, BODY.foot]), mm([BODY.x, BODY.y, 120])], mm(18), 5); g.tube([mm(STEM.a), mm(STEM.b)], mm(6.5), 4); g.tube([mm(along(o, axis, high)), mm(along(RING, [0, 0, 1], 14))], mm(7), 3);
}
