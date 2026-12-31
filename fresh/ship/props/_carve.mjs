// Carving in the round: leaves, scrolls, scales and beads cut from one block.
// Made for the newel finial; meant for its family too (capitals, consoles,
// drops). For relief on a flat ground see the tool of `relief` first.
//
// How it goes. The maker writes a sculpture, `_<name>.mjs`, that exports
// `patches`: a list of pieces of surface. One piece is
//
//   {name, size: [w, h], px,      its drawing: mm wide, mm high, mm to a pixel
//    base(u, v) -> [x, y, z],     the smooth form without any carving, in mm
//    relief(u, v) -> mm,          how far the carving stands out along its normal
//    turns: [0, 90, 180, 270],    how often it is set round the upright axis
//    faces: {name: triangles},    how many triangles it gets in each form
//    low(form) -> {uv, tri},      or the low mesh itself, for exact facets
//    flip, seen: false}           other side out; draws no low mesh, only shades
//
// u runs to the right of whoever looks at the piece, v up, both 0 to 1.
//
//   node fresh/ship/props/_carve.mjs make <name>   works out the low meshes
//
// writes `_<name>.json`: the fine surface thinned by the error it makes
// (quadrics; only points of the fine surface are kept, so every form fits the
// one drawing). `lay(g, p, data, form)` draws it. The drawing itself comes from
// `_carve.py`: carved(name) returns the pieces for draw(). It holds what the low
// mesh leaves out, as true slopes, how closed in every spot is, and the grain
// of one block of oak, which runs up through all pieces.
//
// Why one drawing serves every form: the corners carry the normal of the base,
// not of the carving, and the carving moves points along that normal only. Then
// the page's own frame at a pixel is the same whatever the triangles are.
//
// The knife: `Relief` is a sheet of heights in mm. `finger` lays one lobe of a
// leaf along a line, over what is there, and cuts a little ground away beside
// it: paint from the back to the front. `volute` cuts a scroll. `leaf` makes the
// base of an acanthus leaf whose head curls out and over, `head` cuts the rolls
// of that head, `nicked` cuts its edge back between the lobes. Leaflets made
// each for itself with a cut all round look like fruit: give them `part`, so
// that they are one mass and stand free only near their ends.
//
// Two pieces must not lie closer than some 3 mm under one another: the upper
// one then darkens the lower wholly, and slivers of it show black. Let the
// hidden one go down steeply where the other covers it.
//
// To begin a new piece, a capital for instance:
//  1. Find how the plate was taken before you trace it. Seen square on but far
//     from the middle of a turned wide-angle camera, a thing is drawn too wide
//     (the finial on LoC 13235 by 9 %, and its foot came out swollen until that was
//     seen). Solve several pictures together, or compare width to height in two.
//  2. Copy _newel-finial.mjs to _<name>.mjs and keep one piece: a turned bell is
//     like `neck`, a leaf on it like `low` (leaf + head + nicked, set round by
//     `turns`), a corner scroll like `face` + `roll`, a bead row like `bead`.
//     base() must run u to the right and v up as seen from outside, or the
//     piece is inside out: then set flip.
//  3. The layout first: outline, number of leaves, where each lobe ends. Then the
//     levels: `level` is the ground a tool stands on and may be a function, so
//     a leaf can lie on a slope and a flower stand far in front of it.
//  4. Leaves: broad fingers that overlap, 4 to 5 mm thick, `high` rising to the
//     tip, `part` about .65. Then two or three long `groove`s of unequal width
//     and depth to each lobe. Even `n` hollows alone look like a feather.
//     Lay what is behind first. A piece must not cross a jump in its own base.
//  5. In <name>.py: from _carve import carved, OAK / def draw(): return
//     carved('<name>', OAK). In <name>.mjs: read _<name>.json, then
//     lay(g, p, FORMS[p.with.detail], {scale, up}), and forms: {near, far} with
//     options: {detail: 'full'}. See newel-finial.mjs, some forty lines.
//  6. `make` after every change, and never while a build that uses it is running.
// Sizes that proved right: px .44 mm on what is met at half a metre, step .7 to
// .8 mm; triangles by how much of a piece stands against the light (the leaves of
// the finial take 3 in 5). 160 mm of scrolls and leaves: some 7,000 in full,
// 30,000 near, 1,500 far. The drawing of a new form takes one to four minutes.
//
// What a normal map can carry and what must be built: a cut up to some 3 mm
// deep on a form of this size can be drawn; every edge seen against the light
// (scallops of a leaf, the ribs of its head, the points of the scales) is built.
import {existsSync, readFileSync, writeFileSync, rmSync, mkdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {pathToFileURL} from 'node:url';

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// A smooth line through points (centripetal, so it never loops), as a function
// of its length: at(s) with s in mm. `long` is the whole length.
export function curve(pts, n = 24) {
  const D = pts[0].length, out = [], ext = (a, b) => a.map((v, i) => 2 * v - b[i]), P = [ext(pts[0], pts[1]), ...pts, ext(pts.at(-1), pts.at(-2))];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], k = (p, q) => Math.sqrt(Math.hypot(...p.map((v, j) => v - q[j]))) || 1e-6, t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    for (let j = 0; j < n; j++) {
      const t = t1 + (t2 - t1) * j / n, L = (p, q, x, y) => p.map((v, m) => v * (y - t) / (y - x) + q[m] * (t - x) / (y - x));
      const A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); out.push(L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2));
    }
  }
  out.push([...pts.at(-1)]);
  const s = [0]; for (let i = 1; i < out.length; i++) s.push(s[i - 1] + Math.hypot(...out[i].map((v, j) => v - out[i - 1][j])));
  const long = s.at(-1);
  const at = x => {
    x = clamp(x, 0, long); let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (s[m] <= x) lo = m; else hi = m; }
    const t = (x - s[lo]) / (s[hi] - s[lo] || 1); return Array.from({length: D}, (_, j) => mix(out[lo][j], out[hi][j], t));
  };
  return {at, long, pts: out, s};
}
// Values at places, evenly eased between: steps([[0, 7], [60, 10], ...]).
export const steps = list => x => { let i = 1; while (i < list.length - 1 && list[i][0] < x) i++; const [a, p] = list[i - 1], [b, q] = list[i]; return mix(p, q, smooth(x, a, b)); };
export const line = list => x => { let i = 1; while (i < list.length - 1 && list[i][0] < x) i++; const [a, p] = list[i - 1], [b, q] = list[i]; return mix(p, q, clamp((x - a) / (b - a))); };

