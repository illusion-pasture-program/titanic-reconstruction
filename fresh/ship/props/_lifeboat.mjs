// The wooden boats of the ship, built up as Harland and Wolff built them: the
// lines, and everything whose place follows from them. Sizes and evidence:
// crew/props/lifeboat.md. The object itself: lifeboat.mjs.
//
// Axes: x forward, y to port, z up; the origin under the middle of the keel.
// Along the boat u runs -1 to 1 from sternpost to stem, up a side v 0 to 1 from
// the keel to the gunwale, along the planks' own girth, so that every strake
// takes the same share of it at the middle, and of the stem at the ends.
import {add, sub, mul, dot, cross, unit, len, clamp, mix, mix3} from '../core.mjs';

const TAU = 2 * Math.PI, RAD = Math.PI / 180;
// L, B, D: the British report of 1912, L over the posts, B outside the planks, D
// from the keel to the gunwale. Sheer and posts: the boats at New York.
export const BOATS = {
  lifeboat: {L: 9.144, B: 2.769, D: 1.219, keel: .11, fore: .42, aft: .17, strakes: 13, hooks: 4.14, thwarts: [2.95, 1.77, .59, -.59, -1.77, -2.95], cubic: 655.2, people: 65, oar: 4.267, oars: 5, lever: 0, figures: 3.0, plate: true, sit: {benches: 14, across: [2, 3, 4, 4, 3, 2]}},
  // Hooks nearer her ends than the 30 ft boat's, as near as the gear lets them: in
  // Stuart the fall stands at the very end of the gunwale.
  'lifeboat-cutter': {L: 7.671, B: 2.184, D: .914, keel: .10, fore: .32, aft: .22, strakes: 11, hooks: 3.492, thwarts: [2.35, 1.2, 0, -1.2, -2.35], cubic: 322.1, people: 40, oar: 3.962, oars: 4, lever: -.60, figures: 2.45, plate: false, sit: {benches: 10, across: [2, 3, 3, 3, 2]}},
};
export const PLANK = .019, STEM = .07, HALF = .032; // plank 3/4 in; how far the posts stand out; half their thickness

export class Lines {
  constructor(spec) {
    Object.assign(this, spec); const {L, B, D} = this, b = B / 2 - PLANK;
    // The middle section, from the keel: flat floor rising a little, full bilge.
    const pts = [[.032, 0], [.25, .025], [.50, .082], [.70, .155], [.845, .285], [.93, .45], [.975, .64], [.995, .83], [1, 1]].map(([y, z]) => [y < .04 ? y : y * b, z * D]);
    this.mid = this.even(pts);
    // Where the planks end: forward they follow the round forefoot up the stem,
    // aft they run into a straight post that leans .24 m over its height.
    const xF = L / 2 - STEM, r = .42, xA = -L / 2 + STEM, rake = .24, topF = D + this.fore, topA = D + this.aft;
    const bow = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 90 * RAD; bow.push([xF - .02 - r + r * Math.sin(a), r - r * Math.cos(a)]); } bow.push([xF, topF]);
    this.bow = this.even(bow); this.stern = this.even([[xA + rake, 0], [xA, topA]]);
  }
  // A line as a table of equal steps.
  even(p, n = 200) {
    // Smooth through the points first (Catmull and Rom), then even steps.
    const q = []; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]; const fine = p.length > 2 && p.length < 11 ? 14 : 1; for (let k = 0; k < fine; k++) { const t = k / fine; q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } q.push(p.at(-1));
    const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const out = []; let k = 0; for (let i = 0; i <= n; i++) { const w = s.at(-1) * i / n; while (k < q.length - 2 && s[k + 1] < w) k++; const t = (w - s[k]) / ((s[k + 1] - s[k]) || 1); out.push([mix(q[k][0], q[k + 1][0], t), mix(q[k][1], q[k + 1][1], t)]); }
    out.girth = s.at(-1); return out;
  }
  on(t, v) { const a = clamp(v) * (t.length - 1), i = Math.min(t.length - 2, Math.floor(a)), k = a - i; return [mix(t[i][0], t[i + 1][0], k), mix(t[i][1], t[i + 1][1], k)]; }
  // Outside of the hull before the laps, port side.
  at(u, v) {
    const a = Math.abs(u), [ym, zm] = this.on(this.mid, v), [xe, ze] = this.on(u > 0 ? this.bow : this.stern, v), rise = a ** 2.3;
    // How full: so that it holds what the report says, 655 cubic feet.
    const p = mix(2.4, 2.9, v), q = mix(1.40, .92, v), full = (1 - a ** p) ** q;
    return [xe * a, HALF * .9 + Math.max(0, ym - HALF * .9) * full, this.keel + mix(zm, ze, rise)];
  }
  normal(u, v) {
    const e = 1e-3, m = clamp(u, -.999 + e, .999 - e), w = clamp(v, e, 1 - e), n = unit(cross(sub(this.at(m, w + e), this.at(m, w - e)), sub(this.at(m + e, w), this.at(m - e, w))));
    return n[1] < 0 ? mul(n, -1) : n;
  }
  off(u, v, d) { return add(this.at(u, v), mul(this.normal(u, v), d)); }
  sheer(u) { return this.at(u, 1)[2]; }
  // Half breadth inside the planks at a place and height; nothing outside the boat.
  inside(x, z) {
    let a = 0, b = 1; const u = v => clamp(x / Math.abs(this.on(x > 0 ? this.bow : this.stern, v)[0]), -1, 1);
    if (z > this.at(u(1), 1)[2]) return this.at(u(1), 1)[1] - PLANK;
    for (let i = 0; i < 26; i++) { const v = (a + b) / 2; if (this.at(u(v), v)[2] < z) a = v; else b = v; }
    return Math.max(0, this.at(u(a), a)[1] - PLANK);
  }
  floor(x, y) { let a = 0, b = this.D; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (this.inside(x, this.keel + m) < y) a = m; else b = m; } return this.keel + b; } // height of the planks at a half breadth
  u(x) { return clamp(x / (this.L / 2 - STEM), -1, 1); }
  // Seats: .34 m under the gunwale at the middle, with a little of the sheer.
  seat(x) { return this.keel + this.D - .34 + .5 * (this.sheer(this.u(x)) - this.keel - this.D); }
  bench(x) { return Math.max(.20, this.inside(x, this.seat(x)) - .42); } // inner edge of the side benches
  // What it holds to the gunwale, m3: to be laid beside the cubic of the report.
  volume(n = 80) { let v = 0; for (let i = 0; i < n; i++) { const x = (i + .5) / n * this.L - this.L / 2, top = this.sheer(this.u(x)); for (let k = 0; k < 40; k++) v += 2 * this.inside(x, this.keel + (k + .5) / 40 * (top - this.keel)) * (top - this.keel) / 40 * this.L / n; } return v; }
}

