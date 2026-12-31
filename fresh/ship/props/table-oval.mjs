// The oval table of B-58: a polished mahogany top on THREE square legs, set a
// third of a turn apart, tapered and splayed; a frame with one pale line near
// its foot; pale lines round the faces of the legs; a three-cornered shelf with
// hollow sides half way down. See crew/props/table-oval.md.
//
// Sizes in metres, read from H1728 (7200 pixels) with the room's own camera:
//   top      a true oval, 1.2 pixels off (half a millimetre), .500 x .441
//   legs     each with its own place and turn, 1.5 pixels off; about 120 degrees apart
//   shelf    two of its hollow sides, seen past the left leg, one and the same bow
// All of it hangs on one height, .740, which the picture gives only within
// about 15 mm: lower, the top would run into the armchair and the sofa.
// "Inferred" where it says so.
//
// Axes: x to the front (the long side the photographer saw), y to the right
// along the length, z up.
import {add, sub, mul, dot, cross, unit, len} from '../core.mjs';

const WOOD = 'store/mahogany', LINE = 'store/boxwood', SCREW = 'store/brass-satin', BLOCK = 'store/pine';
const TAU = 2 * Math.PI, RAD = Math.PI / 180;

const TOP = .740, HALF = [.2206, .2501];                 // half the breadth (x), half the length (y)
const EDGE = {round: .0050, under: .7225};               // rounded upper arris; lower edge of the board
const FRAME = {inset: .0270, foot: .6755, line: [.6791, .6828], thick: .018};      // thickness inferred
// Legs: [place on the oval of the frame, its turn from square to the middle, faces with lines].
// Faces: 0 outer, 1 right, 2 inner, 3 left, for whoever looks at the outer one.
// Seen: outer and plain left (front leg); inner lined, left plain (the leg at the
// back on the left); one side lined, inner plain (the leg on the right). So the
// lines do not lie alike on all three. Outer faces of the last two: inferred.
const LEGS = [
  {at: -101.2, turn: -5, lined: [0, 2]},
  {at: 135.5, turn: 1.8, lined: [0, 2]},
  {at: 21.5, turn: 8.8, lined: [0, 3]},
];
const LEG = {wide: .0258, foot: .0152, splay: .0287, proud: .0070, from: .672};     // splay: outward, at the floor
const INLAY = {in: .0021, wide: .0034, head: .6680, end: .2785, block: [.6765, .7180]};
const SHELF = {top: .2809, thick: .0140, bow: .0523, out: .007};                     // bow of the hollow sides; fitted, 1.5 pixels off

// The oval, by its own angle: 0 at the right end, -90 in front.
const oval = (q, inset, z) => [-(HALF[0] - inset) * Math.sin(q), (HALF[1] - inset) * Math.cos(q), z];
// Four corners with their own light, wound so that the light falls on the outside.
function patch(g, p, n, uv) {
  const v = p.map((q, i) => g.vertex(q, n[i], uv[i]));
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { const w = dot(cross(sub(p[j], p[i]), sub(p[k], p[i])), add(n[i], add(n[j], n[k]))); if (Math.abs(w) < 1e-14) continue; w > 0 ? g.tri(v[i], v[j], v[k]) : g.tri(v[i], v[k], v[j]); }
}
// A band round the oval between two lines [inset, z], its normals given as [out, up].
function band(g, N, a, b, na, nb, uv) {
  const out = q => unit([-Math.sin(q) / HALF[0], Math.cos(q) / HALF[1], 0]), dir = (q, [o, u]) => unit(add(mul(out(q), o), [0, 0, u]));
  const girth = .2355, drop = Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i < N; i++) {
    const [q, r] = [i / N * TAU, (i + 1) / N * TAU], P = [oval(q, ...a), oval(r, ...a), oval(r, ...b), oval(q, ...b)];
    patch(g, P, [dir(q, na), dir(r, na), dir(r, nb), dir(q, nb)], uv ? P.map(uv) : [[a[1], q * girth], [a[1], r * girth], [a[1] - drop, r * girth], [a[1] - drop, q * girth]]);
  }
}
const outline = (N, inset) => Array.from({length: N}, (_, i) => oval(i / N * TAU, inset, 0).slice(0, 2));
// One figure over the whole top, along its length.
const plank = ([x, y]) => [x + .37, y + .21], under = ([x, y]) => [x + .05, y + .80];

// --- where a leg stands at a height ---------------------------------------------------
function legAt(L, z) {
  const c = oval(L.at * RAD, FRAME.inset, 0), r = unit(c), k = Math.max(0, (LEG.from - z) / LEG.from), w = LEG.wide + (LEG.foot - LEG.wide) * k;
  const q = Math.atan2(r[1], r[0]) + L.turn * RAD, out = [Math.cos(q), Math.sin(q), 0];
  return {p: add(add(c, mul(r, LEG.splay * k + LEG.proud - LEG.wide / 2)), [0, 0, z]), out, w};
}

