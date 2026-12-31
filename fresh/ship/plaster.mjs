// Raised plaster of the ceilings: straps with a row of beads, and cast pieces set between them.
//
// A pattern is drawn as lines on a sheet, in metres, and `on(a, b)` lays the sheet on the
// ceiling: flat, or round the cove of a girder. So one pattern runs from the flat into the
// cove as it does in the photographs. The beads of a strap are drawn in textures/ceilings.py;
// all else stands in the round.
//
//   strap(g, path, on, {w, h, lift, closed, sharp})   beaded strap along [[a, b], ...]
//   boss(g, name, [a, b], size, turn, on)             rosette, bud, wreath or leaf
//   smooth(points, n)                                 the curve through a few points
//   within(box, draw)                                 a pen that leaves out what passes the box
const TAU = 2 * Math.PI;
const sub = (p, q) => p.map((v, i) => v - q[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
export const STRAP = {w: .054, h: .020, tile: .188};

// The way out of the plaster at a place, and whether the sheet lies the right way round there.
function out(on, a, b) {
  const e = 1e-3, n = unit(cross(sub(on(a + e, b), on(a - e, b)), sub(on(a, b + e), on(a, b - e))));
  return n[2] > 0 ? {n: n.map(v => -v), s: 1} : {n, s: -1};
}
export function strap(g, path, on, {w = STRAP.w, h = STRAP.h, lift = 0, closed = false, sharp = [], mat = 'ceilingStrap'} = {}) {
  const N = path.length; if (N < 2) return;
  const dir = (p, q) => unit([q[0] - p[0], q[1] - p[1]]), pts = closed ? [...path, path[0]] : path, far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // A closed strap ends on a whole number of tiles.
  const tile = closed ? far.at(-1) / Math.max(1, Math.round(far.at(-1) / STRAP.tile)) : STRAP.tile;
  const rows = pts.map((p, i) => {
    const prev = i ? pts[i - 1] : closed ? path[N - 1] : null, next = i < pts.length - 1 ? pts[i + 1] : closed ? path[1] : null;
    const u = prev ? dir(prev, p) : dir(p, next), v = next ? dir(p, next) : u, t = unit([u[0] + v[0], u[1] + v[1]]), k = 1 / Math.max(.4, t[0] * v[0] + t[1] * v[1]);
    const {n, s} = out(on, ...p), side = [-t[1] * k * s, t[0] * k * s];
    return [[-w / 2, -.004], [-w * .40, h + lift], [w * .40, h + lift], [w / 2, -.004]].map(([o, r]) => on(p[0] + side[0] * o, p[1] + side[1] * o).map((q, j) => q + n[j] * r));
  });
  g.mat(mat);
  g.loft(rows, {creaseCol: [1, 2], creaseRow: closed ? [...sharp, ...(sharp.includes(0) ? [N] : [])] : sharp, uv: (i, j) => [[0, .1, .9, 1][j], far[i] / tile]});
}
// Straight sides that meet in corners, as round a square or a diamond.
export const frame = (g, ring, on, o = {}) => strap(g, ring, on, {...o, closed: true, sharp: ring.map((_, i) => i)});

// A leaf or petal in the round, laid on the sheet: from p along `turn`, `long` by `wide`, `high`
// in its middle, with a dent along it. `bend` curls its end aside, `tip` 0 is round, 1 pointed.
function blade(g, on, p, turn, long, wide, high, {bend = 0, tip = .5, rows = 4, dent = .35, foot = 0} = {}) {
  const across = rows > 3 ? [[-1, 0], [-.55, .92], [0, 1 - dent], [.55, .92], [1, 0]] : [[-1, 0], [0, 1], [1, 0]], line = [];
  let [x, y] = p, a = turn; for (let i = 0; i <= rows; i++) { line.push([x, y, a]); const s = long / rows; a += bend / rows; x += s * Math.cos(a - bend / rows / 2); y += s * Math.sin(a - bend / rows / 2); }
  const {s} = out(on, ...p);
  g.loft(line.map(([x, y, a], i) => { const t = i / rows, k = Math.max(.04, Math.sin(Math.PI * Math.min(1, .16 + .84 * t) ** (1 - .35 * tip)) ** (.6 + .5 * tip)); return across.map(([o, h]) => { const u = x - Math.sin(a) * o * wide / 2 * k * s, v = y + Math.cos(a) * o * wide / 2 * k * s, {n} = out(on, u, v); return on(u, v).map((q, j) => q + n[j] * (foot + h * high * k)); }); }));
}
const PIECE = {
  // Middle tongue and two lobes that curl back, on the end of a stem: H1544.
  leaf(g, on, p, size, turn) {
    const at = (d, o) => [p[0] + d * Math.cos(turn) - o * Math.sin(turn), p[1] + d * Math.sin(turn) + o * Math.cos(turn)];
    blade(g, on, at(-.18 * size, 0), turn, size * .72, size * .26, .024);
    for (const f of [-1, 1]) { blade(g, on, at(-.18 * size, f * .02), turn + f * .75, size * .72, size * .26, .022, {bend: f * 2.3, tip: 0, rows: 5}); blade(g, on, at(-.22 * size, 0), turn + f * 2.2, size * .26, size * .16, .018, {rows: 3}); }
  },
  // Two rings of petals about a seeded eye: H1545, .33 across.
  rosette(g, on, p, size, turn) {
    const r = size / 2;
    for (const [n, from, long, wide, high, foot] of [[9, .40, .60, .52, .022, .002], [7, .16, .42, .36, .024, .012]]) for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; blade(g, on, [p[0] + r * from * Math.cos(a), p[1] + r * from * Math.sin(a)], a, r * long, r * wide, high, {tip: -.4, rows: 3, foot}); }
    for (let i = 0; i < 3; i++) blade(g, on, [p[0] - r * .22 * Math.cos(i * 1.047), p[1] - r * .22 * Math.sin(i * 1.047)], i * 1.047, r * .44, r * .24, .012, {tip: -.4, rows: 3, foot: .022});
  },
  // Long ribbed bud on a stalk, standing well off the plaster: H1545.
  bud(g, on, p, size, turn) {
    const at = d => [p[0] + d * size * Math.cos(turn), p[1] + d * size * Math.sin(turn)];
    blade(g, on, at(-.62), turn, size * .5, .028, .020, {tip: 0, rows: 3}); for (const f of [-1, 1]) blade(g, on, at(-.22), turn + f * .5, size * .26, .035, .025, {rows: 3});
    blade(g, on, at(-.24), turn, size * .74, size * .34, .052, {tip: .9, rows: 6, dent: -.08});
  },
  // Ring in the field of a square, with leaves over it in the four middles and folded ribbons
  // in the four corners: H1544.
  wreath(g, on, p, size, turn) {
    const r = size * .33, N = 28, {s} = out(on, ...p);
    for (const [q, w, h] of [[r, .036, .020], [r - .026, .014, .010]]) g.loft(Array.from({length: N + 1}, (_, i) => { const a = i / N * TAU; return [[-1, 0], [-.5, 1], [.5, 1], [1, 0]].map(([o, k]) => { const c = [p[0] + (q - s * o * w / 2) * Math.cos(a), p[1] + (q - s * o * w / 2) * Math.sin(a)], {n} = out(on, ...c); return on(...c).map((v, j) => v + n[j] * h * k); }); }), {creaseCol: [1, 2]});
    for (let i = 0; i < 8; i++) {
      const a = turn + i * TAU / 8, c = [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)], at = (d, o) => [c[0] + d * Math.cos(a) - o * Math.sin(a), c[1] + d * Math.sin(a) + o * Math.cos(a)];
      if (i % 2) for (const f of [-1, 1]) { blade(g, on, at(.0, 0), a + f * 1.35, .13, .056, .034, {bend: -f * 2.5, tip: 0, foot: .010}); blade(g, on, at(.02, f * .07), a + f * .9, .09, .040, .028, {bend: f * 2.2, tip: 0, foot: .006}); }
      else { blade(g, on, at(-.02, 0), a, .115, .055, .036, {foot: .010}); for (const f of [-1, 1]) { blade(g, on, at(-.01, 0), a + f * 1.0, .145, .055, .034, {bend: f * .9, foot: .008}); blade(g, on, at(-.01, 0), a + f * 2.2, .085, .040, .024, {bend: -f * .6, foot: .006}); } }
    }
  },
};
export function boss(g, name, p, size, turn, on) { g.mat('jacobeanCeiling'); PIECE[name](g, on, p, size, turn); }
// Curve through points (Catmull-Rom), n steps between two of them.
export function smooth(P, n = 4, closed = false) {
  const N = P.length, at = i => closed ? P[(i + N) % N] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= N ? [2 * P[N - 1][0] - P[N - 2][0], 2 * P[N - 1][1] - P[N - 2][1]] : P[i], o = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
  }
  if (!closed) o.push(P[N - 1]);
  return o;
}
export const arc = (a, b, r, from, to, n, ry = r) => Array.from({length: n + 1}, (_, i) => { const q = from + (to - from) * i / n; return [a + r * Math.cos(q), b + ry * Math.sin(q)]; });
// Two ribbons that part at one place and cross again at the next.
export const link = (p, q, half, n = 8) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [-1, 1].map(e => Array.from({length: n + 1}, (_, i) => { const k = i / n, o = e * half * Math.sin(Math.PI * k) ** .8; return [p[0] + t[0] * l * k - t[1] * o, p[1] + t[1] * l * k + t[0] * o]; })); };

