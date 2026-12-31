// Joinery of the first-class cabins, drawn in the frame of a wall as in
// rooms/restaurant-lib.mjs: x along it (to the LEFT of whoever looks), y into
// the room, z up from the floor. Metres.
import {readFileSync} from 'node:fs';
import {place, mix, clamp} from '../core.mjs';
import {range, rect, arched, frame, face, plate, strip, free} from '../rooms/restaurant-lib.mjs';
import {turned} from '../props/_door-louvred.mjs';
import {spray, flutes} from './first-carve.mjs';

export const PI = Math.PI;
const J = JSON.parse(readFileSync(new URL('../../textures/first.json', import.meta.url), 'utf8'));
export const AT = J.at, [DW, DH] = J.damask;

// A style: which paint, which lines, which silk. `orn` false leaves out what
// is drawn on a white ground.
export const WHITE = {wood: 'firstWhite', line: 'firstLine', silk: 'firstDamask', orn: true, lock: 'store/bronze-dark', knob: 'store/bronze-dark'};
export const DARK = {wood: 'store/mahogany-dark', line: 'firstDark', silk: 'firstDamaskGrey', orn: false, lock: 'store/nickel-plate', knob: 'store/nickel-plate'};

// A drawn band carried along a path, from outline point a to b.
export function run(g, name, path, a, b, {closed = false, up = [0, 0, 1], step} = {}) {
  const from = g.uv.length, W = Math.hypot(b[0] - a[0], b[1] - a[1]), t = AT[name], L = t.mm[0] / 1000, mine = g.material;
  g.mat('firstOrn'); g.mould([a, b], path, {closed, up, step});
  for (let i = from; i < g.uv.length; i += 2) { const w = g.uv[i], far = g.uv[i + 1]; g.uv[i] = far / L; g.uv[i + 1] = mix(t.v[0], t.v[1], clamp(w / W)); }
  g.material = mine;
}
const flat = {up: [0, 1, 0]};
export const runOn = (g, name, pts, y, off, w, h = .001, closed = true) => run(g, name, pts.map(([x, z]) => [x, y, z]), [off, h], [off - w, h], {...flat, closed});