export default {
  name: 'table-oval', label: 'Oval table on three legs',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) at 7200 pixels; for its kind H1729 (Titanic, another first-class room: oval, four legs, a shelf)', status: 'photograph',
  note: 'Top, frame, legs, lines and shelf measured from the photograph. Inferred: mahogany and boxwood (only tones are seen), the feet, the underside, thickness of the frame, lines on faces turned away. Height over all .74, good to about 15 mm. Maker not known.',
  mount: 'floor', budget: 4000, wear: 1,
  material: WOOD,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 7}},
  // `lamp`: middle of the top. `lamp-b58`: where the lamp of H1728 stood, read from its image in the polished top (#2156).
  joints: {lamp: [0, 0, TOP], 'lamp-b58': [.023, .004, TOP]},
  look: [0, 0, .70],
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [760, 640, 1030, 908], note: 'B-58, 1912', light: 'day', shift: true, points: [
      [.1933, -.0561, .668, 853.50, 783.05], [.1998, -.0359, .668, 863.50, 785.71], [.1932, -.0561, .6765, 853.83, 779.05], [.1997, -.0358, .6765, 863.33, 780.88],      // corners of the lines, front leg
      [-.1304, -.1644, .2785, 825.00, 867.18], [-.1425, -.1547, .2785, 829.00, 866.35],     // their end on the leg at the back
      [-.0045, -.2500, .737, 783.33, 706.91], [-.1251, -.2060, .737, 808.33, 691.91], [-.2073, -.0855, .737, 858.33, 687.08], [-.1792, .1458, .737, 950.00, 702.08], [-.0652, .2389, .737, 991.67, 724.73]]},      // on the outline of the top
    {file: 'harland-wolff/H1729.jpg', crop: [890, 620, 1180, 926], note: 'Its kind: another room of Titanic', light: 'day'},
    {file: 'harland-wolff/H1604.jpg', crop: [330, 590, 510, 700], note: 'Olympic, the sister of B-58', light: 'day'}],
  // Read from H1728: 138.2705, 11.7905, length turned 125.26 degrees. The older kind stands at 138.30, 11.81, turned 145.06.
  as: {'first/table': {at: [.0130, .0329, 0], turn: -109.80 * RAD}},

  draw(g, p) {
    const form = p.with.form, near = form === 'near', far = form === 'far', N = near ? 144 : far ? 28 : 72;
    top(g, N, near, far); frame(g, N, near, far);
    for (const L of LEGS) leg(g, L, near, far);
    shelf(g, near, far); if (near) underneath(g);
  },
};

function top(g, N, near, far) {
  g.mat(WOOD);
  const R = EDGE.round, lo = EDGE.under, e = .0012;
  // The board from above, dead flat: in squares, not in rings, or the polish shows them.
  g.fill(outline(N, R), ([x, y]) => [x, y, TOP], {uv: plank, step: far ? .30 : near ? .05 : .09});
  // Rounding, edge, underside as far as the frame.
  const steps = far ? 1 : near ? 6 : 3, arc = Array.from({length: steps + 1}, (_, i) => { const a = i / steps * Math.PI / 2; return {p: [R * (1 - Math.sin(a)), TOP - R * (1 - Math.cos(a))], n: [Math.sin(a), Math.cos(a)]}; });
  for (let i = 0; i < steps; i++) band(g, N, arc[i].p, arc[i + 1].p, arc[i].n, arc[i + 1].n, plank);
  band(g, N, [0, arc.at(-1).p[1]], [0, lo + e], [1, 0], [1, 0]);
  if (!far) band(g, N, [0, lo + e], [e, lo], [1, 0], [0, -1]);
  band(g, N, [far ? 0 : e, lo], [FRAME.inset + (far ? .002 : .004), lo], [0, -1], [0, -1], under);
}

function frame(g, N, near, far) {
  const {inset: s, foot, line: [a, b], thick} = FRAME, e = .0008, lo = foot, out = [1, 0], hi = EDGE.under + .0005;
  const strip = (m, z0, z1) => { g.mat(m); band(g, N, [s, z0], [s, z1], out, out); };
  if (far) { strip(WOOD, hi, b); strip(LINE, b, a); strip(WOOD, a, lo); } else { strip(WOOD, hi, b); strip(LINE, b, a); strip(WOOD, a, lo + e); band(g, N, [s, lo + e], [s + e, lo], out, [0, -1]); }
  g.mat(WOOD); band(g, N, [far ? s : s + e, lo], [s + thick, lo], [0, -1], [0, -1], under);
  if (far) return;
  band(g, Math.round(N / 2), [s + thick, lo], [s + thick, hi], [-1, 0], [-1, 0]);
  // The board from below, inside the frame.
  g.fill(outline(Math.round(N / 2), s + thick - .002), ([x, y]) => [x, y, EDGE.under], {uv: under, flip: true, step: .15});
}