// Sections across a lobe: q from -1 to 1.
export const gouged = (q, n) => { const f = (q + 1) / 2 * n, t = 2 * (f - Math.floor(f)) - 1; return -(1 - t * t); };              // n hollows with sharp ridges
export const ribbed = (q, n) => { const f = (q + 1) / 2 * n, t = 2 * (f - Math.floor(f)) - 1; return Math.sqrt(1 - .96 * t * t) - 1; };  // n rolls with sharp cuts between

export class Relief {
  constructor([x0, y0, x1, y1], px = .25, level = () => 0) {
    Object.assign(this, {x0, y0, px, level, W: Math.ceil((x1 - x0) / px) + 1, h: Math.ceil((y1 - y0) / px) + 1}); this.H = new Float32Array(this.W * this.h);
    this.each((x, y) => level(x, y));
  }
  each(f, box) {
    const {x0, y0, px, W, h, H} = this, [a, b, c, d] = box ?? [-1e9, -1e9, 1e9, 1e9], i0 = Math.max(0, Math.floor((a - x0) / px)), i1 = Math.min(W - 1, Math.ceil((c - x0) / px)), j0 = Math.max(0, Math.floor((b - y0) / px)), j1 = Math.min(h - 1, Math.ceil((d - y0) / px));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i, v = f(x0 + i * px, y0 + j * px, H[k]); if (v !== undefined) H[k] = v; }
    return this;
  }
  at(x, y) {
    const {W, h, H} = this, a = clamp((x - this.x0) / this.px, 0, W - 1.001), b = clamp((y - this.y0) / this.px, 0, h - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * W + i;
    return (H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + W] * (1 - s) + H[k + W + 1] * s) * t;
  }
  // One lobe along `pts`. `wide` is half its width in mm, a number or a function
  // of 0..1; it is rounded at its head and, with `foot`, at its foot.
  //   high    how far it stands over `level`, number or function of 0..1
  //   crown   how much of that is roundness across
  //   n, deep gouges along it: how many, how deep; `rib` makes rolls of them
  //   cut     depth of the cut beside it, over `reach` mm
  finger(pts, wide, {high = 2, crown = 1.2, n = 0, deep = .8, rib = false, cut = 1.2, reach = 1.4, foot = false, level = this.level, over = true, sharp = 1, part = 0} = {}) {
    const c = curve(pts, 10), P = c.pts, L = c.long, w = typeof wide === 'function' ? wide : () => wide, hi = typeof high === 'function' ? high : () => high;
    let most = 0; for (let i = 0; i <= 10; i++) most = Math.max(most, w(i / 10)); const pad = most + reach + 1;
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    return this.each((x, y, was) => {
      let best = 1e9, side = 0, s = 0;
      for (let i = 1; i < P.length; i++) {
        const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l2 = dx * dx + dy * dy || 1e-9, t = clamp(((x - ax) * dx + (y - ay) * dy) / l2), ex = x - ax - dx * t, ey = y - ay - dy * t, d = ex * ex + ey * ey;
        if (d < best) { best = d; side = dx * ey - dy * ex; s = c.s[i - 1] + Math.sqrt(l2) * t; }
      }
      const e = Math.sqrt(best) * (side < 0 ? -1 : 1), t = s / L, full = w(t), R = Math.min(full * 1.3, L * .5), left = L - s;
      let half = full; if (left < R) half *= Math.sqrt(Math.max(0, 1 - (1 - left / R) ** (2 * sharp))); if (foot && s < R) half *= Math.sqrt(Math.max(0, 1 - (1 - s / R) ** 2));
      const out = Math.abs(e) - half;
      if (out >= reach) return;
      // Its edge is laid over a pixel and a half, or a slanting one shows steps.
      const soft = 1.5 * this.px, k = 1 - Math.max(0, out) / reach, beside = was - cut * k * k * (part ? .22 + .78 * smooth(t, part - .2, part + .15) : 1); if (out >= soft || half <= .05) return cut ? beside : undefined;
      const q = clamp(e / half, -1, 1), v = level(x, y) + hi(t) - crown * q * q + (n ? deep * smooth(left, 0, full) * (rib ? ribbed(q, n) : gouged(q, n)) * Math.min(1, half / full) : 0), up = over ? v : Math.max(was, v);
      return out <= -soft ? up : mix(up, beside, smooth(out, -soft, soft));
    }, box);
  }
  // `part`: the share of its length from which it stands free of its neighbours;
  // before that they are one mass with only a shallow cut between them.
  // The same, once more on the other side of x = 0, a hair different: no two
  // sides of a carved leaf are alike.
  pair(pts, wide, more = {}, off = .35) { this.finger(pts, wide, more); return this.finger(pts.map(([x, y], i) => [-x + (i ? off * Math.sin(x * 3.1 + i) : 0), y + (i ? off * Math.cos(y * 2.3 + i) : 0)]), wide, more); }
  // A cut with a round gouge along a line; `wide` and `deep` may be functions.
  groove(pts, wide, deep) {
    const c = curve(pts, 10), P = c.pts, W = typeof wide === 'function' ? wide : () => wide, D = typeof deep === 'function' ? deep : () => deep, xs = P.map(p => p[0]), ys = P.map(p => p[1]), pad = Math.max(W(0), W(.5), W(1)) + .5;
    return this.each((x, y, was) => {
      let best = 1e9, s = 0;
      for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l2 = dx * dx + dy * dy || 1e-9, t = clamp(((x - ax) * dx + (y - ay) * dy) / l2), d = (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2; if (d < best) { best = d; s = c.s[i - 1] + Math.sqrt(l2) * t; } }
      const w = W(s / c.long), q = Math.sqrt(best) / w; if (q < 1) return was - D(s / c.long) * (1 - q * q);
    }, [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad]);
  }
  // A round boss.
  boss(x, y, r, high, {level = this.level, cut = 1, reach = 1.2, flat = false} = {}) {
    return this.each((a, b, was) => { const d = Math.hypot(a - x, b - y); if (d <= r) return level(a, b) + high * (flat ? 1 : Math.sqrt(1 - .98 * d * d / r / r)); if (d < r + reach) return was - cut * (1 - (d - r) / reach) ** 2; }, [x - r - reach, y - r - reach, x + r + reach, y + r + reach]);
  }
  // A scroll seen from its side: a flat disc of radius R on `level`, a groove
  // that winds in from `from` (radians) to the eye. turn +1 winds counter-clockwise.
  // `squash` narrows it where the drawing sees its side aslant.
  volute(x, y, R, {eye = R * .42, from = 0, turn = 1, rounds = 1.3, groove = R * .13, deep = 3, level = this.level, lift = 0, cut = 3, reach = 2.5, squash = 1, mask, start} = {}) {
    // A round-bottomed groove from the rim to the foot of the eye. It grows out
    // of nothing, so that the band between its turns ends in the eye. `start`:
    // where it begins, as a share of R. Left out, it hugs the rim and with fewer
    // than two rounds looks like a ring; .75 leaves a broad band and reads as a scroll.
    const r0 = start ? R * start : R - groove * .5, r1 = eye + groove * .55, flat = squash;
    return this.each((a, b, was) => {
      if (mask && !mask(a, b)) return;
      const dx = (a - x) / flat, dy = b - y, d = Math.hypot(dx, dy); if (d > R) return d < R + reach ? was - cut * (1 - (d - R) / reach) ** 2 : undefined;
      let phi = (Math.atan2(dy, dx) - from) * turn; phi = ((phi % TAU) + TAU) % TAU;
      let dig = 0; for (let k = 0; k < Math.ceil(rounds) + 1; k++) { const q = (phi + k * TAU) / (rounds * TAU); if (q > 1) break; const o = Math.abs(d - mix(r0, r1, q ** .8)) / groove; if (o < 1) dig = Math.max(dig, smooth(q, 0, .16) * smooth(1 - q, 0, .14) * (1 - o * o)); }
      const v = level(a, b) + lift - deep * dig, e = d / eye; return e < 1 ? Math.max(v, level(a, b) + lift + 1.7 * Math.sqrt(1 - .98 * e * e) - .3) : v;
    }, [x - R - reach, y - R - reach, x + R + reach, y + R + reach]);
  }
  // The curled head of a leaf: rolls side by side over the whole of its back,
  // from the tip at height `tip` up to `end`. `rolls` are the cuts between them as
  // shares of `half`, the first the valley in the middle. Deepest at the tip,
  // where every roll ends in a knuckle; behind they draw together and die out.
  head({half, rolls, tip, end, deep = 5, fade = 30, valley = .5}) {
    return this.each((x, y, was) => {
      const k = smooth(y, tip - 7, tip + 4); if (!k) return; const q = Math.abs(x) / half / mix(1, .78, smooth(y, tip + 14, end - 8)); let i = 1; while (i < rolls.length - 1 && rolls[i] < q) i++;
      const t = i === 1 ? q / rolls[1] : clamp(2 * (q - rolls[i - 1]) / (rolls[i] - rolls[i - 1]) - 1, -1, 1), d = mix(deep, 1.7, smooth(y, tip + 6, tip + fade)) * (1 - smooth(y, end - 26, end - 6));
      // Within each roll a second, finer cut, a little to one side.
      const v = (i === 1 ? -valley * d * (.3 + .7 * t * t) : d * (Math.sqrt(1 - .94 * t * t) - 1)) + 1.3 * Math.exp(-(((y - tip - 5) / 6) ** 2)) * (i === 1 ? .3 : 1 - t * t) - (i > 1 ? .3 * Math.exp(-(((t - .22) / .13) ** 2)) * smooth(y, tip + 10, tip + 24) * (1 - smooth(y, end - 40, end - 10)) : 0);
      return mix(was, v + 1, k);
    }, [this.x0, tip - 7, this.x0 + this.W * this.px, end + 2]);
  }
  // Polish: takes the sharpest edges off, over `mm`.
  polish(mm = .3) {
    const s = mm / this.px, n = Math.ceil(s * 2.5), k = Array.from({length: 2 * n + 1}, (_, i) => Math.exp(-((i - n) ** 2) / (2 * s * s))), sum = k.reduce((a, b) => a + b), {W, h} = this;
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const H = this.H, O = new Float32Array(H.length); for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) { let v = 0; for (let m = -n; m <= n; m++) v += k[m + n] * H[clamp(j + dy * m, 0, h - 1) * W + clamp(i + dx * m, 0, W - 1)]; O[j * W + i] = v / sum; } this.H = O; }
    return this;
  }
}

