// Walls of the first-class smoking room: one table of places, and the joinery that is drawn from it.
//
// Read on H1548 and H1549 (Harland & Wolff, Olympic, 1911) with the cameras of ceilings-3, each wall laid
// flat on its own plane. The two cameras stand .09 apart in height by the pattern of the floor, a length
// neither was solved with, so heights are the mean of both: good to .05. Along the walls the readings agree to
// .07. Titanic's own plan gives the block, the bays and the doors (smoking.mjs); no picture of her room is known.
//
// All is drawn in the wall frame of joinery.mjs: x along the wall, which runs to the LEFT of who looks at it,
// y into the room with the face of the panelling at T, z up from the floor.
import {readFileSync} from 'node:fs';
import {place, mix} from './core.mjs';
import {T, CEIL, framed, picture} from './joinery.mjs';
import {hang, roundel} from './pictures.mjs';
import {SIZE as CARVED} from './props/smoking-carving.mjs';

const SHEET = JSON.parse(readFileSync(new URL('../textures/smoke_walls.json', import.meta.url), 'utf8')), AT = SHEET.at;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

// --- the table -------------------------------------------------------------------
// Of the block: distances from the middle of a face. Both faces are laid out alike, a great window between
// two inlaid panels between two figure windows, with a column at each division.
export const BLOCK_FACE = {columns: [-2.86, -1.72, -.99, .99, 1.72, 2.86], figures: [-2.29, 2.29], panels: [-1.355, 1.355], great: 0};
export const PLACES = {
  // Middle of the layout on the sides, metres from the after perpendicular, and door of the lavatory (NARA plan).
  side: {mid: 79.12, door: 83.09, status: 'sister'}, after: {mid: 0, status: 'sister'},
  screen: {end: 6.17, half: .13, status: 'sister', why: 'H1548 6.125, H1549 6.16, Fig. 83 6.17'},
  lunettes: {w: 1.04, h: .32, pitch: 1.43, n: 4, status: 'sister', why: 'H1549 shows three in the port bay and their pitch; the fourth, and the starboard side, are inferred'},
  lamps: {behind: .36},
};
// Windows cut in the walls of the block: half width, foot, head. The arch is drawn on by the joinery.
export const FIGURE = {half: .415, lo: 1.44, spring: 2.85, r: .37, hi: 3.22}, GREAT = {half: .90, lo: 1.40, spring: 2.77, hi: 3.10, r: (.9 ** 2 + .33 ** 2) / .66};
export const Z = {foot: .23, rail: [.93, 1.02], band: [1.09, 1.26], shelf: [1.32, 1.38], neck: 1.83, cap: 2.70, eaves: [2.91, 3.03], frieze: [3.055, 3.27], crown: 3.30, dado: .95};
// Holes for ship.panel along a face whose middle lies `mid` from its beginning.
export const blockOpenings = mid => [...BLOCK_FACE.figures.map(c => ({a: mid + c - FIGURE.half, b: mid + c + FIGURE.half, lo: FIGURE.lo, hi: FIGURE.hi})), {a: mid - GREAT.half, b: mid + GREAT.half, lo: GREAT.lo, hi: GREAT.hi}];
// Lamps behind the glass, as [along from the middle, up]. Two to a figure window, four to a great one: inferred.
export const lampsBehind = [...BLOCK_FACE.figures.flatMap(c => [[c, 1.80], [c, 2.62]]), [-.45, 1.85], [.45, 1.85], [-.45, 2.6], [.45, 2.6]];