// A single drawn piece on the wall.
export function piece(g, name, x0, z0, x1, z1, y = .0015) {
  const {u, v} = AT[name], mine = g.material; g.mat('firstOrn');
  g.fill([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ([x, z]) => [x, y, z], {flip: true, step: .15, uv: ([x, z]) => [mix(u[1], u[0], (x - x0) / (x1 - x0)), mix(v[0], v[1], (z - z0) / (z1 - z0))]});
  g.material = mine;
}
// Pelmet with a scalloped edge. Its cloth begins under the rail: the one in
// restaurant-lib runs up inside it, where its points take no light.
export function pelmet(g, x0, x1, z, y, {drop = .17, out = .085, mat, edge, scallops = 3} = {}) {
  const n = scallops * 8, us = Array.from({length: n + 1}, (_, i) => 1 - i / n), low = u => z - drop * (.62 + .38 * Math.abs(Math.sin(u * scallops * PI))), row = f => us.map(u => [mix(x0, x1, u), y + out, f(u)]), bot = row(low), top = z - .016;
  g.mat(mat); g.loft([bot, row(u => mix(low(u), top, .5)), row(() => top)]);
  for (const [x, s] of [[x0, 1], [x1, -1]]) g.quad([x, s > 0 ? y + out : y, z - drop * .62], [0, s > 0 ? -out : out, 0], [0, 0, drop * .62 - .016]);
  g.mat(edge); g.tube(bot.map(p => [p[0], p[1] + .002, p[2]]), .006, 5); g.box([x0 - .015, y, z - .012], [x1 + .015, y + out + .015, z + .022], {bevel: .005, skip: '-y'});
}
// The carpet, laid in rows of one repeat (62 mm), eleven rows to a breadth of
// 27 inches. H1728 laid flat shows a seam at x 139.04, and one .69 from it.
// `ring` is any outline with straight sides, `map` sets a point down.
// `kind`: carpet, that of B-58, or carpetPlain, that of the rooms on C.
// `holes`: openings in the deck that it leaves free, outlines too.
export function carpet(g, ring, map, {seam = 139.04, kind = 'carpet', holes = []} = {}) {
  const q = .686 / 11, [v0, v1] = AT[kind].v, len = AT[kind].mm[0] / 1000, xs = ring.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), mine = g.material, cuts = new Set([lo, hi]);
  for (let i = Math.floor((lo - seam) / q); seam + i * q < hi; i++) { const x = seam + i * q; if (x > lo + 1e-4) cuts.add(x); } for (const x of xs) cuts.add(x); for (const o of holes) for (const [x] of o) if (x > lo && x < hi) cuts.add(x);
  const X = [...cuts].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-4), seams = [];
  const seen = new Map(), point = (x, y, v) => { const key = `${x.toFixed(4)},${y.toFixed(4)},${v.toFixed(4)}`; if (!seen.has(key)) seen.set(key, g.vertex(map(x, y), [0, 0, 1], [y / len, v])); return seen.get(key); };
  g.mat(kind === 'carpet' ? 'firstCarpet' : 'firstCarpetPlain');
  for (let i = 1; i < X.length; i++) {
    const [a, b] = [X[i - 1], X[i]], m = (a + b) / 2, hits = [];
    for (const o of [ring, ...holes]) for (let j = 0; j < o.length; j++) { const p = o[j], r = o[(j + 1) % o.length]; if ((p[0] - m) * (r[0] - m) < 0) { const y = x => p[1] + (r[1] - p[1]) * (x - p[0]) / (r[0] - p[0]); hits.push([y(m), y(a), y(b)]); } }
    // Every other row is turned over, which the trellis does not show, so that
    // neighbours share their points and take the same light.
    hits.sort((p, r) => p[0] - r[0]); const row = Math.floor((m - seam) / q + 1e-6), t = x => { const f = (x - seam) / q - row; return mix(v0, v1, (8 + 64 * (row % 2 ? 1 - f : f)) / 80); };
    for (let j = 0; j + 1 < hits.length; j += 2) {
      const [s, e] = [hits[j], hits[j + 1]], ys = []; for (let y = Math.ceil((Math.max(s[1], s[2]) + .02) / .5) * .5; y < Math.min(e[1], e[2]) - .02; y += .5) ys.push(y);
      const col = (x, y0, y1) => [y0, ...ys, y1].map(y => point(x, y, t(x))), A = col(a, s[1], e[1]), B = col(b, s[2], e[2]);
      for (let n = 1; n < A.length; n++) { g.tri(A[n - 1], B[n - 1], B[n]); g.tri(A[n - 1], B[n], A[n]); }
      if (row % 11 === 0 && Math.abs(a - seam - row * q) < 1e-4) seams.push([a, s[1], e[1]]);
    }
  }
  g.mat('firstSatin'); for (const [x, s, e] of seams) g.fill([[x - .0012, s], [x + .0012, s], [x + .0012, e], [x - .0012, e]], ([x, y]) => { const p = map(x, y); return [p[0], p[1], p[2] + .0008]; }, {step: .6});
  g.material = mine;
}
// A painted line round an outline: `off` out from it, `w` wide.
export const line = (g, pts, y, off = 0, w = .0035, closed = true) => g.mould([[off, .0012], [off - w, .0012]], pts.map(([x, z]) => [x, y, z]), {...flat, closed});
export const spots = (g, x0, z0, x1, z1, y, s = .013) => { for (const x of [x0, x1 - s]) for (const z of [z0, z1 - s]) g.quad([x + s, y + .0014, z], [-s, 0, 0], [0, 0, s], {step: 9}); };
// The silk, one repeat to the layer. `du`: what stands in the middle of the panel,
// in repeats: 0 an oval with the rose on the left, .5 one with the rose on the
// right, .25 the ground between them. `dv`: metres from the head of the panel down
// to the middle of the first oval with the rose on the left.
const silk = (g, k, pts, y, top, [du, dv]) => {
  g.mat(k.silk); const xs = pts.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), c = (lo + hi) / 2, uv = ([x, z]) => [(c - x) / DW + .5 + du, (z - top + dv) / DH + .5];
  g.fill(pts, ([x, z]) => [x, y, z], {flip: true, step: .22, uv});
  // The seam. In H1728 the panel of 1.275 m has one, .177 from its left edge, on the
  // middle of a row of ovals, the figure matched across it; that of .956 has none. So
  // the breadth is inferred: five repeats, 1.143 m or 45 inches.
  // B-60 has a silk of its own, and no seam of it is known. Low and soft: a steep one glitters.
  if (k.orn && hi - lo > 5 * DW) { const x = c + 2 * DW, z0 = Math.min(...pts.map(p => p[1])), zs = range(z0, top, 8), D = [.0016, 0, -.0016]; g.loft(zs.map(z => D.map(d => [x + d, y + (d ? .0002 : .0006), z])), {uv: (i, j) => uv([x + D[j], zs[i]])}); }
};
// The same silk hung: what `draw` makes is laid out in metres.
export function hung(g, draw) { const from = g.uv.length; g.mat('firstCurtain'); draw(); for (let i = from; i < g.uv.length; i += 2) { g.uv[i] /= DW; g.uv[i + 1] /= DH; } }
const BEAD = [[.013, 0], [.013, .005], [.009, .009], [.004, .010], [0, .004], [0, 0]];

