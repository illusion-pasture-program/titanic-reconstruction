// Tools for the lounge, the reading room and the verandahs: the level frame of
// a room, walls as frames, shaped panels, scrolls and leaves.
//
// Wall frames have x along the wall, y into the room and z up from the floor.
import {place, mix, clamp} from '../core.mjs';
import {onWall} from '../fittings.mjs';
import {inset} from '../plan.mjs';

export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const TAU = Math.PI * 2;
// Smooth line through given points.
export function smooth(p, k = 4) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let j = 0; j < k; j++) { const t = j / k; out.push(b.map((v, q) => .5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  return [...out, p.at(-1)];
}

// The deck rises towards the ends of the ship. Inside this frame a room is
// level: x and y are the ship's, z is the height above the floor.
export function level(r) {
  const a = r.box[0], b = r.box[2], k = (r.floor(b) - r.floor(a)) / (b - a);
  return {X: [1, 0, k], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, r.floor(a) - k * a], flip: false};
}

// Walls along a line `by` in from the middle of the structure. `lead` moves
// distances on the plan to distances along that line.
export function lined(r, by) {
  const ring = inset(r.ring, by), n = ring.length;
  return r.walls.map((w, i) => {
    const p = ring[i], q = ring[(i + 1) % n], e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], l = dist(p, q);
    const lead = (p[0] - w.p[0]) * e[0] + (p[1] - w.p[1]) * e[1];
    const angle = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; let t = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); if (t > 0) t -= TAU; return -t; };
    // Angle inside the room at each end.
    const a0 = angle(ring[(i + n - 1) % n], p, q), a1 = angle(p, q, ring[(i + 2) % n]);
    return {i, p, q, l, a0, a1, holes: w.openings.map(o => ({...o, a: o.a - lead, b: o.b - lead})), frame: onWall(p, q, 0, 0)};
  });
}
export const ringOf = (r, by) => inset(r.ring, by);

// Lengths of a wall left between openings.
export const gaps = (l, holes) => { const out = []; let a = 0; for (const h of [...holes].sort((p, q) => p.a - q.a)) { if (h.a - a > .015) out.push([a, h.a]); a = Math.max(a, h.b); } if (l - a > .015) out.push([a, l]); return out; };

// Flat stretch of wall with rectangular holes, grain upright.
export function plain(g, x0, x1, z0, z1, y = 0, holes = [], step = .32) {
  if (x1 - x0 < .004 || z1 - z0 < .004) return;
  g.fill([[-x1, z0], [-x0, z0], [-x0, z1], [-x1, z1]], ([u, v]) => [-u, y, v], {step, holes: holes.map(h => [-h.b, h.lo, -h.a, h.hi]), uv: ([u, v]) => [-u, v]});
}
// Any outline [[x, z], ...] on the wall, facing the room.
export const shape = (g, ring, y, opt = {}) => g.fill(ring.map(([x, z]) => [-x, z]), ([u, v]) => [-u, y, v], {step: .3, uv: ([u, v]) => [-u, v], ...opt});

// Moulding carried round a wall outline. The outline goes up on its low-x side
// and down on its high-x side, so that `out` points away from the middle.
export const frame = (g, path, y, profile, closed = true) => g.mould(profile, path.map(([x, z]) => [x, y, z]), {closed, up: [0, 1, 0], step: .5});
export const BEAD = [[.030, 0], [.030, .012], [.018, .024], [.006, .021], [-.004, .010], [-.012, .007], [-.012, 0], [.030, 0]];
export const FINE = [[.011, 0], [.008, .009], [-.004, .009], [-.009, 0], [.011, 0]];