// The base of a leaf that stands against a round body and curls out and over.
//   outer   [[r, z], ...] its section from the root up the face one sees and on
//           under the head to the tip; `back` from the tip over the head to the body
//   heart   [r, z] the middle of the roll; towards it the head draws in at its ends
//   wide    (mm along the section) => half its width
//   round   (mm) => radius of the bend across, `curl` (q) => how full the roll is, 0..1
//   hang    (q) => how far down the tip reaches, 1 as in the section, 0 not under the heart
//   from    mm along the section where the head begins
// Returns {long, tip, at(q, s)}: q from -1 to 1 across, s along the section.
export function leaf({outer, back, heart, wide, round, curl, hang = () => 1, from}) {
  const c = curve([...outer, ...back]), f = curve(outer), tip = f.long, long = c.long;
  const plain = (q, s) => {
    let [r, z] = c.at(s); const head = smooth(s, from, from + 16) * (1 - smooth(s, long - 26, long - 4)), k = mix(1, curl(q), head);
    r = mix(heart[0], r, k); z = mix(heart[1], z, k); if (z < heart[1]) z = heart[1] + (z - heart[1]) * mix(1, hang(q), head * smooth(r, heart[0] - 20, heart[0] - 3));
    const R = round(s), a = q * wide(s) / R; return [r - R * (1 - Math.cos(a)), R * Math.sin(a), z];
  };
  // At its two edges the upper side comes down to the lower: a thin leaf.
  const at = (q, s) => { const p = plain(q, s); if (s <= tip) return p; const k = smooth(Math.abs(q), .86, 1); if (!k) return p; const o = plain(q, Math.max(from - 6, tip - (s - tip) * (tip - from + 6) / (long - tip))); return p.map((v, i) => mix(v, o[i], k)); };
  return {long, tip, at};
}