// Damask in a frame. H1728: a dark line, a white bead, a row of dark leaves,
// the silk. `kind`: rect, arch, ogee (B-60, H1726), strip (no silk).
export function damask(g, k, a, b, z0, z1, kind = 'rect', shift = [0, 0]) {
  const W = b - a, pts = kind === 'arch' ? arched(a, z0, b, z1, W / 2, 16) : kind === 'ogee' ? ogee(a, z0, b, z1) : rect(a, z0, b, z1);
  silk(g, k, pts, .002, z1, shift); g.mat(k.wood); frame(g, pts, 0, BEAD);
  if (k.orn) {
    runOn(g, 'dash', pts, 0, .0005, .0052, .0045); g.mat(k.line); line(g, pts, 0, .0200, .0070);
    if (kind === 'arch') {
      // Triangles over the shoulders, and the ribbon on the crown.
      for (const s of [-1, 1]) { const c = (a + b) / 2, r = W / 2 + .030, x = s > 0 ? b + .013 : a - .013, top = z1 + .012, cz = z1 - W / 2, h = Math.sqrt(Math.max(0, r * r - (x - c) ** 2)), t1 = Math.atan2(h, (x - c)), t2 = Math.PI / 2 - s * .33, arc = range(t1, t2, 6).map(t => [c + r * Math.cos(t), cz + r * Math.sin(t)]).filter(p => p[1] < top), tri = [[x, top], ...(h > 0 ? arc : arc.slice(1)), [arc.at(-1)[0], top]]; g.mat(k.line); line(g, s > 0 ? tri : tri.reverse(), 0, 0, .0040); }
      const q = (W / 2 + .019) / .212; g.put('first/crest', (a + b) / 2, .0012, z1 + .019, PI / 2, {scale: [1, q, q]});
    }
  } else { g.mat('store/gilt-dull'); frame(g, pts, .001, [[.002, .006], [0, .009], [-.003, .006]]); }
}
function ogee(a, z0, b, z1) { const w = Math.min(.09, (b - a) * .25), h = w * 1.1, c = range(0, 1, 6); return [[a, z0], ...c.map(t => [a + w * t, z1 - h + h * (t - Math.sin(2 * PI * t) / 6.5)]), ...c.map(t => [b - w + w * t, z1 - h * (t - Math.sin(2 * PI * (1 - t)) / -6.5)]), [b, z0]]; }