function leg(g, L, near, far) {
  const c = far ? 0 : .0011, {in: s, wide: w, head, end, block} = INLAY, hi = EDGE.under;
  // Heights where something begins: the block, the lined face, the plain foot.
  const Z = far ? [hi, LEG.from, end, 0] : [hi, block[1], block[1] - w, block[0] + w, block[0], LEG.from, head, head - w, ...(near ? [.60, .53, .46, .39, .33] : [.54, .41]), end + w, end, ...(near ? [.20, .10] : [.14]), .0008, 0];
  const lined = z => z < block[1] && z > block[0] ? (z > block[1] - w || z < block[0] + w ? 2 : 1) : z < head && z > end ? (z > head - w || z < end + w ? 2 : 1) : 0;
  const S = Z.map(z => legAt(L, z)), shift = L.at / 97;
  for (let f = 0; f < 4; f++) {
    // Outer, right, inner, left: out of the face, and across it to the right.
    const dirs = S.map(q => { const o = q.out, r = [-o[1], o[0], 0]; return [[o, r], [r, mul(o, -1)], [mul(o, -1), mul(r, -1)], [mul(r, -1), o]][f]; });
    const N = i => { const [n] = dirs[i], up = unit(sub(at(i, 0), at(i + 1, 0))); return unit(sub(n, mul(up, dot(n, up)))); };
    const ease = i => Z[i] === 0 && !far ? .0008 : 0, at = (i, u, d = 0) => { const [n, a] = dirs[i], q = S[i]; return add(add(q.p, mul(n, q.w / 2 - d - ease(i))), mul(a, u)); };
    const lines = L.lined.includes(f);      // far off too: they are a third of the face, and it would turn dark
    for (let i = 0; i < Z.length - 1; i++) {
      const n = N(i), k = lines ? lined((Z[i] + Z[i + 1]) / 2) : 0, h = j => S[j].w / 2 - ease(j), row = (u0, u1, mat) => { g.mat(mat); const p = [at(i, u0(i)), at(i, u1(i)), at(i + 1, u1(i + 1)), at(i + 1, u0(i + 1))]; patch(g, p, [n, n, n, n], [[u0(i), Z[i]], [u1(i), Z[i]], [u1(i + 1), Z[i + 1]], [u0(i + 1), Z[i + 1]]].map(([u, v]) => [u + f * .07 + shift, v])); };
      const E = j => h(j) - c, A = j => h(j) - s, B = j => h(j) - s - w, neg = q => j => -q(j);
      if (!k) row(neg(E), E, WOOD);
      else { row(neg(E), neg(A), WOOD); row(A, E, WOOD); if (k === 2) row(neg(A), A, LINE); else { row(neg(A), neg(B), LINE); row(neg(B), B, WOOD); row(B, A, LINE); } }
      // The arris to the next face, taken off with a stroke of the plane.
      if (c) { g.mat(WOOD); const m = dirs[i][1], up = unit(sub(at(i, 0), at(i + 1, 0))), n2 = unit(sub(m, mul(up, dot(m, up)))), P = j => [at(j, h(j) - c), at(j, h(j), c)], [a, b] = P(i), [d, e] = P(i + 1); patch(g, [a, b, e, d], [n, n2, n2, n], [[f * .07, Z[i]], [f * .07 + .0016, Z[i]], [f * .07 + .0016, Z[i + 1]], [f * .07, Z[i + 1]]]); }
    }
  }
  if (far) return; g.mat(WOOD);
  const q = legAt(L, 0), r = [-q.out[1], q.out[0], 0], h = q.w / 2 - .0008, p = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(q.p, add(mul(q.out, a * h), mul(r, b * h)))), n = [0, 0, -1];
  patch(g, p, [n, n, n, n], p.map(([x, y]) => [x, y]));
}