// --- pieces off the sheets -----------------------------------------------------
// One piece of a sheet on the wall. `cut` takes a part of it, `turn` mirrors it from side to side.
export function lay(g, name, x0, z0, x1, z1, y, {mat = 'smokeInlay', cut = [0, 0, 1, 1], turn = false, step = .45} = {}) {
  const {u, v} = AT[name], w = x1 - x0, h = z1 - z0;
  g.mat(mat);
  g.quad([x1, y, z0], [-w, 0, 0], [0, 0, h], {step, uv: (s, t) => { const k = mix(cut[0], cut[2], turn ? 1 - s / w : s / w); return [mix(u[0], u[1], k), mix(v[0], v[1], mix(cut[1], cut[3], t / h))]; }});
}
// A running pattern: whole lengths and the rest of one.
function run(g, name, a, b, z0, z1, y, {long, mat = 'smokeInlay'} = {}) {
  const w = long ?? AT[name].w * (z1 - z0) / AT[name].h;
  for (let x = b; x > a + .01; x -= w) { const e = Math.max(a, x - w); lay(g, name, e, z0, x, z1, y, {mat, cut: [0, 0, (x - e) / w, 1], step: .9}); }
}
// One piece of the carving of this room (props/smoking-carving.mjs), its middle at x, z on a face `out` before the
// panelling. `size` stretches it to that breadth and height; depth goes with the lesser of the two.
export function carve(g, piece, x, z, {size, out = 0, turned = false, y = T} = {}) {
  if (!g.props) return;
  const [w, h] = CARVED[piece], a = size ? size[0] / w : 1, b = size ? size[1] / h : 1;
  g.put('prop/smoking-carving', x, y + out, z, Math.PI / 2, {with: {piece, ...(turned && {turned})}, scale: [Math.min(1, a, b), a, b]});
}
export const capitalFace = (g, x, y, z0, z1, w) => carve(g, 'capital', x, (z0 + z1) / 2, {y, size: [w + .045, z1 - z0 + .006]});
// Flat shape with any outline that has no holes, facing the room.
const flat = (g, ring, y, opt = {}) => g.fill(ring.map(p => [-p[0], p[1]]), ([u, v]) => [-u, y, v], {uv: ([u, v]) => [u, v], step: .5, ...opt});
const across = (g, outline, a, b, y = T) => g.mould(outline, [[b, y, 0], [a, y, 0]], {step: .7});

// --- profiles, as [out, up] -----------------------------------------------------------
export const FOOT = [[.034, 0], [.034, .06], [.026, .072], [.026, .205], [.018, .222], [0, .23]];
export const RAIL = [[0, .91], [.018, .915], [.03, .94], [.055, .95], [.06, .975], [.048, .985], [.012, .99], [0, 1.0]];
const SHELF = [[0, 1.27], [.02, 1.275], [.035, 1.30], [.085, 1.32], [.095, 1.33], [.095, 1.365], [.08, 1.375], [0, 1.38]];
const EAVES = [[0, 2.895], [.02, 2.90], [.035, 2.925], [.075, 2.93], [.075, 2.992], [.10, 3.0], [.115, 3.02], [.115, 3.035], [0, 3.045]];
export const CROWN = [[0, 3.285], [.022, 3.29], [.03, 3.31], [.05, 3.32], [.052, 3.35], [.10, 3.372], [.12, 3.395], [.125, 3.42], [.165, 3.455], [.19, 3.49], [.20, CEIL]];