// Dado panel: line, row of leaves, line with a dark square in each corner.
export function dado(g, k, a, b, z0 = .15, z1 = .441) {
  if (b - a < .12) return; const R = q => rect(a + q, z0 + q, b - q, z1 - q);
  g.mat(k.wood); frame(g, R(.004), 0, [[0, 0], [-.003, .005], [-.010, .006], [-.018, .001]]); if (!k.orn) return;
  g.mat(k.line); line(g, R(0), 0, 0, .0035); runOn(g, 'dash', R(.024), 0, 0, .0052);
  if (b - a > .2) { g.mat(k.line); line(g, R(.066), 0, 0, .0028); g.mat('firstDark'); spots(g, a + .068, z0 + .068, b - .068, z1 - .068, 0); }
}
// Rail between dado and panels, skirting, frieze and cornice.
export function rails(g, k, a, b, ops, {rail = true} = {}) {
  g.mat(k.wood);
  for (const [p, q] of free(b, ops, .3, .02)) if (q > a) strip(g, Math.max(a, p), q, 0, [[0, 0], [.016, 0], [.016, .095], [.010, .108], [0, .112]]);
  if (rail) for (const [p, q] of free(b, ops, .6, .105)) { if (q <= a || q - Math.max(a, p) < .12) continue; const u = Math.max(a, p); strip(g, u, q, .567, [[0, -.030], [.007, -.026], [.010, -.010], [.010, .010], [.007, .026], [0, .030]]); if (k.orn) { g.mat(k.line); for (const z of [.523, .611]) g.quad([q, .0012, z - .0016], [u - q, 0, 0], [0, 0, .0032], {step: .5}); g.mat(k.wood); } }
}

// Case of a door in H1728: a narrow pilaster each side with a console and a
// drop of husks, a fluted band over the opening, and a tablet with garlands.
export function doorCase(g, k, o) {
  const {a, b, hi: h} = o, P = .083, e = .008, y = .016, top = 2.352;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? a - e - P : b + e, x1 = x0 + P, m = (x0 + x1) / 2;
    g.mat(k.wood); g.box([x0, 0, 0], [x1, y, top], {bevel: .003, skip: '-y-z', step: .4}); g.box([x0 - .004, 0, 0], [x1 + .004, y + .006, .125], {bevel: .003, skip: '-y-z'});
    // Inner edge of the pilaster turns into the opening.
    g.quad(s < 0 ? [a, -.03, 0] : [b + e, y, 0], s < 0 ? [-e, .03 + y, 0] : [-e, -.03 - y, 0], [0, 0, h], {step: .5});
    if (k.orn) { g.mat(k.line); for (const u of [x0 + .008, x1 - .0105]) g.quad([u + .0025, y + .001, .16], [-.0025, 0, 0], [0, 0, 1.97], {step: .5}); g.put('first/husks', m, y, 2.128, PI / 2); }
    g.put(k.orn ? 'first/console' : 'first/console-dark', m, y, 2.135, PI / 2);
  }
  g.mat(k.wood); g.box([a, 0, h], [b, .010, h + .058], {bevel: .002, skip: '-y', step: .4});
  g.quad([a, -.03, h], [0, .04, 0], [b - a, 0, 0], {step: .4});
  // The tablet is a board of its own: the row of dashes on the frieze ends at it.
  if (k.orn) { runOn(g, 'flute', [[a, h + .052], [b, h + .052]], .010, 0, .036, .001, false); g.mat(k.wood); g.box([a, 0, h + .058], [b, .006, top - .012], {bevel: .002, skip: '-y', step: .3}); runOn(g, 'dash', [[a, h + .068], [b, h + .068]], .0062, 0, .006, .001, false); g.mat(k.line); line(g, rect(a + .034, h + .084, b - .034, h + .208), .006, 0, .0042); g.put('first/garland', (a + b) / 2, .0062, h + .146, PI / 2, {scale: [1, (b - a - .10) / .56, 1]}); }
  else frame(g, rect(a + .03, h + .08, b - .03, h + .21), 0, BEAD);
}