// The shelf: between each two legs its side bows in towards the middle.
function shelf(g, near, far) {
  const {top: z, thick, bow, out} = SHELF, n = near ? 20 : far ? 5 : 11, C = [0, 1, 2].map(i => legAt(LEGS[i], z - thick / 2).p.slice(0, 2)), order = [0, 2, 1];     // round to the left: front, right, back
  const ring = [];
  order.forEach((k, i) => {
    const a = C[k], b = C[order[(i + 1) % 3]], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), m = [-d[1] / l, d[0] / l];       // m: to the middle
    for (let j = 0; j <= n; j++) { const t = .012 + .976 * j / n, o = 4 * bow * t * (1 - t) - out, s = 4 * bow * (1 - 2 * t) / l; ring.push({p: [a[0] + d[0] * t + m[0] * o, a[1] + d[1] * t + m[1] * o], n: unit([-m[0] + s * d[0] / l, -m[1] + s * d[1] / l, 0]), i}); }
  });
  const M = ring.length, up = [0, 0, 1], down = [0, 0, -1], r = far ? 0 : .003, steps = near ? 4 : 2;
  const off = (q, d, h) => [q.p[0] - q.n[0] * d, q.p[1] - q.n[1] * d, h];
  // Edge: rounded above and below.
  const E = far ? [[0, 0, up], [0, 0, null], [0, thick, null], [0, thick, down]] : [...Array.from({length: steps + 1}, (_, i) => { const a = i / steps * Math.PI / 2; return [r * (1 - Math.sin(a)), r * (1 - Math.cos(a)), a]; }), ...Array.from({length: steps + 1}, (_, i) => { const a = i / steps * Math.PI / 2; return [r * (1 - Math.cos(a)), thick - r * (1 - Math.sin(a)), Math.PI / 2 + a]; })];
  const light = (q, e) => Array.isArray(e[2]) ? e[2] : e[2] == null ? q.n : unit(add(mul(q.n, Math.sin(e[2])), [0, 0, Math.cos(e[2])]));
  g.mat(WOOD);
  const flat = ring.map(q => off(q, r, 0).slice(0, 2)), step = far ? .40 : near ? .06 : .12;
  g.fill(flat, ([x, y]) => [x, y, z], {uv: ([x, y]) => [x + .71, y + .33], step}); g.fill(flat, ([x, y]) => [x, y, z - thick], {uv: ([x, y]) => [x + .10, y + .83], step: step * 2, flip: true});
  let run = 0;
  for (let i = 0; i < M; i++) {
    const a = ring[i], b = ring[(i + 1) % M], l = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]); if (a.i !== b.i) continue;       // its corners end inside the legs
    for (let e = 0; e < E.length - 1; e++) { const [s, t] = [E[e], E[e + 1]]; if (Math.hypot(s[0] - t[0], s[1] - t[1]) < 1e-6) continue; patch(g, [off(a, s[0], z - s[1]), off(b, s[0], z - s[1]), off(b, t[0], z - t[1]), off(a, t[0], z - t[1])], [light(a, s), light(b, s), light(b, t), light(a, t)], [[s[1], run], [s[1], run + l], [t[1], run + l], [t[1], run]]); }
    run += l;
  }
}

// What a hand feels underneath: glued blocks along the frame, screws of the
// board, a screw through each corner of the shelf. Inferred: how such tables were made.
function underneath(g) {
  const s = FRAME.inset + FRAME.thick, z = EDGE.under;
  for (const d of [-60, -20, 60, 98, 178, 218]) {
    const q = d * RAD, p = oval(q, s, z), o = unit([-Math.sin(q) / HALF[0], Math.cos(q) / HALF[1], 0]), a = [-o[1], o[0], 0], at = (x, y, h) => add(p, add(mul(o, -x), add(mul(a, y), [0, 0, -h]))), W = .022, D = .015, H = .017;
    g.mat(BLOCK); const face = (c, n) => patch(g, c, [n, n, n, n], c.map(v => [dot(v, o), dot(v, a)]));
    face([at(D, -W, 0), at(D, W, 0), at(D * .7, W, H), at(D * .7, -W, H)], mul(o, -1)); face([at(-.001, -W, H), at(-.001, W, H), at(D * .7, W, H), at(D * .7, -W, H)], [0, 0, -1]);
    for (const e of [-1, 1]) face([at(-.001, e * W, 0), at(D, e * W, 0), at(D * .7, e * W, H), at(-.001, e * W, H)], mul(a, e));
  }
  g.mat(SCREW);
  const head = (p, r) => { const c = g.vertex(add(p, [0, 0, -.0004]), [0, 0, -1], [0, 0]), v = Array.from({length: 10}, (_, i) => { const q = i / 10 * TAU, d = [Math.cos(q), Math.sin(q), 0]; return g.vertex(add(p, mul(d, r)), unit(add(d, [0, 0, -2])), [d[0] * r, d[1] * r]); }); v.forEach((a, i) => g.tri(c, v[(i + 1) % 10], a)); };
  for (const d of [-40, 40, 78, 160, 198, -78]) head(oval(d * RAD, FRAME.inset + FRAME.thick / 2, FRAME.foot - .0002), .0040);
  for (const L of LEGS) { const q = legAt(L, SHELF.top - SHELF.thick), i = len([q.p[0], q.p[1], 0]); head([q.p[0] * (1 - .028 / i), q.p[1] * (1 - .028 / i), SHELF.top - SHELF.thick - .0002], .0030); }
}