// Engaged column of the block, H1548: base, plain reeds to a carved band, flutes over it, leafed capital.
function column(g, x) {
  const y = T + .075, r = .062, n = 28, ring = (z, a, b = a) => Array.from({length: n}, (_, j) => { const t = j / n * 2 * Math.PI, q = j % 2 ? b : a; return [x + q * Math.cos(t), y + q * Math.sin(t), z]; });
  g.mat('mahogany');
  g.box([x - .092, T, Z.shelf[1]], [x + .092, T + .165, Z.shelf[1] + .03], {bevel: .004});
  g.at(place(x, y, 0), () => g.turn([[.086, 1.41], [.09, 1.425], [.078, 1.44], [.07, 1.445], [.076, 1.46], [r, 1.475]], 16));
  g.loft([ring(1.475, r, .056), ring(Z.neck - .01, r, .056)], {closeU: true});
  g.at(place(x, y, 0), () => { g.turn([[r, Z.neck - .012], [.071, Z.neck - .008], [.071, Z.neck + .004]], 16); g.mat('carved'); g.turn([[.066, Z.neck + .004], [.066, Z.neck + .082]], 16); g.mat('mahogany'); g.turn([[.071, Z.neck + .082], [.071, Z.neck + .094], [r, Z.neck + .1]], 16); });
  g.loft([ring(Z.neck + .1, .06, .050), ring(Z.cap - .02, .055, .046)], {closeU: true});
  capital(g, x, y, .055, Z.cap - .02, Z.eaves[0], 1);
}
// Leaves in two rows and a scroll at each corner under a square top.
function capital(g, x, y, r, z0, z1, k) {
  const H = z1 - z0;
  g.at(place(x, y, z0), () => {
    g.mat('carved');
    g.turn([[r * 1.12, 0], [r * 1.18, .012], [r * 1.02, .02], [r * 1.06, H * .5], [r * 1.35, H - .035]], 12);
    g.mat('mahogany');
    for (const [m, z, up, out] of [[8, .02, H * .42, .020], [8, H * .3, H * .42, .028]]) for (let i = 0; i < m; i++) g.at(place(0, 0, z, (i + (z > .03 ? .5 : 0)) / m * 2 * Math.PI), () => g.loft(range(0, 1, 3).map(t => { const w = .021 * k * Math.sin((.25 + .7 * t) * Math.PI), o = r * 1.06 + .004 + out * t ** 2.4; return [[o, w, up * t], [o + .005, 0, up * t], [o, -w, up * t]].reverse(); })));
    for (let i = 0; i < 4; i++) g.at(place(0, 0, H - .055, Math.PI / 4 + i * Math.PI / 2), () => g.at(place(r * 1.52, 0, 0), () => { const s = range(0, 1, 9).map(t => { const q = Math.PI / 2 - t * 8, a = .024 * k * (1 - .7 * t); return [a * Math.cos(q), 0, a * Math.sin(q)]; }); g.tube(s, .008 * k, 5); }));
    g.box([-r * 1.62, -r * 1.36, H - .025], [r * 1.62, r * 1.62, H], {bevel: .003});
  });
}
// Scrolled console under a column: a shell on its head, ribs below.
function console_(g, x) {
  const S = range(0, 1, 9).map(t => [.135 * (1 - t) ** .55 * (1 - .22 * Math.sin(t * 6)) + .034, -.235 * t]);
  g.at(place(x, T, 1.315), () => {
    g.mat('mahogany');
    g.loft(S.map(([o, v]) => [[.072, 0, v], [.072, o * .82, v], [.045, o, v], [.015, o * .92, v], [-.015, o * .92, v], [-.045, o, v], [-.072, o * .82, v], [-.072, 0, v]]).reverse(), {creaseCol: [1, 2, 3, 4, 5, 6]});
    g.mat('carved');
    g.at(place(0, .115, -.05), () => g.turn([[0, -.036], [.036, -.03], [.052, 0], [.036, .03], [0, .036]], 10));
  });
}
// Points of an arch from the left of who looks to his right: the way mould() and loft() want them.
const arc = (c, z, r, half, n) => { const a = Math.asin(Math.min(1, half / r)); return range(-a, a, n).map(t => q => [c - (r + q) * Math.sin(t), z + (r + q) * Math.cos(t)]); };
// Moulded arch with its blocks of light and dark wood and a carved keystone.
function archivolt(g, c, z, r, half, n) {
  const A = arc(c, z, r, half, n), long = 2 * Math.asin(Math.min(1, half / r)) * (r + .06), P = [[-.004, -.05], [-.004, .035], [.012, .05], [.022, .068], [.095, .068], [.105, .085], [.125, .09], [.15, .118], [.172, .12], [.178, .10], [.178, 0]];
  const {u, v} = AT.dentil, m = Math.max(1, Math.round(long / 1.104 * 1.0));
  g.mat('mahogany');
  // The grain runs round with the arch, not across it.
  for (let i = 1, w = 0; i < P.length; i++) { const [[a, d], [b, e]] = [P[i - 1], P[i]], w0 = w, w1 = w += Math.hypot(b - a, e - d); g.loft([A.map(f => { const p = f(a); return [p[0], T + d, p[1]]; }), A.map(f => { const p = f(b); return [p[0], T + e, p[1]]; })], {uv: (k, j) => [k ? w1 : w0, long * j / (A.length - 1)]}); }
  g.mat('smokeInlay');
  const blocks = Math.round(long / .088), per = blocks / 12;
  // The strip has twelve blocks; a long arch uses it again.
  for (let k = 0; k < Math.ceil(per - 1e-6); k++) {
    const a = k / per, b = Math.min(1, (k + 1) / per), sect = range(a, b, Math.max(4, Math.round(n * (b - a)))), at = (t, q) => { const s = Math.asin(Math.min(1, half / r)) * (2 * t - 1), p = [c - (r + q) * Math.sin(s), z + (r + q) * Math.cos(s)]; return [p[0], T + .070, p[1]]; };
    g.loft([sect.map(t => at(t, .030)), sect.map(t => at(t, .088))], {uv: (i, j) => [mix(u[0], u[1], (sect[j] - a) * per), v[i]]});
  }
  const top = z + r;
  g.mat('mahogany'); g.loft([[.032, .055, -.02], [.045, .13, .06], [.052, .15, .15], [.058, .15, .19]].map(([w, o, h]) => [[c + w, T, top + h], [c + w, T + o, top + h], [c - w, T + o, top + h], [c - w, T, top + h]]), {creaseCol: [1, 2]});
  g.mat('carved'); g.at(place(c, T + .13, top + .10), () => g.turn([[0, -.05], [.03, -.03], [.036, .01], [.02, .05], [0, .06]], 8));
}
// The two corners of wood beside an arch, down to where its sides are straight, and what the hole lacks of an arch.
function spandrels(g, c, z, r, half, spring, hi) {
  g.mat('mahogany');
  const n = 10, q = Math.asin(Math.min(1, half / r));
  for (const e of [-1, 1]) { const line = range(q, 0, n).map(t => [c + e * r * Math.sin(t), z + r * Math.cos(t)]); flat(g, e > 0 ? [[c + half, hi], ...[...line].reverse()] : [[c - half, hi], ...line.slice().reverse()], T, {step: 1}); }
}