// One face of a door leaf, w by h, on the plane y = 0 with its left edge (the
// viewer's right) at x = 0. `at` is where the panels part.
export function doorFace(g, k, w, h, {s = .085, low = .20, mid = [.80, .985], louvre = false, lock = 'none', arch = false, band = k.orn} = {}) {
  // `arch`: the polished door of B-60 in H1728. Its upper panel is arched, with
  // leaves in the shoulders and small ones in the corners below; a row of
  // flutes runs along the head, and a long narrow panel lies at the lock.
  const rise = .15, up = [mid[1] + .025, h - (arch ? .112 : .085)], lo = [low, mid[0] - .02], top = arch ? arched(s, up[0], w - s, up[1], rise, 16) : rect(s, up[0], w - s, up[1]), pit = arch ? -.010 : -.007;
  g.mat(k.wood);
  // Stiles and rails are one sheet with two holes; the panels lie behind it.
  g.fill([[0, 0], [w, 0], [w, h], [0, h]], ([x, z]) => [x, 0, z], {flip: true, step: .35, holes: [[s, lo[0], w - s, lo[1]], [s, up[0], w - s, up[1]]]});
  for (const [pts, z0, z1, slats] of [[top, up[0], up[1], false], [rect(s, lo[0], w - s, lo[1]), lo[0], lo[1], louvre]]) {
    g.mat(k.wood);
    if (arch && pts === top) { for (const e of [-1, 1]) { const c = w / 2, R = w / 2 - s, x = c + e * R, n = range(0, 1, 8).map(t => { const q = e > 0 ? t * PI / 2 : PI - t * PI / 2; return [c + R * Math.cos(q), z1 - rise + rise * Math.sin(q)]; }), poly = [[x, z1], ...n]; g.fill(e > 0 ? poly : poly.reverse(), ([a, z]) => [a, 0, z], {flip: true, step: 1}); spray(g, x - e * .012, z1 - .012, -e, -1, R * .62, rise * .72, .0005); } }
    frame(g, pts, pit, arch ? ROUND : [[.004, .007], [.002, .0105], [-.004, .0105], [-.012, .003], [-.018, .002], [-.021, .0006]]);
    if (arch) for (const [x, sx] of [[s + .020, 1], [w - s - .020, -1]]) { if (pts === top) spray(g, x, z0 + .020, sx, 1, .042, .055, pit + .001); else spray(g, x, z1 - .020, sx, -1, .042, .055, pit + .001); }
    if (k.orn) { g.mat(k.line); line(g, pts, 0, .0065, .0030); runOn(g, 'dash', pts, pit, -.0125, .0050, .0045); }
    if (slats) {
      // Upright slats, one behind the next. Twice eleven edges are seen in
      // H1728: dark gaps 38 mm apart, nine in the part the picture shows.
      const x0 = s + .037, x1 = w - s - .037, n = Math.max(3, Math.round((x1 - x0) / .0385)), q = (x1 - x0) / n, a = z0 + .035, b = z1 - .035;
      g.mat(k.wood); for (const f of [[s, z0, w - s, a], [s, b, w - s, z1], [s, a, x0, b], [x1, a, w - s, b]]) face(g, ...f, pit);
      g.mat('firstLine'); g.quad([x1, pit - .012, a], [x0 - x1, 0, 0], [0, 0, b - a], {step: .2}); g.mat(k.wood);
      for (let i = 0; i < n; i++) { const r = x1 - i * q; g.box([r - q + .0028, pit - .011, a], [r, pit - .001, b], {bevel: .0016, skip: '-y-z+z', step: .2}); g.quad([r - q * .5, pit - .0007, a], [-.0012, 0, 0], [0, 0, b - a], {step: .3}); }
      continue;
    }
    g.mat(k.wood); if (arch && pts === top) plate(g, pts, pit); else face(g, s, z0, w - s, z1, pit);
    if (k.orn && w - 2 * s > .2) { const i = .062, R = rect(s + i, z0 + i, w - s - i, z1 - i); g.mat(k.line); line(g, R, pit, 0, .0028); g.mat('firstDark'); spots(g, s + i, z0 + i, w - s - i, z1 - i, pit, .015); }
  }
  if (band && mid[1] - mid[0] > .1) { const m = (mid[0] + mid[1]) / 2 - .003, x0 = lock === 'lo' ? s + .073 : s - .02, x1 = lock === 'hi' ? w - s - .073 : w - s + .02; if (band === 'lines') { g.mat(k.line); line(g, rect(Math.max(s, x0), m - .043, Math.min(w - s, x1), m + .043), 0, 0, .003); } else runOn(g, 'scroll', [[x0, m + .044], [x1, m + .044]], 0, 0, .088, .0012, false); }
  if (arch) { g.mat(k.wood); frame(g, rect(s, mid[0] + .025, w - s, mid[1] - .020), 0, [[.004, 0], [.002, .006], [-.004, .007], [-.010, .002], [-.013, .0004]]); flutes(g, .012, w - .012, h - .044, h - .010, .0004); strip(g, .004, w - .004, h - .054, [[0, -.009], [.007, -.007], [.010, 0], [.007, .006], [0, .008]]); }
}
// The round, bright moulding of the polished door: it catches one narrow light
// along its whole length.
const ROUND = [[.006, .010], [.005, .0165], [.001, .0205], [-.005, .0205], [-.010, .0165], [-.013, .0085], [-.017, .0065], [-.021, .0035], [-.025, .0008]];
// Lock of the white doors, the same on both in H1728: a tall oval knob on the
// SQUARE plate, .115 from the edge, and a keyhole in the tall plate with scrolled
// ends, .050 from it; all nearly black. Sizes from props/door-corridor-louvred.mjs,
// read on the plane of that leaf. On the wardrobe door the knob comes out at .94
// to .96 over the deck against .961 there, so both are hung alike.
const WHITE_LOCK = .953, STEM = [[.0170, 0], [.0165, .0020], [.0095, .0034], [.0075, .0070], [.0070, .0230], [.0082, .0265]];
const KNOB = [...STEM, ...range(-60, 90, 8).map(t => [t > 89 ? 0 : .0205 * Math.cos(t * PI / 180), .0395 + .0133 * Math.sin(t * PI / 180)])];
function whiteLock(g, k, w, z, side) {
  // As the props have it: x out of the leaf, y to the right of whoever faces it.
  g.at(place(0, 0, z, PI / 2), () => {
    const e = v => side === 'lo' ? -v : v - w, box = (a, c, d, f, t) => g.box([0, Math.min(e(a), e(d)), c], [t, Math.max(e(a), e(d)), f], {bevel: .001, skip: '-x'}), m = .0465;
    g.mat(k.lock); box(.141, -.036, .0705, .038, .0040); box(.070, -.069, .023, .075, .0046);
    for (const [v, s] of [[.075, 1], [-.069, -1]]) { for (const q of [-1, 1]) turned(g, 0, e(m) + q * .0185, v, [[.0092, 0], [.0092, .0044], [.0070, .0056], [.0042, .0046], [.0030, .0058], [0, .0064]], 12); turned(g, 0, e(m), v + s * .004, [[.0118, 0], [.0118, .0050], [0, .0050]], 14); }
    g.mat(k.knob); turned(g, .004, e(.115), 0, KNOB, 16, {oval: [.83, 1.28]});
    g.mat('dark'); g.box([.0046, e(.050) - .0018, -.013], [.0049, e(.050) + .0018, .001], {skip: '-x'}); turned(g, .0046, e(.050), .001, [[.0034, 0], [.0034, .0003], [0, .0003]], 10);
  });
}
// Rim lock of the dark doors.
export function lock(g, k, w, z, side) {
  const s = side === 'lo' ? 1 : -1, X = v => (side === 'lo' ? 0 : w) + s * v, b = (a, c, d, e, t) => g.box([Math.min(X(a), X(d)), 0, c], [Math.max(X(a), X(d)), t, e], {bevel: .0012, skip: '-y'}), m = .036;
  g.mat(k.lock); b(.052, z - .038, .118, z + .038, .004); b(m - .019, z - .062, m + .019, z + .062, .0045);
  for (const e of [-1, 1]) { plate(g, range(PI, -PI, 14).slice(0, -1).map(t => [X(m) + .027 * Math.cos(t), z + e * .062 + .013 * Math.sin(t)]), .0042); plate(g, range(PI, -PI, 10).slice(0, -1).map(t => [X(m) + .009 * Math.cos(t), z + e * .077 + .009 * Math.sin(t)]), .0044); }
  const out = (x, y, zz, pts, n = 12) => g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, zz], flip: false}, () => g.turn(pts, n));
  out(X(m), .004, z, [[.013, 0], [.012, .004], [.007, .006], [.007, .02]]); g.mat(k.knob); out(X(m), .024, z, [[.007, 0], [.018, .004], [.024, .014], [.021, .026], [.010, .033], [0, .034]], 14); out(X(.104), .004, z, [[.007, 0], [.008, .006], [.005, .011], [0, .012]], 10);
}
// A leaf hung in an opening of a wall .10 thick. `k` is this side, `back` the
// side of the other room. `hung` is the edge with the hinges, along x.
export function leaf(g, o, k, back, hung, opts = {}, opts2 = opts) {
  const w = o.b - o.a - .006, h = o.hi - .012, T = .036, y = -.05 + T / 2, away = hung === 'b' ? 'lo' : 'hi';
  // One spindle goes through the leaf: a door with a dark side keeps the lock of
  // that side. The rail of the wardrobe door in H1728 runs from .843 to 1.035.
  const white = k.orn && back.orn, gear = white ? whiteLock : lock, up = white ? WHITE_LOCK : .89; if (white) { opts = {mid: [.855, 1.002], ...opts}; opts2 = {mid: [.855, 1.002], ...opts2}; }
  g.leaf([o.a + .003, -.05], [o.b - .003, -.05], hung, () => {
    g.at(place(o.a + .003, y, .008), () => { doorFace(g, k, w, h, {...opts, lock: away}); gear(g, k, w, up, away); if (opts.stop) stop(g, away === 'lo' ? .045 : w - .045); });
    g.at(place(o.b - .003, y - T, .008, PI), () => { const other = away === 'lo' ? 'hi' : 'lo'; doorFace(g, back, w, h, {...opts2, lock: other}); gear(g, back, w, up, other); });
    // Edges: white in H1728, also on the leaf to the dark room.
    g.mat(k.wood); g.quad([o.a + .003, y - T, .008], [0, T, 0], [0, 0, h], {step: .5}); g.quad([o.b - .003, y, .008], [0, -T, 0], [0, 0, h], {step: .5}); g.quad([o.a + .003, y - T, h + .008], [0, T, 0], [w, 0, 0], {step: .5});
    g.mat(k.lock); const x = hung === 'b' ? o.b - .003 : o.a + .003; for (const z of [.22, h - .24]) g.box([x - .022, y, z], [x + .012, y + .003, z + .09], {bevel: .001, skip: '-y'});
  });
}
function stop(g, x) { g.mat('firstDark'); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, 0, .055], flip: false}, () => g.turn([[.021, 0], [.020, .006], [.014, .008], [.013, .024], [.006, .026], [0, .022]], 14)); }
// Threshold, from this face to the middle of the wall and just past it.
export const sill = (g, o, kind) => carpet(g, [[o.a, -.101], [o.b, -.101], [o.b, .002], [o.a, .002]], (x, y) => [x, y, .004], {seam: o.a, kind});
export const lining = (g, o, k, y0 = -.10, y1 = 0) => { g.mat(k.wood); g.quad([o.a, y0, 0], [0, y1 - y0, 0], [0, 0, o.hi], {step: .6}); g.quad([o.b, y1, 0], [0, y0 - y1, 0], [0, 0, o.hi], {step: .6}); g.quad([o.a, y0, o.hi], [0, y1 - y0, 0], [o.b - o.a, 0, 0], {step: .6}); g.box([o.a - .0, -.072, 0], [o.a + .012, -.069, o.hi], {}); };