// A pen for one field of ceiling. What would pass the edge of the field `box` = [a0, b0, a1, b1]
// is cut there, a strap at its last whole point and a cast piece left out.
export function pen(g, on, box = [-Infinity, -Infinity, Infinity, Infinity], [x, y] = [0, 0], [sx, sy] = [1, 1]) {
  const at = ([a, b]) => [x + sx * a, y + sy * b], ok = ([a, b], m = .03) => a > box[0] + m && a < box[2] - m && b > box[1] + m && b < box[3] - m;
  return {
    strap(path, o = {}) {
      const P = path.map(at); if (o.closed) { if (P.every(p => ok(p))) strap(g, P, on, o); else this.runs([...P, P[0]], {...o, closed: false}); return; }
      this.runs(P, o);
    },
    runs(P, o) { let run = []; const end = () => { if (run.length > 1) strap(g, run, on, o); run = []; }; for (const p of P) ok(p) ? run.push(p) : end(); end(); },
    frame(ring, o = {}) { const P = ring.map(at); if (P.every(p => ok(p))) frame(g, P, on, o); },
    boss(name, p, size, turn = 0) { const c = at(p), t = Math.atan2(sy * Math.sin(turn), sx * Math.cos(turn)); if (ok(c, size * .5)) boss(g, name, c, size, t, on); },
    move: (p, s = [1, 1]) => pen(g, on, box, at(p), [sx * s[0], sy * s[1]]),
  };
}