function figureWindow(g, c, picture_) {
  const {half, lo, spring, r, hi} = FIGURE, y = T - .032, w = 2 * half, top = lo + 1.38;
  // The leaded border and amber rim off the sheet of the walls, in four strips, and within them the painted
  // picture, .474 by 1.064 (pictures.mjs).
  const [p0, q0, p1, q1] = [178 / 830, 158 / 1380, 652 / 830, 1222 / 1380], B = [c + half - p0 * w, c + half - p1 * w, lo + q0 * 1.38, lo + q1 * 1.38];
  for (const [a, b, d, e] of [[0, 0, 1, q0], [0, q1, 1, 1], [0, q0, p0, q1], [p1, q0, 1, q1]]) lay(g, 'dancer', c + half - d * w, lo + b * 1.38, c + half - a * w, lo + e * 1.38, y, {mat: 'smokeGlass', cut: [a, b, d, e]});
  hang(g, picture_, [B[0], y, B[2]], [B[1] - B[0], 0, 0], [0, 0, B[3] - B[2]]);
  // Head: half a sheet, and its mirror.
  for (const e of [0, 1]) g.mat('smokeGlass'), lay(g, 'fan', e ? c - r : c, spring, e ? c : c + r, hi, y, {mat: 'smokeGlass', turn: !e});
  spandrels(g, c, spring, r, r, spring, hi); g.mat('mahogany');
  for (const e of [-1, 1]) flat(g, [[c + e * r, spring], [c + e * half, spring], [c + e * half, hi], [c + e * r, hi]], T - .001, {step: 1});
  g.mat('mahoganyDark');
  g.box([c - half, T - .035, top], [c + half, T + .012, spring + .004], {bevel: .004});
  // Dark frame about the picture, held to the outer frame by four short bars.
  const [a, b, d, e] = SHEET.inner, X = [c - half + a * w, c - half + d * w], Y = [lo + b * 1.38, lo + e * 1.38];
  picture(g, X[0], Y[0], X[1], Y[1], y, [[0, 0], [0, .02], [.008, .028], [.02, .024], [.024, 0], [0, 0]]);
  for (const s of [[c - .009, lo, c + .009, Y[0]], [c - .009, Y[1], c + .009, top], [c - half, (lo + top) / 2 - .009, X[0], (lo + top) / 2 + .009], [X[1], (lo + top) / 2 - .009, c + half, (lo + top) / 2 + .009]]) g.box([s[0], y, s[1]], [s[2], y + .022, s[3]], {bevel: .003});
  sides(g, c, half, lo, spring);
  archivolt(g, c, spring, r, r, 14);
}
// Frame up the sides and along the foot of an opening.
function sides(g, c, half, lo, spring) {
  g.mat('mahogany');
  g.mould([[.05, 0], [.045, .01], [.03, .026], [.012, .03], [-.006, .02], [-.006, -.034]], [[c - half, T, spring], [c - half, T, lo], [c + half, T, lo], [c + half, T, spring]].reverse(), {up: [0, 1, 0], step: .7});
}
function greatWindow(g, c, which) {
  const {half, lo, spring, r, hi} = GREAT, y = T - .032, z = hi - r;
  lay(g, 'ship' + which, c - half, lo, c + half, hi, y, {mat: 'smokeGlass'});
  spandrels(g, c, z, r, half, spring, hi);
  // The round frame, .55 from middle to line, and four bars from it to the sides (H1549).
  const m = lo + 880 / 1700 * (hi - lo), R = .5475;
  roundel(g, 'ship' + which, range(0, 2 * Math.PI, 44).slice(0, -1).map(q => [c + (R - .006) * Math.cos(q), m + (R - .006) * Math.sin(q)]), y + .004, {flip: false, step: .25});
  g.mat('mahoganyDark');
  g.tube(range(0, 2 * Math.PI, 44).map(q => [c + R * Math.cos(q), y + .008, m + R * Math.sin(q)]), .019, 6);
  for (const s of [[c - .011, lo, c + .011, m - R], [c - .011, m + R, c + .011, hi - .02], [c - half, m - .011, c - R, m + .011], [c + R, m - .011, c + half, m + .011]]) g.box([s[0], y, s[1]], [s[2], y + .026, s[3]], {bevel: .003});
  sides(g, c, half, lo, spring);
  archivolt(g, c, z, r, half, 20);
}
// Inlaid panel between two columns, under a low arch of dark wood.
function inlaid(g, c) {
  const h = .215, lo = 1.45, hi = 2.86, spring = 2.70;
  lay(g, 'narrow', c - h, lo, c + h, hi, T + .003);
  g.mat('mahogany');
  const A = range(-1, 1, 12).map(t => [c - h * Math.sin(t * Math.PI / 2), spring + (hi - spring) * Math.cos(t * Math.PI / 2)]), P = [[c - h, T, lo], ...A.map(p => [p[0], T, p[1]]).reverse(), [c + h, T, lo]];
  for (const e of [-1, 1]) { const q = A.filter(p => (p[0] - c) * e >= -1e-6), side = e > 0 ? [...q] : [...q].reverse(); flat(g, [[c + e * h, hi + .002], ...side], T + .006, {step: 1}); }
  g.mould([[.034, 0], [.026, .014], [.010, .020], [0, .012], [0, 0]], P, {closed: true, up: [0, 1, 0], step: .7});
}