// The edge of a leaf cut back between its lobes: `places` along the section,
// `deep` as a share of the width, `wide` in mm. Only the outer quarter moves.
export function nicked(places, deep = .09, wide = 3) {
  return (q, s) => { let n = 0; for (const c of places) n = Math.max(n, 1 - Math.abs(s - c) / wide); const a = Math.abs(q); return n > 0 && a > .72 ? Math.sign(q) * (a - deep * n * smooth(a, .72, 1)) : q; };
}

// --- from the sculpture to its forms --------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function normalOf(k, u, v) {
  const e = .002, a = Math.max(0, u - e), b = Math.min(1, u + e), c = Math.max(0, v - e), d = Math.min(1, v + e), n = cross(sub(k.base(b, v), k.base(a, v)), sub(k.base(u, d), k.base(u, c))), l = Math.hypot(...n);
  if (l < 1e-9) return k.pole ?? [0, 0, 1]; return n.map(x => (k.flip ? -x : x) / l);
}
export const point = (k, u, v, n = normalOf(k, u, v)) => { const p = k.base(u, v), h = k.relief ? k.relief(u, v) : 0; return p.map((x, i) => x + n[i] * h); };
// The fine surface on a grid of points, rows from the bottom.
export function fine(k, nu, nv, half = false) {
  const P = new Float32Array(nu * nv * 3), N = new Float32Array(nu * nv * 3), o = half ? .5 : 0, a = half ? nu : nu - 1, b = half ? nv : nv - 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = (i + o) / a, v = (j + o) / b, n = normalOf(k, u, v); P.set(point(k, u, v, n), (j * nu + i) * 3); N.set(n, (j * nu + i) * 3); }
  return {P, N, nu, nv};
}