// --- the saloon on D ------------------------------------------------------------------
// Sizes from Harland & Wolff H1544, Olympic's saloon in the yard, laid flat on the solved
// ceiling; Titanic's own st0377 has the same squares, loops and coves at the same places.
// Lengths along the ship and across it from the middle of a square.
export const SALOON = {row: 1.54, half: .50, along: .41, across: .45, lobe: .40, out: .52};
// Round the cove: `b` is measured round the curve from the line of the girder.
export function covered({y, e, out: o, wide, z, H}) {
  const N = 24, P = Array.from({length: N + 1}, (_, i) => { const t = i / N * Math.PI / 2; return [o + wide * (1 - Math.cos(t)), z + (H - z) * Math.sin(t)]; }), L = [o];
  for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const on = (a, b) => {
    if (b >= L[N]) return [a, y + e * (P[N][0] + b - L[N]), H];
    let i = 0; while (i < N - 1 && L[i + 1] < b) i++;
    const t = (b - L[i]) / (L[i + 1] - L[i]); return [a, y + e * (P[i][0] + (P[i + 1][0] - P[i][0]) * t), P[i][1] + (P[i + 1][1] - P[i][1]) * t];
  };
  // How much longer the way round the curve is than straight across.
  on.more = L[N] - P[N][0];
  return on;
}
// One row of the pattern from square to square between two girders. `v` is the distance of
// the two rows of squares from the middle of the strip.
export function squares(p, v) {
  const S = SALOON;
  for (const e of [-1, 1]) {
    const q = p.move([0, e * v], [1, -e]);
    q.strap([[0, S.half], [0, v - S.across]], {w: .044});
  }
  p.frame([[-S.along, 0], [0, -S.across], [S.along, 0], [0, S.across]]);
}
export function between(p, v, m) {
  const S = SALOON, d = m - S.along, k = (v - S.across) / (S.out + S.lobe + .04), r = S.lobe;
  for (const e of [-1, 1]) {
    p.frame([[-S.along, e * v], [0, e * v - S.across], [S.along, e * v], [0, e * v + S.across]]);
    for (const f of [-1, 1]) p.strap([[f * S.along, e * v], [f * (m - S.half), e * v]], {w: .044});
  }
  // Four lobes, and the star of four points that their ends run into.
  const open = 2.42, bend = [];
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2), at = ([a, b]) => [a * c - b * s, (a * s + b * c) * k];
    p.strap([[.13, -.13], ...arc(S.out, 0, r, -open, open, 20), [.13, .13]].map(at), {lift: .001 * (i % 2)});
    p.strap(smooth([[.40, 0], [.27, .05], [.13, .13], [.05, .27], [0, .40]], 2).map(at), {lift: .003, w: .046});
    p.boss('leaf', at([.50, 0]), .20, i * Math.PI / 2); bend.push(at([.11, 0]));
  }
  p.frame(bend, {w: .030, h: .012});
  void d;
}
// The pen of these two lies round the cove: (0, 0) on the girder, b away from it.
export function springing(p, edge) {
  p.strap([[0, edge], [0, .74], [0, .48]], {w: .044});
  for (const f of [-1, 1]) p.strap(smooth([[0, .48], [f * .17, .34], [f * .32, .20], [f * .42, .125]], 3), {lift: .001});
}
export function curls(p, tip) {
  const c = .62, r = SALOON.lobe, k = (tip - c) / r;
  // Lobe that hangs down the cove, its two ends, and the stem within it.
  p.strap([[-.20, .16], [-.27, .28], ...arc(0, c, r, Math.PI * 1.17, -.17 * Math.PI, 20, r * k), [.27, .28], [.20, .16]], {lift: .001});
  p.strap(smooth([[0, .125], [0, .30], [0, .56]], 3), {w: .046, lift: .003});
  p.boss('leaf', [0, .66], .20, Math.PI / 2);
  for (const f of [-1, 1]) p.strap(smooth([[f * .88, .125], [f * .80, .30], [f * .69, .43], [f * .55, .475], [f * .40, .43], [f * .22, .30], [f * .06, .20]], 3), {lift: .002});
}