// One face of the block. `mid` is where the middle of the layout lies, `pictures` the two figure windows from
// x low to x high, `great` which ship, `a` and `b` the reach of the face for all that runs along it.
export function blockFace(g, mid, {pictures, great, a, b}) {
  const F = BLOCK_FACE, at = v => mid + v;
  F.figures.forEach((v, i) => figureWindow(g, at(v), pictures[i]));
  greatWindow(g, at(F.great), great);
  for (const v of F.panels) inlaid(g, at(v));
  for (const v of F.columns) { column(g, at(v)); console_(g, at(v)); g.mat('mahogany'); g.box([at(v) - .105, T, 1.318], [at(v) + .105, T + .178, 1.379], {bevel: .008}); }
  // Carved band between the consoles, each piece in its frame.
  const C = F.columns; for (let i = 1; i < C.length; i++) {
    const p = at(C[i - 1]) + .10, q = at(C[i]) - .10, w = q - p, parts = w > 1.4 ? 2 : 1;
    for (let k = 0; k < parts; k++) carve(g, w < .7 ? 'bandShort' : 'bandLong', mix(p + .022, q - .022, (k + .5) / parts), (Z.band[0] + Z.band[1]) / 2, {size: [(w - .044) / parts, Z.band[1] - Z.band[0] - .042]});
    g.mat('mahogany'); picture(g, p, Z.band[0], q, Z.band[1], T, [[0, 0], [0, .014], [.008, .018], [.018, .008], [.02, 0], [0, 0]]);
    framed(g, at(C[i - 1]) + .10, .33, at(C[i]) - .10, .83, T, {field: 'mahogany', inlay: false});
  }
  // Eaves with their blocks, between the arches; the pearl frieze over them.
  const arch = [[at(F.figures[0]) - .5, at(F.figures[0]) + .5], [mid - .98, mid + .98], [at(F.figures[1]) - .5, at(F.figures[1]) + .5]], ends = [a, ...arch.flat(), b];
  for (let i = 0; i < ends.length; i += 2) if (ends[i + 1] - ends[i] > .03) { g.mat('mahogany'); across(g, EAVES, ends[i], ends[i + 1]); run(g, 'dentil', ends[i], ends[i + 1], 2.932, 2.990, T + .077, {long: 1.056}); }
  const open = [[a, at(F.figures[0]) - .33], [at(F.figures[0]) + .33, mid - .60], [mid + .60, at(F.figures[1]) - .33], [at(F.figures[1]) + .33, b]];
  for (const [p, q] of open) if (q - p > .05) { run(g, 'frieze', p, q, Z.frieze[0], Z.frieze[1], T + .004); run(g, 'dentilSmall', p, q, 3.046, 3.068, T + .010, {long: .75}); }
}
// The narrow inlaid strip up a corner post.
export const cornerStrip = (g, x) => { lay(g, 'edge', x - .029, 1.44, x + .029, 2.74, T + .003); g.mat('mahogany'); for (const e of [-1, 1]) g.box([x + e * .040 - .008, T, 1.42], [x + e * .040 + .008, T + .012, 2.76], {bevel: .003}); };
// Pierced brass along the foot, before the heating pipes that lie behind it.
export const grilles = (g, a, b, y = T + .0275) => run(g, 'grille', a, b, .078, .202, y, {long: .425, mat: 'smokeGrille'});