// Thins a grid to `want` triangles. Points are only taken away, never moved.
export function thin({P, nu, nv}, wants, edge = 6) {
  const n = nu * nv, tri = []; for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; if (i + j & 1) tri.push(a, a + 1, a + nu + 1, a, a + nu + 1, a + nu); else tri.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
  const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], T = Int32Array.from(tri), live = new Uint8Array(T.length / 3).fill(1), Q = new Float64Array(n * 10), of = Array.from({length: n}, () => []), stamp = new Int32Array(n), dead = new Uint8Array(n);
  const rim = i => { const x = i % nu, y = i / nu | 0; return (x === 0 ? 1 : 0) | (x === nu - 1 ? 2 : 0) | (y === 0 ? 4 : 0) | (y === nv - 1 ? 8 : 0); }, corner = b => (b & 3) && (b & 12);
  const plane = (i, m, d, w) => { const q = i * 10, [a, b, c] = m; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  for (let t = 0; t < live.length; t++) {
    const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], A = p(a), m = cross(sub(p(b), A), sub(p(c), A)), l = Math.hypot(...m); of[a].push(t); of[b].push(t); of[c].push(t);
    if (l > 1e-12) { const u = m.map(v => v / l), d = -dot(u, A); for (const i of [a, b, c]) plane(i, u, d, l / 2); }
    for (const [i, j] of [[a, b], [b, c], [c, a]]) if (rim(i) & rim(j)) { const e = sub(p(j), p(i)), le = Math.hypot(...e); if (le < 1e-9 || l < 1e-12) continue; const w = cross(e, m), lw = Math.hypot(...w), u = w.map(v => v / lw), d = -dot(u, p(i)); plane(i, u, d, le * le * edge); plane(j, u, d, le * le * edge); }
  }
  const cost = (i, j) => { const [x, y, z] = p(j); let s = 0; for (const o of [i * 10, j * 10]) s += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; const e = sub(p(i), p(j)); return Math.max(0, s) + 1e-5 * dot(e, e); };
  const heap = [], up = i => { const e = heap[i]; while (i) { const q = i - 1 >> 1; if (heap[q][0] <= e[0]) break; heap[i] = heap[q]; i = q; } heap[i] = e; }, put = e => { heap.push(e); up(heap.length - 1); };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  const near = i => { const s = new Set(); for (const t of of[i]) if (live[t]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== i) s.add(T[t * 3 + k]); return s; };
  const allowed = (i, j) => { const a = rim(i); return !corner(a) && (!a || (a & rim(j))); }, offer = i => { let best = null; for (const j of near(i)) if (allowed(i, j)) { const c = cost(i, j); if (!best || c < best[0]) best = [c, i, j, stamp[i]]; } if (best) put(best); };
  for (let i = 0; i < n; i++) offer(i);
  let left = live.length; const out = {}, flat = i => [i % nu, i / nu | 0];
  const take = want => {
    while (left > want && heap.length) {
      const [, i, j, s] = pop(); if (dead[i] || s !== stamp[i]) continue; if (dead[j]) { stamp[i]++; offer(i); continue; }
      const A = near(i), B = near(j); let both = 0; for (const k of A) if (B.has(k)) both++;
      let ok = both === (rim(i) && rim(i) & rim(j) ? 1 : 2);
      if (ok) for (const t of of[i]) if (live[t]) {
        const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(j)) continue; const w = v.map(k => k === i ? j : k), [a, b, c] = v.map(p), [d, e, f] = w.map(p), m = cross(sub(b, a), sub(c, a)), o = cross(sub(e, d), sub(f, d)), lm = Math.hypot(...m), lo = Math.hypot(...o);
        const [x, y, z] = w.map(flat), area = (y[0] - x[0]) * (z[1] - x[1]) - (z[0] - x[0]) * (y[1] - x[1]), long = Math.max(dot(sub(e, d), sub(e, d)), dot(sub(f, e), sub(f, e)), dot(sub(d, f), sub(d, f)));
        if (!(area > 0) || dot(m, o) < .25 * lm * lo || lo < .02 * long) { ok = false; break; }
      }
      if (!ok) { // the next best neighbour, once
        let best = null; if (s % 97 < 6) for (const k of A) if (k !== j && allowed(i, k)) { const c = cost(i, k); if (!best || c < best[0]) best = [c * 1.5 + 1e-4, i, k, 0]; } stamp[i]++; if (best) { best[3] = stamp[i]; put(best); } continue;
      }
      for (let k = 0; k < 10; k++) Q[j * 10 + k] += Q[i * 10 + k]; dead[i] = 1;
      for (const t of of[i]) if (live[t]) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(j)) { live[t] = 0; left--; } else { for (let k = 0; k < 3; k++) if (T[t * 3 + k] === i) T[t * 3 + k] = j; of[j].push(t); } }
      of[i] = []; of[j] = of[j].filter(t => live[t]); for (const k of [j, ...near(j)]) { stamp[k]++; offer(k); }
    }
    const id = new Map(), uv = [], idx = []; for (let t = 0; t < live.length; t++) if (live[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (!id.has(v)) { id.set(v, uv.length); uv.push([(v % nu) / (nu - 1), (v / nu | 0) / (nv - 1)]); } idx.push(id.get(v)); }
    return {uv, tri: idx};
  };
  for (const [name, want] of Object.entries(wants).sort((a, b) => b[1] - a[1])) out[name] = take(want);
  return out;
}
// A plain grid as a low mesh, for turned and simple things.
export const grid = (us, vs) => { const uv = vs.flatMap(v => us.map(u => [u, v])), tri = [], n = us.length; for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; tri.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } return {uv, tri}; };
export const even = n => Array.from({length: n + 1}, (_, i) => i / n);