// --- the recessed bays of the saloon --------------------------------------------------
// Harland & Wolff H1545: lamps in rows that stand between those of the next row. Round every
// second row runs a frame with buds at its corners, round the others a frame of four points;
// two ribbons that cross and part tie each to the next.
export const RECESS = {a: 1.3715, b: 1.25};
export function cornered(p) {
  const {a, b} = RECESS, quarter = [[.44, 0], [.40, .20], [.46, .43], [.30, .345], [0, .40]];
  for (const [e, f] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const q = p.move([0, 0], [e, f]);
    q.strap([...smooth(quarter.slice(0, 3), 4), ...smooth(quarter.slice(2), 4).slice(1)], {lift: .001});
    q.boss('bud', [.72, .69], .40, .78); q.boss('rosette', [1.0, .40], .33, .3); q.boss('rosette', [.45, .93], .33, 0);
    // Thin stalks from the corner to both rosettes.
    q.strap(smooth([[.48, .45], [.62, .50], [.78, .47], [.86, .42]], 3), {w: .018, h: .010, mat: 'jacobeanCeiling'}); q.strap(smooth([[.48, .45], [.54, .58], [.52, .70], [.47, .78]], 3), {w: .018, h: .010, mat: 'jacobeanCeiling'});
  }
  for (const e of [-1, 1]) {
    for (const [i, L] of [link([e * .44, 0], [e * .98, 0], .15), link([e * .98, 0], [e * a, 0], .12), link([0, e * .40], [0, e * .92], .15), link([0, e * .92], [0, e * b], .11)].entries()) L.forEach((l, j) => p.strap(l, {lift: .002 * ((i + j) % 2) + .001}));
  }
}
export function pointed(p) {
  const {a, b} = RECESS;
  for (const [e, f] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const q = p.move([0, 0], [e, f]);
    q.strap(smooth([[.77, 0], [.68, .08], [.56, .25], [.37, .45], [.18, .60], [.06, .70], [0, .80]], 3), {lift: .001});
    q.strap(arc(.24, .28, .15, 0, TAU, 14).slice(0, 14), {closed: true, w: .046});
  }
  for (const e of [-1, 1]) {
    p.boss('leaf', [e * .46, 0], .24, e > 0 ? 0 : Math.PI); p.boss('leaf', [0, e * .48], .24, e * Math.PI / 2);
    for (const [i, L] of [link([e * .77, 0], [e * a, 0], .13), link([0, e * .80], [0, e * b], .11)].entries()) L.forEach((l, j) => p.strap(l, {lift: .002 * ((i + j) % 2) + .001}));
  }
}