// --- the other walls ------------------------------------------------------------------
const gaps = (a, b, holes) => { const out = []; let p = a; for (const h of [...holes].sort((m, n) => m.a - n.a)) { if (h.a - p > .02) out.push([p, h.a]); p = Math.max(p, h.b); } if (b - p > .02) out.push([p, b]); return out; };
const BEAD = [[0, 0], [0, .010], [.008, .016], [.018, .010], [.022, 0], [0, 0]];
// Pearl strip in its sunk frame.
export function strip(g, x, z0, z1, w = .165) { lay(g, 'strip', x - w / 2, z0, x + w / 2, z1, T + .007, {step: .45}); g.mat('mahogany'); picture(g, x - w / 2 - .02, z0 - .02, x + w / 2 + .02, z1 + .02, T, BEAD); }
// Panelling from floor to ceiling, after the after wall in H1548: foot, dado, rail, a pearl strip at either end
// of each length, broad panels between, over them shells and a pearl frieze, and the crown. `top` ends it lower,
// under the ceiling of a bay, without frieze.
export function dress(g, a, b, {holes = [], top, brackets = []} = {}) {
  const low = top !== undefined, head = low ? top - .26 : 2.84;
  for (const [p, q] of gaps(a, b, holes.filter(h => h.lo < .9))) {
    g.mat('mahogany'); across(g, FOOT, p, q); across(g, RAIL, p, q);
    const n = Math.max(1, Math.round((q - p) / .86)); for (let i = 0; i < n; i++) framed(g, mix(p, q, i / n) + .07, .32, mix(p, q, (i + 1) / n) - .07, .81, T, {field: 'mahogany', inlay: false});
  }
  for (const [p, q] of gaps(a, b, holes)) {
    const w = q - p, z0 = 1.05, s = .165;
    if (w < .24) continue;
    if (w < .74) { strip(g, (p + q) / 2, z0, head); if (!low) shell(g, (p + q) / 2); continue; }
    const e = .135; strip(g, p + e, z0, head); strip(g, q - e, z0, head);
    const l = p + e + s / 2 + .10, r = q - e - s / 2 - .10, n = Math.max(1, Math.round((r - l) / .95));
    for (let i = 0; i < n; i++) {
      const u = mix(l, r, i / n) + (i ? .04 : 0), v = mix(l, r, (i + 1) / n) - (i < n - 1 ? .04 : 0);
      g.mat('mahogany'); picture(g, u, z0, v, head, T, [[0, 0], [0, .02], [.02, .03], [.05, .018], [.07, .016], [.085, 0], [0, 0]]);
      framed(g, u + .115, z0 + .115, v - .115, head - .115, T, {field: 'mahogany', inlay: false});
      if (!low) friezePanel(g, u, v);
    }
    if (!low) { shell(g, p + e); shell(g, q - e); }
  }
  // Over doors and windows.
  for (const h of holes) { const hi = low ? top - .12 : 2.84; if (hi - h.hi > .3) framed(g, h.a + .07, h.hi + .15, h.b - .07, hi - .05, T, {field: 'mahogany', inlay: false}); if (!low) friezePanel(g, h.a + .02, h.b - .02); if (h.lo > .9 && h.lo - 1.02 > .05) continue; }
  g.mat('mahogany');
  if (low) across(g, [[0, -.13], [.016, -.125], [.022, -.09], [.05, -.05], [.075, 0]].map(([o, u]) => [o, u + top]), a, b); else across(g, CROWN, a, b);
}
export const shell = (g, x) => { lay(g, 'shell', x - .083, Z.frieze[0], x + .083, Z.frieze[1] - .02, T + .002); g.mat('mahogany'); picture(g, x - .105, Z.frieze[0] - .02, x + .105, Z.frieze[1], T, BEAD); };
export function friezePanel(g, a, b) {
  if (b - a < .25) return;
  const w = Math.min(b - a - .08, 1.42), c = (a + b) / 2, k = w / 1.42;
  // The long scroll whole where it fits, else its middle: shield and a rosette a side.
  if (k > .8) lay(g, 'crest', c - w / 2, Z.frieze[0], c + w / 2, Z.frieze[1] - .015, T + .002); else { const m = Math.min(1, w / 1.42 / .85); lay(g, 'crest', c - w / 2, Z.frieze[0], c + w / 2, Z.frieze[1] - .015, T + .002, {cut: [.5 - m / 2, 0, .5 + m / 2, 1]}); }
  g.mat('mahogany'); picture(g, a, Z.frieze[0] - .025, b, Z.frieze[1] + .005, T, BEAD);
}