// Works out the low meshes of a sculpture: {form: {piece: {p, n, uv, t}}}, in mm.
export function make(patches, forms) {
  const out = {}; for (const f of forms) out[f] = {};
  for (const k of patches) {
    if (k.seen === false) continue; let low;
    if (k.low) low = Object.fromEntries(forms.map(f => [f, k.low(f)])); else { const [w, h] = k.size, m = k.step ?? .7; low = thin(fine(k, Math.round(w / m) + 1, Math.round(h / m) + 1), k.faces); }
    for (const f of forms) if (low[f]?.tri.length) {
      const {uv, tri} = low[f], r = (v, d) => +v.toFixed(d), N = uv.map(([a, b]) => normalOf(k, a, b));
      out[f][k.name] = {turns: k.turns ?? [0], p: uv.flatMap(([a, b], i) => point(k, a, b, N[i]).map(v => r(v, 2))), n: N.flatMap(m => m.map(v => r(v, 3))), uv: uv.flatMap(m => m.map(v => r(v, 4))), t: k.flip ? tri.map((_, i) => tri[i - i % 3 + [0, 2, 1][i % 3]]) : tri};
    }
  }
  return out;
}
// Draws a form that has been worked out. `up` lifts it, in metres.
export function lay(g, p, form, {up = 0, scale = .001, only} = {}) {
  for (const [name, k] of Object.entries(form)) {
    if (only && !only.includes(name)) continue; const s = p.sheet(name); g.mat(s.mat);
    for (const a of k.turns) {
      const c = Math.cos(a * Math.PI / 180), d = Math.sin(a * Math.PI / 180), id = [];
      for (let i = 0; i < k.p.length / 3; i++) { const [x, y, z] = k.p.slice(i * 3, i * 3 + 3), [l, m, o] = k.n.slice(i * 3, i * 3 + 3), q = Math.hypot(l, m, o) || 1; id.push(g.vertex([(x * c - y * d) * scale, (x * d + y * c) * scale, z * scale + up], [(l * c - m * d) / q, (l * d + m * c) / q, o / q], s.uv(k.uv[i * 2] * s.w, k.uv[i * 2 + 1] * s.h))); }
      for (let i = 0; i < k.t.length; i += 3) g.tri(id[k.t[i]], id[k.t[i + 1]], id[k.t[i + 2]]);
    }
  }
}