export const box4 = (x0, x1, z0, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
// Louis Quinze panel: hollow corners below, a drawn-in shoulder and a bowed
// head above.
export function bowed(x0, x1, z0, z1, {rise = .14, notch = .05, foot = true} = {}) {
  const w = x1 - x0, h = Math.min(rise, w * .32), s = Math.min(notch, w * .16), m = (x0 + x1) / 2, sh = z1 - h, half = [];
  if (foot) for (const t of range(0, 1, 4)) half.push([x0 + s * Math.cos(t * Math.PI / 2), z0 + s * Math.sin(t * Math.PI / 2)]); else half.push([x0, z0]);
  for (const t of range(0, 1, 4)) half.push([x0 + s * (1 - Math.cos(t * Math.PI / 2)), sh - s + s * Math.sin(t * Math.PI / 2)]);
  for (const t of range(0, 1, 9).slice(1)) half.push([mix(x0 + s, m, t), sh + h * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)]);
  const other = half.slice(0, -1).reverse().map(([x, z]) => [2 * m - x, z]);
  return [...half, ...other];
}
// Panel with square ears at its corners.
export function eared(x0, x1, z0, z1, e = .10, d = .05) {
  return [[x0 + d, z0], [x0 + d, z0 + d], [x0, z0 + d], [x0, z0 + e + d], [x0 + d, z0 + e + d], [x0 + d, z1 - e - d], [x0, z1 - e - d], [x0, z1 - d], [x0 + d, z1 - d], [x0 + d, z1], [x1 - d, z1], [x1 - d, z1 - d], [x1, z1 - d], [x1, z1 - e - d], [x1 - d, z1 - e - d], [x1 - d, z0 + e + d], [x1, z0 + e + d], [x1, z0 + d], [x1 - d, z0 + d], [x1 - d, z0]];
}
export const shrink = (path, k) => { const n = path.length; return path.map((p, i) => { const a = path[(i + n - 1) % n], b = path[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [p[0] + d[1] / l * k, p[1] - d[0] / l * k]; }); };

// Moulding along the foot, dado or cornice of a whole room, mitred at every
// corner and stopped at the cuts. `cuts[i]` are [a, b] along wall i.
export function around(walls, cuts = () => []) {
  const at = (w, s) => [mix(w.p[0], w.q[0], s / w.l), mix(w.p[1], w.q[1], s / w.l)];
  const out = []; let run = null, closed = true;
  for (const w of walls) {
    const c = cuts(w).map(([a, b]) => ({a: Math.max(0, a), b: Math.min(w.l, b)})).filter(k => k.b > k.a);
    if (c.length) closed = false;
    for (const [a, b] of gaps(w.l, c)) {
      if (a > .02 || !run) { if (run) out.push(run); run = [at(w, a)]; }
      run.push(at(w, b));
      if (b < w.l - .02) { out.push(run); run = null; }
    }
    if (!gaps(w.l, c).length && run) { out.push(run); run = null; }
  }
  if (run) { if (!closed && out.length && dist(run.at(-1), out[0][0]) < .02) out[0] = [...run.slice(0, -1), ...out[0]]; else out.push(run); }
  if (closed) return [{path: out[0].slice(0, -1).reverse(), closed: true}];
  return out.map(p => ({path: p.filter((v, i) => !i || dist(v, p[i - 1]) > .004).reverse(), closed: false})).filter(p => p.path.length > 1);
}
// Outline [[into the room, up], ...] along those runs.
export const course = (g, runs, outline, z = 0) => { for (const r of runs) g.mould(outline.map(([o, u]) => [o, u + z]), r.path.map(p => [...p, 0]), {closed: r.closed, step: .5}); };
// Flat upright band along those runs, with a pattern along it.
export function strip(g, runs, out, z0, z1, k = 1) {
  for (const r of runs) {
    const p = r.closed ? [...r.path, r.path[0]] : r.path;
    let far = 0;
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]], l = dist(a, b), n = [(b[1] - a[1]) / l * out, -(b[0] - a[0]) / l * out], f = far;
      g.quad([a[0] + n[0], a[1] + n[1], z0], [b[0] - a[0], b[1] - a[1], 0], [0, 0, z1 - z0], {step: .4, uv: (s, t) => [(f + s) * k, t * k]});
      far += l;
    }
  }
}
// Ribbon of pattern lying on the ceiling along a path of [x, y], facing down.
// `side` puts its width to the left (+) or right (-) of travel.
export function ribbon(g, path, z, w, {closed = false, drop = 0} = {}) {
  const n = path.length, P = i => path[(i % n + n) % n];
  const row = range(0, closed ? n : n - 1, closed ? n : n - 1).map(i => {
    const a = closed || i > 0 ? P(i - 1) : P(i), b = closed || i < n - 1 ? P(i + 1) : P(i), c = P(i), u = dist(a, c) || 1, v = dist(c, b) || 1;
    const m = [-(c[1] - a[1]) / u, (c[0] - a[0]) / u], k = [-(b[1] - c[1]) / v, (b[0] - c[0]) / v], s = 1 / Math.max(.4, 1 + (dist(a, c) && dist(c, b) ? m[0] * k[0] + m[1] * k[1] : 0));
    const d = dist(a, c) && dist(c, b) ? [(m[0] + k[0]) * s, (m[1] + k[1]) * s] : dist(a, c) ? m : k;
    return {c, d};
  });
  const far = [0]; for (let i = 1; i < row.length; i++) far.push(far[i - 1] + dist(row[i - 1].c, row[i].c));
  const rows = [0, w].map(o => row.map(({c, d}) => [c[0] + d[0] * o, c[1] + d[1] * o, z - drop]));
  const up = g.stack.length ? 0 : 0; void up;
  // Travel along the path with the width on the left faces up, so turn it over.
  g.loft(rows, {flip: w > 0, uv: (i, j) => [far[j], i * Math.abs(w)]});
}
// Moulding stuck to the ceiling along a path of [x, y]; the outline is
// [[to the left of travel, down], ...].
export const rib = (g, path, z, outline, closed = false) => g.mould(outline, path.map(p => [...p, z]), {closed, up: [0, 0, -1], step: .6});
export const RIB = [[-.03, 0], [-.03, .012], [-.016, .026], [.004, .028], [.018, .014], [.03, .010], [.03, 0], [-.03, 0]];