// One side of a screen, H1549: at its free end a pearl strip, then an arched mirror in an eared frame between
// two falls of carved fruit, with fruit hung over its head. `end` is the free end, `wall` the other, both along x.
// Hers is .3 longer and has a second strip next to the wall; our wall stands nearer (smoke-walls-2 on the board).
export function screenFace(g, end, wall) {
  const k = Math.sign(wall - end), X = v => end + k * v, span = (u, v) => [Math.min(X(u), X(v)), Math.max(X(u), X(v))], c = X(1.21), h = .40, lo = 1.12, spring = 2.19, W = .74;
  const [p, q] = span(0, Math.abs(wall - end));
  strip(g, X(.215), 1.05, 2.85); shell(g, X(.215));
  const f = span(.43, 1.99); friezePanel(g, ...f);
  g.mat('mahogany'); picture(g, f[0], 1.02, f[1], 2.90, T, BEAD);
  // Glass.
  const top = range(0, Math.PI, 20).map(t => [c + h * Math.cos(t), spring + h * Math.sin(t)]), glass = [[c - h, lo], [c + h, lo], ...top];
  g.mat('mirror'); flat(g, glass, T + .012, {step: .4});
  g.mat('mahogany');
  const line = [[c - h, T, lo], ...[...top].reverse().map(([x, z]) => [x, T, z]), [c + h, T, lo]];
  const MIRROR = [[-.004, 0], [-.004, .024], [.008, .034], [.024, .028], [.036, .034], [.10, .026], [.112, .018], [.112, 0]];
  arcMould(g, line, MIRROR); g.box([c - h - .11, T, lo - .085], [c + h + .11, T + .03, lo], {bevel: .01});
  // Eared outer frame: upright, an ear, a hollow quarter, and a low arch over the middle.
  const half = [[.565, 1.03], [.565, 2.28], [.595, 2.28], [.595, 2.46], ...range(0, 1, 5).map(t => [.535 - .185 * Math.sin(t * Math.PI / 2), 2.665 - .185 * Math.cos(t * Math.PI / 2) + .0]), ...range(0, 1, 5).slice(1).map(t => [.35 * (1 - t), 2.665 + .13 * Math.sin(t * Math.PI / 2)])];
  const outer = [...half.map(([o, z]) => [c - o, T, z]), ...[...half].slice(0, -1).reverse().map(([o, z]) => [c + o, T, z])];
  arcMould(g, outer, [[-.03, 0], [-.026, .026], [-.008, .038], [.006, .034], [.016, .02], [.02, 0]]);
  // The falls, H1548 and H1549: three bunches, a bow with a pendant between each two, and one at the head.
  for (const e of [-1, 1]) {
    const x = c + e * (W - .035);
    for (let i = 0; i < 3; i++) carve(g, 'bunch', x, 2.555 - i * .385, {size: [.185, .275], turned: (i === 1) !== (e < 0)});
    for (let i = 0; i < 2; i++) carve(g, 'bow', x, 2.345 - i * .385, {size: [.125, .165]});
    carve(g, 'bow', x, 2.735, {size: [.125, .15]});
  }
  // Keystone and two hangs of fruit, .05 proud.
  g.mat('mahogany'); g.loft([[.05, .05, 2.62], [.06, .085, 2.70], [.07, .09, 2.83], [.07, .06, 2.86]].map(([w, o, z]) => [[c + w, T, z], [c + w, T + o, z], [c - w, T + o, z], [c - w, T, z]]), {creaseCol: [1, 2]});
  // Three garlands, as on the surround that survives: the middle one hangs before the arch.
  for (const e of [-1, 1]) { carve(g, 'garland', c + e * .445, 2.725, {size: [.45, .158], out: .012, turned: e < 0}); carve(g, 'bow', c + e * .225, 2.77, {size: [.10, .11], out: .034}); }
  carve(g, 'garland', c, 2.715, {size: [.45, .158], out: .040});
  // Foot of the wall behind the writing table.
  g.mat('mahogany');
  for (const [u, v] of [[.12, .33], [.43, 1.99]]) framed(g, ...((s => [s[0], .32, s[1], .81])(span(u, v))), T, {field: 'mahogany', inlay: false});
  return [p, q];
}
// A moulding along a line on the wall, drawn from low x to high over the top. `o` runs away from what it frames.
// The outline is written from within outward; mould() wants an open one the other way.
const arcMould = (g, line, outline) => g.mould([...outline].reverse(), line, {up: [0, 1, 0], step: .7});