// --- for _carve.py --------------------------------------------------------------
// The fine surface at the middle of every pixel, as numbers in a file: for each
// piece its points, base normals and the two directions of the page's frame.
export function sample(patches, file) {
  const head = [], parts = []; let at = 0;
  for (const k of patches) {
    const [w, h] = k.size, nu = Math.max(4, Math.round(w / k.px)), nv = Math.max(4, Math.round(h / k.px)), {P, N} = fine(k, nu, nv, true), B = new Float32Array(nu * nv * 3);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) B.set(k.base((i + .5) / nu, (j + .5) / nv), (j * nu + i) * 3);
    head.push({name: k.name, nu, nv, w, h, px: k.px, turns: k.turns ?? [0], flip: !!k.flip, seen: k.seen !== false, at}); for (const a of [P, N, B]) { parts.push(Buffer.from(a.buffer)); at += a.length; }
  }
  mkdirSync(dirname(file), {recursive: true}); writeFileSync(file, Buffer.concat(parts)); writeFileSync(file + '.json', JSON.stringify(head));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [what, name, file] = process.argv.slice(2), here = import.meta.dirname, from = join(here, `_${name}.mjs`);
  if (!['make', 'sample'].includes(what) || !existsSync(from)) { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, '')); process.exit(1); }
  // Not awaited: the sculpture imports this file, which must have ended first.
  import(pathToFileURL(from).href).then(({patches, forms}) => {
  if (what === 'sample') sample(patches, file); else {
    const t = Date.now(), made = make(patches, forms); writeFileSync(join(here, `_${name}.json`), JSON.stringify(made));
    // The kept drawing is told by the .py alone whether it is stale: this one is.
    rmSync(join(here, `../../out/props/drawn/${name}.npz`), {force: true});
    for (const f of forms) { const all = Object.entries(made[f]).map(([k, v]) => [k, v.t.length / 3 * v.turns.length]); console.log(f, all.reduce((a, b) => a + b[1], 0), all.map(a => a.join(' ')).join(', ')); }
    console.log(`${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
  }).catch(e => { console.error(e); process.exit(1); });
}