// --- ornament in the plane of a wall ------------------------------------------
// Line whose curvature is given along it. Returns [x, z] points.
export function flow(o, heading, L, bend, n = 14) {
  const p = [[...o]]; let h = heading;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; h += bend(t) * L / n; const [x, z] = p.at(-1); p.push([x + Math.cos(h) * L / n, z + Math.sin(h) * L / n]); }
  return p;
}
// C-scroll: tight curls at both ends of an easy middle.
export function cscroll(g, mid, heading, L, c0, c1, {w = .011, y = .014, seg = 5, n = 12} = {}) {
  const f = flow(mid, heading, L / 2, t => c0 + c1 * t ** 3, n), b = flow(mid, heading + Math.PI, L / 2, t => -(c0 + c1 * t ** 3), n);
  const p = [...b.reverse(), ...f.slice(1)];
  g.tube(p.map(([x, z], i) => { const t = Math.abs(i / (p.length - 1) * 2 - 1); return [x, y + .012 * t ** 4, z]; }), t => w * (1 - .55 * Math.abs(2 * t - 1) ** 2), seg);
}
// S-scroll: curls that turn opposite ways.
export function sscroll(g, mid, heading, L, c1, {w = .010, y = .013, seg = 5, n = 12} = {}) {
  const bend = t => c1 * t ** 2.2, f = flow(mid, heading, L / 2, bend, n), b = flow(mid, heading + Math.PI, L / 2, bend, n), p = [...b.reverse(), ...f.slice(1)];
  g.tube(p.map(([x, z]) => [x, y, z]), t => w * (1 - .55 * Math.abs(2 * t - 1) ** 2), seg);
}
// Leaf that lifts off the wall along a bent line.
export function leaf(g, o, heading, L, W, {bend = 0, y = .006, lift = .02, n = 7} = {}) {
  const p = flow(o, heading, L, () => bend, n);
  g.loft(p.map(([x, z], i) => {
    const t = i / n, a = Math.atan2(p[Math.min(n, i + 1)][1] - p[Math.max(0, i - 1)][1], p[Math.min(n, i + 1)][0] - p[Math.max(0, i - 1)][0]);
    const s = W * Math.sin(Math.PI * Math.min(1, t * .86 + .13)) * (1 + .22 * Math.cos(t * 19)), c = [-Math.sin(a), Math.cos(a)], h = y + lift * Math.sin(t * Math.PI * .8);
    return [[-1, -.4], [-.45, .25], [0, .55], [.45, .25], [1, -.4]].map(([k, d]) => [x + c[0] * s * k, h + W * d * .55, z + c[1] * s * k]);
  }));
}
// Fan of ribs, as the shells over the panels.
export function shell(g, x, z, r, {spread = 1.25, n = 7, y = .01, up = 1} = {}) {
  for (let i = 0; i < n; i++) {
    const a = mix(-spread, spread, i / (n - 1)), l = r * (1 - .22 * Math.abs(a) / spread);
    g.tube(range(0, 1, 4).map(t => [x + Math.sin(a) * l * t, y + .018 * Math.sin(t * 2.6), z + up * Math.cos(a) * l * t]), t => r * (.035 + .13 * t), 5, {caps: true});
  }
  g.at(place(x, y + .012, z), () => g.turn([[0, -r * .16], [r * .14, -r * .06], [r * .16, r * .04], [0, r * .15]], 7));
}
// Draw a wall ornament as a thing that faces +x, so it can be set down with
// `hang` in a wall frame.
export const asKind = draw => g => g.at(place(0, 0, 0, -Math.PI / 2), () => draw(g));
export const hang = (g, name, x, y, z, scale = 1) => g.put(name, x, y, z, Math.PI / 2, {scale});