// The square pillar on its pedestal, H1549 on its own plane: shaft .195, pedestal .31, capital .23 high.
export function pillar(g, deep) {
  const h = .0975, P = .155;
  g.mat('mahogany');
  g.turn([[P + .018, 0], [P + .018, .15], [P, .175], [P, .83], [P + .012, .845], [P + .045, .875], [P + .05, .90], [P + .03, .905], [h + .045, .905], [h + .045, .94], [h + .02, .955], [h + .026, .985], [h, 1.01]], 4, {square: true});
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => framed(g, -.095, .24, .095, .77, P, {field: 'mahogany', inlay: false}));
  // Six reeds to a face.
  const face = range(0, 1, 24).slice(0, -1).map((t, i) => [mix(h - .008, -h + .008, t), h - (i % 4 === 2 ? 0 : i % 2 ? .003 : .010)]), ring = z => [0, 1, 2, 3].flatMap(k => { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); return [[h - .004, h - .004], ...face.slice(1)].map(([x, y]) => [x * c - y * s, x * s + y * c, z]); });
  g.loft([ring(1.01), ring(2.62)], {closeU: true});
  g.turn([[h + .012, 2.615], [h + .012, 2.64], [h, 2.645], [h, 2.76], [h + .02, 2.80]], 4, {square: true});
  // Leaves, a flower and two scrolls on each face; the scrolls of two faces meet at the corner.
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => carve(g, 'capital', 0, 2.742, {y: h, size: [.254, .206]}));
  g.mat('mahogany');
  g.box([-h - .05, -h - .05, 2.835], [h + .05, h + .05, 2.865], {bevel: .006});
  // Block over it that spreads to the case of the girder; a pearl shell on the two sides that look across.
  const u = CEIL - deep; g.loft(range(0, 1, 5).map(t => { const r = h + .005 + .045 * t ** 2.4, z = mix(2.865, u - .025, t); return [[r, r, z], [-r, r, z], [-r, -r, z], [r, -r, z]]; }), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  g.box([-h - .062, -h - .062, u - .03], [h + .062, h + .062, u + .004], {bevel: .006});
  for (const k of [0, 2]) g.at(place(0, 0, 0, k * Math.PI / 2), () => { const {u: U, v: V} = AT.shell; g.mat('smokeInlay'); g.quad([.078, h + .012, 2.90], [-.156, 0, 0], [0, .022, u - 3.12 + .17], {uv: (s, t) => [mix(U[0], U[1], s / .156), mix(V[0], V[1], Math.min(1, t / Math.hypot(.022, u - 2.95)))]}); });
}
// Half of a light over a bay, and its mirror, in a moulded frame.
export function lunette(g, c, z0, {w, h} = PLACES.lunettes) {
  const y = T + .03, {u, v} = AT.lunette, n = 12;
  for (const e of [-1, 1]) {
    const ring = [[c, z0], ...range(0, Math.PI / 2, n).map(q => [c + e * w / 2 * Math.cos(q), z0 + h * Math.sin(q)])];
    g.mat('smokeDay'); flat(g, ring, y, {step: .3, uv: ([a, b]) => [mix(u[0], u[1], Math.min(1, Math.abs(-a - c) / (w / 2))), mix(v[0], v[1], Math.min(1, (b - z0) / h))]});
  }
  g.mat('mahoganyDark');
  const line = range(Math.PI, 0, 24).map(q => [c + w / 2 * Math.cos(q), y, z0 + h * Math.sin(q)]);
  arcMould(g, line, [[0, -.03], [0, .02], [.012, .034], [.03, .03], [.045, .012], [.048, -.03]]);
  g.box([c - w / 2 - .055, T, z0 - .045], [c + w / 2 + .055, y + .045, z0], {bevel: .008});
}
// One leaded light of a bay window: the upper pane and the lower one, `t` the height of the bar between.
export function bayLight(g, a, b, z0, t, z1, y) { lay(g, 'bayLow', a, z0, b, t, y, {mat: 'smokeDay'}); lay(g, 'bayTop', a, t, b, z1, y, {mat: 'smokeDay'}); }