// --- drawing helpers ------------------------------------------------------------
// The same for both sides: s 1 is port.
export const side = (s, p) => [p[0], s * p[1], p[2]];
// A run of sections along the boat: at(u) gives the corners of the section at a
// place, going round. Faces meet sharply. `out` is on the left of the round, as
// seen looking forward, for s 1.
export function run(g, us, at, {flip = false, open = false, round = false, uv} = {}) {
  const rows = us.map(at), C = rows[0].length;
  if (round) { g.loft(rows, {closeU: !open, flip, uv}); return; }
  for (let j = 0; j < (open ? C - 1 : C); j++) g.loft(rows.map(r => [r[j], r[(j + 1) % C]]), {flip, uv});
}
// The ends of such a run.
export function cap(g, ring, n) { const v = ring.map(p => g.vertex(p, n, [p[0] + p[1], p[2]])); for (let i = 1; i < v.length - 1; i++) { const c = cross(sub(ring[i], ring[0]), sub(ring[i + 1], ring[0])); if (dot(c, n) > 0) g.tri(v[0], v[i], v[i + 1]); else g.tri(v[0], v[i + 1], v[i]); } }
// A board with four corners given from above, going round against the clock.
export function board(g, q, t, {under = false} = {}) {
  const low = q.map(p => [p[0], p[1], p[2] - t]), e = sub(q[1], q[0]), long = len(e) >= len(sub(q[2], q[1])), d = unit(long ? e : sub(q[2], q[1])), w = unit(cross([0, 0, 1], d)), uv = p => [dot(p, w) + p[2], dot(p, d)];
  const face = (r, n) => { const v = r.map(p => g.vertex(p, n, uv(p))); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); };
  face(q, unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))));
  if (under) face([low[3], low[2], low[1], low[0]], [0, 0, -1]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([low[i], low[j], q[j], q[i]], unit(cross(sub(low[j], low[i]), [0, 0, 1]))); }
}
// A flat piece of any outline [[x, z], ...], against the clock seen from
// starboard, between two planes of y.
export function plate(g, ring, y0, y1, {step = 9} = {}) {
  g.fill(ring, ([x, z]) => [x, y0, z], {step}); g.fill(ring, ([x, z]) => [x, y1, z], {step, flip: true});
  const n = ring.length, dir = i => { const a = ring[(i + n) % n], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; };
  let far = 0; for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], m = dir(i), soft = (p, q) => dot(p, q) > .72 ? unit(add(p, q)) : p, na = soft(m, dir(i - 1)), nb = soft(m, dir(i + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const v = [g.vertex([a[0], y1, a[1]], na, [0, far]), g.vertex([b[0], y1, b[1]], nb, [0, far + l]), g.vertex([b[0], y0, b[1]], nb, [y1 - y0, far + l]), g.vertex([a[0], y0, a[1]], na, [y1 - y0, far])]; far += l;
    g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
  }
}
// A closed outline drawn as a curve through its points, `n` steps to each.
export const smooth = (ring, n = 2) => ring.flatMap((b, i) => { const L = ring.length, a = ring[(i + L - 1) % L], c = ring[(i + 1) % L], d = ring[(i + 2) % L]; return Array.from({length: n}, (_, k) => { const t = k / n; return [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); }); });
// The same piece as `plate`, forged: its edges rounded by r.
export function forged(g, ring, y0, y1, r, k = 3) {
  const n = ring.length, out = ring.map((b, i) => { const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
  const at = (y, a, e) => ring.map(([x, z], i) => { const d = r * (1 - Math.cos(a)); return [x - out[i][0] * d, y - e * r * (1 - Math.sin(a)), z - out[i][1] * d]; });
  const turns = Array.from({length: k + 1}, (_, i) => Math.PI / 2 * (1 - i / k)), rows = [...turns.map(a => at(y1, a, 1)), ...turns.reverse().map(a => at(y0, a, -1))];
  g.loft(rows.map(q => [...q, q[0]]));
  const flat = (q, flip) => g.fill(q.map(([x, , z]) => [x, z]), ([x, z]) => [x, q[0][1], z], {step: 9, flip}); flat(rows[0], true); flat(rows.at(-1), false);
}
export const ringOf =(x, z, r, n, from = 0, to = 360) => Array.from({length: n}, (_, i) => { const a = (from + (to - from) * i / (to - from === 360 ? n : n - 1)) * RAD; return [x + r * Math.cos(a), z + r * Math.sin(a)]; });
export const evenly = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
export {add, sub, mul, dot, cross, unit, len, clamp, mix, mix3, RAD, TAU};