// Outline pushed along: [[a, b], ...] in the plane of two axes, carried from
// t0 to t1 along the third, with flat ends. axis is the direction it runs.
export function slab(g, outline, axis, t0, t1, {crease = 38, ends = true, bulge = 0} = {}) {
  const at = ([a, b], t) => axis === 'y' ? [a, t, b] : axis === 'x' ? [t, a, b] : [a, b, t];
  const sharp = []; const n = outline.length;
  for (let i = 0; i < n; i++) {
    const p = outline[(i + n - 1) % n], q = outline[i], r = outline[(i + 1) % n], u = Math.atan2(q[1] - p[1], q[0] - p[0]), v = Math.atan2(r[1] - q[1], r[0] - q[0]);
    if (Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) > crease * Math.PI / 180) sharp.push(i);
  }
  const area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  // Right-handed for y means the outline (x, z) turns the other way.
  const flip = (area > 0) === (axis === 'y');
  const c = outline.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const rows = [t0, ...(bulge ? range(t0, t1, 4).slice(1, -1) : []), t1].map(t => outline.map(p => { const k = bulge ? 1 + bulge * Math.sin((t - t0) / (t1 - t0) * Math.PI) : 1; return at([c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k], t); }));
  g.loft(rows, {closeU: true, creaseCol: [...sharp, ...(sharp.includes(0) ? [n] : [])], flip, uv: (i, j) => { let s = 0; for (let k = 1; k <= j; k++) s += dist(outline[k - 1], outline[k % n]); return [rows[i][0][axis === 'y' ? 1 : axis === 'x' ? 0 : 2], s]; }});
  if (ends) for (const [t, s] of [[t0, -1], [t1, 1]]) g.fill(outline, p => at(p, t), {step: .2, flip: axis === 'y' ? s > 0 : s < 0});
}
// Cushion: a rounded block.
export function pad(g, [x0, y0, z0], [x1, y1, z1], {e = .34, n = 20, m = 8} = {}) {
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], pw = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  const rows = range(-Math.PI / 2, Math.PI / 2, m).map(b => Array.from({length: n}, (_, j) => { const a = j / n * TAU, q = pw(Math.cos(b), .55); return [c[0] + h[0] * q * pw(Math.cos(a), e), c[1] + h[1] * q * pw(Math.sin(a), e), c[2] + h[2] * pw(Math.sin(b), .8)]; }));
  g.loft(rows, {closeU: true, uv: (i, j) => { const p = rows[i][j % n]; return [p[1] + p[2] * .3, p[0] + p[2]]; }});
}
// Curved leg: knee forward, ankle in, toe out. (dx, dy) is the way it bows.
export function cabriole(g, x, y, h, dx, dy, {r = .024, toe = .035} = {}) {
  const at = (o, z) => [x + dx * o, y + dy * o, z];
  g.tube([at(-.012, h), at(.006, h * .86), at(.014, h * .72), at(.006, h * .5), at(-.012, h * .27), at(-.012, h * .13), at(toe * .5, h * .05), at(toe, .012)], t => t < .12 ? r * 1.15 : t < .3 ? r * 1.2 : t < .75 ? mix(r * 1.1, r * .52, (t - .3) / .45) : mix(r * .52, r * .8, (t - .75) / .25), 7, {caps: true});
}
// Straight turned leg.
export const spindle = (g, x, y, h, r = .017) => g.at(place(x, y, 0), () => g.turn([[r * .55, 0], [r * .75, .02], [r * .6, .05], [r, h * .82], [r * 1.35, h * .85], [r * .9, h * .88], [r * 1.3, h * .92], [r * 1.3, h]], 9));

// Hanging drawn aside and tied. x runs from the wall end (0) to the free
// edge (w); it hangs from 1 down to 0 in z and is set down with a scale.
export function curtain(g, w, side, {folds = 6, tie = .34, depth = .018, keep = .36} = {}) {
  const N = folds * 6, k = z => z > tie ? mix(keep, 1, clamp((z - tie) / (1 - tie)) ** .8) : mix(keep, keep + .16, clamp((tie - z) / tie) ** .7);
  const rows = [0, .1, .22, tie - .03, tie, tie + .03, .45, .6, .75, .9, 1].map(z => range(0, N, N).map(i => { const u = i / N, a = u * folds * TAU, p = Math.min(1, .5 + .9 * (1 - k(z))); return [side * u * w * k(z), depth * (.5 + .5 * Math.cos(a) * p) + .01, z]; }));
  g.loft(rows, {both: true, flip: side > 0, uv: (i, j) => [j / N * w * 1.6, rows[i][0][2] * 1.7]});
}
export const cut = (list, a, b) => list.map(h => ({a: h.a, b: h.b})).filter(h => h.b > a && h.a < b);
export {place, mix, clamp, onWall};
