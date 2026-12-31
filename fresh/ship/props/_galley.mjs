// What the plant of the galleys and pantries has in common: doors, handles, cocks, rails, pots.
// Wilson & Co. of Liverpool built that plant for both ships (Shipbuilder 1911, p. 101); how
// their work looked is taken from Harland & Wolff's and Bedford Lemere's pictures of other
// ships fitted by them. crew/props/galley-plant.md.
//
// Axes of every thing here: x out of the front, y to the right, z up; origin on the floor under
// the middle of its foot. A long thing is long in y.
import {place} from '../core.mjs';
import {range, both} from '../trades/lower-kit.mjs';
export {place, range, both};

export const IRON = 'store/iron-blackleaded', STEEL = 'store/steel-turned', SHEET = 'store/steel-sheet', COPPER = 'store/copper-polished', DULL = 'store/copper-dull', BRASS = 'store/brass-polished', GUN = 'store/gunmetal', TIN = 'store/tin', ZINC = 'store/zinc', GALV = 'store/galvanised', LEAD = 'store/lead',
  WOOD = 'store/teak-dark', TEAK = 'store/teak-worn', TOP = 'store/pine-scrubbed', WHITE = 'store/gloss-white', CAST = 'store/gloss-white-cast', PLATE = 'store/silver-plate', CHINA = 'store/china', EARTH = 'store/earthenware', CLOTH = 'store/linen-white', BRICK = 'store/cement', TILE = 'store/tile-white', LAG = 'store/canvas-painted', GLASS = 'store/glass-blown', FIRE = 'store/fire-dull', GREY = 'store/engine-bed-paint' /* dark grey-green over castings; inferred. The paler grey-paint-cast looked like plaster in the light rooms */, BLACK = 'store/void', RUBBER = 'store/rubber-black', MARBLE = 'store/marble-white', JAPAN = 'store/iron-japanned', PLANISHED = 'store/planished-sheet';

export const WILSON = {status: 'similar', ship: 'Aquitania', evidence: 'RMG 20570 and 20651, galleys of Aquitania, 1914, by Henry Wilson & Co. of Liverpool, who made all cooking plant of Olympic and Titanic (Shipbuilder 1911, p. 101 and 102)'};
export const CASTLE = {status: 'similar', ship: 'Balmoral Castle', evidence: 'RMG 20344, galley of Balmoral Castle, 1910; Shipbuilder 1911, p. 101, for the list of the plant'};
export const EMPRESS = {status: 'similar', ship: 'Empress of Asia', evidence: 'RMG 20455, galley of Empress of Asia, 1913, by Henry Wilson & Co.; Shipbuilder 1911, p. 101'};
export const PANTRY = {status: 'sister', ship: 'Olympic', evidence: 'Historic England BL24990/038, a pantry of Olympic, 1920 to 1921'};
export const guess = evidence => ({evidence, status: 'inferred', ship: 'Titanic'});

// A thing of this family. `body(g, o, n)`: n is 1, or 2 seen from close by. `far(g, o)`.
export const thing = ({body, far, away = 7, close = 1.3, least = 60, options, ...d}) => ({
  mount: 'floor', wear: 3, ...d, options: {form: 'plain', ...options},
  forms: {near: {with: {form: 'near'}, at: close, budget: Math.round(d.budget * 2.6)}, far: {with: {form: 'far'}, at: Math.round(away * 22) / 10, budget: least}}, // seen across a pantry of twelve metres the plain blocks showed
  draw(g, p) { g.step = 9; const o = p.with; if (o.form === 'far') far(g, o, p); else body(g, o, o.form === 'near' ? 2 : 1, p); },
});

export const bx = (g, x0, y0, z0, x1, y1, z1, bevel = 0, skip = '-z', grain) => g.box([x0, y0, z0], [x1, y1, z1], {bevel, skip, ...grain !== undefined && {grain}});
export const lathe = (g, x, y, z, prof, n = 12, opt) => g.at(place(x, y, z), () => g.turn(prof, n, opt));
// Turned about an axis along +x, or along +y.
export const lying = (g, x, y, z, prof, n = 8) => g.at(place(x, y, z, 0, {tilt: Math.PI / 2}), () => g.turn(prof, n));
export const across = (g, x, y, z, prof, n = 8) => g.at(place(x, y, z, Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn(prof, n));
export const bar = (g, pts, r = .012, n = 6) => g.tube(pts, r, n, {caps: true});
export const turned = (g, turn, f) => g.at(place(0, 0, 0, turn), f);
const TAU = Math.PI * 2;

// --- ironmongery ----------------------------------------------------------------
// A bow handle standing up or lying, on a face that looks along +x.
export function pull(g, x, y, z, l = .12, n = 1, {flat = false, out = .035, r = .006, mat = STEEL} = {}) {
  g.mat(mat); const P = (u, o) => flat ? [x + o, y + u, z] : [x + o, y, z + u];
  g.tube(n > 1 ? [P(-l / 2, 0), P(-l / 2, out * .7), P(-l / 2 * .8, out), P(l / 2 * .8, out), P(l / 2, out * .7), P(l / 2, 0)] : [P(-l / 2, 0), P(-l / 2, out), P(l / 2, out), P(l / 2, 0)], r, n > 1 ? 7 : 4);
}
// Cup handle of a drawer, open below.
export function cup(g, x, y, z, w = .085, n = 1, mat = GUN) {
  g.mat(mat); const k = n > 1 ? 8 : 4, h = .034, o = .026;
  g.loft(range(0, 1, n > 1 ? 4 : 2).map(t => { const a = t * Math.PI / 2; return range(-1, 1, k).map(s => { const b = Math.sqrt(Math.max(0, 1 - s * s)); return [x + o * Math.sin(a) * (.25 + .75 * b) + .001, y + s * w / 2 * (1 - .25 * (1 - Math.sin(a))), z + h * Math.cos(a) * (.3 + .7 * b) - h * .4]; }); }), {both: true});
}
export const knob = (g, x, y, z, r = .013, mat = GUN, n = 6) => { g.mat(mat); lying(g, x, y, z, [[r * .8, 0], [r * .45, r * .4], [r * .45, r], [r, r * 1.5], [r * .75, r * 2.2], [.0005, r * 2.35]], n); };
// Framed door on a face that looks along +x: the frame, and a panel let in.
export function door(g, x, y0, z0, y1, z1, {f = .06, t = .018, mat = WOOD, field, n = 1, hinge = 0, metal = GUN} = {}) {
  g.mat(mat); const w = y1 - y0;
  bx(g, x, y0, z0, x + t, y0 + f, z1, .003 * (n - 1), '-x', 2); bx(g, x, y1 - f, z0, x + t, y1, z1, .003 * (n - 1), '-x', 2);
  bx(g, x, y0 + f, z0, x + t, y1 - f, z0 + f, 0, '-x-y+y', 1); bx(g, x, y0 + f, z1 - f, x + t, y1 - f, z1, 0, '-x-y+y', 1);
  if (field) g.mat(field); g.quad([x + t * .35, y0 + f, z0 + f], [0, w - 2 * f, 0], [0, 0, z1 - z0 - 2 * f], {uv: (s, u) => [s, u]});
  if (n > 1) { g.mat(mat); g.mould([[0, 0], [0, .008], [-.012, .003], [-.014, 0]], [[x + t * .35, y0 + f, z0 + f], [x + t * .35, y1 - f, z0 + f], [x + t * .35, y1 - f, z1 - f], [x + t * .35, y0 + f, z1 - f]], {closed: true, up: [1, 0, 0]}); }
  if (hinge) { g.mat(metal === GUN && mat === WOOD ? BLACK : metal); for (const z of [z0 + .09, z1 - .09]) bx(g, x + t, hinge < 0 ? y0 - .008 : y1 - .014, z - .024, x + t + .003, hinge < 0 ? y0 + .014 : y1 + .008, z + .024, 0, '-x'); }
}
// Iron oven door with strap hinges and a latch. Hinges on the side of `hinge`.
export function ovenDoor(g, y, z, w, h, n = 1, {hinge = -1, x = 0, mat = IRON, vent = true, bright = STEEL} = {}) {
  g.mat(mat); bx(g, x, y - w / 2, z, x + .026, y + w / 2, z + h, .006, '-x');
  if (n > 1) bx(g, x + .026, y - w / 2 + .06, z + .07, x + .031, y + w / 2 - .06, z + h - .07, .003, '-x');
  g.mat(bright); for (const u of [.2, .8]) { bx(g, x + .026, y + hinge * w / 2 - (hinge > 0 ? w * .62 : 0), z + h * u - .013, x + .034, y + hinge * w / 2 + (hinge > 0 ? 0 : w * .62), z + h * u + .013, .002 * (n - 1), '-x'); if (n > 1) lathe(g, x + .024, y + hinge * (w / 2 + .010), z + h * u - .035, [[.0005, 0], [.012, .002], [.012, .068], [.0005, .07]], 8); }
  const l = y - hinge * (w / 2 - .055); bar(g, [[x + .026, l, z + h * .52], [x + .062, l, z + h * .52]], .008, 5); bar(g, [[x + .062, l, z + h * .52 + .05], [x + .062, l, z + h * .52 - .07]], .009, 4 + n);
  if (vent) { g.mat(BRASS); lying(g, x + (n > 1 ? .031 : .026), y, z + h * .52, [[.045, 0], [.045, .004], [.02, .010], [.0005, .011]], 6 * n); }
}
// Hand wheel valve on a pipe going up; the wheel stands out along +x.
export function valve(g, x, y, z, s = 1, n = 1, mat = GUN) {
  g.mat(mat); g.at(place(x, y, z), () => { g.turn([[.016, -.045], [.026, -.045], [.026, -.034], [.016, -.034], [.022, -.012], [.022, .012], [.016, .034], [.026, .034], [.026, .045], [.016, .045]].map(p => p.map(v => v * s)), 6 + 2 * n); });
  lying(g, x + .015 * s, y, z, [[.017, 0], [.017, .02], [.009, .03], [.006, .062], [.0005, .063]].map(p => p.map(v => v * s)), 5 + n);
  if (n > 1) { const q = range(0, TAU, 10); g.tube(q.map(a => [x + .070 * s, y + .034 * s * Math.cos(a), z + .034 * s * Math.sin(a)]), .005 * s, 5); for (const a of [0, 2.09, 4.19]) bar(g, [[x + .070 * s, y, z], [x + .070 * s, y + .034 * s * Math.cos(a), z + .034 * s * Math.sin(a)]], .004 * s, 4); } else lying(g, x + .064 * s, y, z, [[.036 * s, 0], [.038 * s, .006], [.034 * s, .012], [.0005, .008]], 8);
}
// Bib cock on a wall or a pipe, its nose turned down. Its nose stands `out` before x.
export function bib(g, x, y, z, n = 1, out = .13, mat = BRASS) {
  g.mat(mat); g.tube([[x, y, z], [x + out * .72, y, z], [x + out, y, z - .012], [x + out, y, z - .055]], .011, 4 + 2 * n, {caps: true});
  lathe(g, x + out * .45, y, z, [[.015, -.018], [.018, 0], [.012, .024], [.006, .030], [.006, .048], [.0005, .049]], 5 + n); bx(g, x + out * .45 - .005, y - .036, z + .045, x + out * .45 + .005, y + .036, z + .054, .002, '');
}
// Draw-off cock low on a boiler, looking along +x.
export function cock(g, x, y, z, s = 1, n = 1, mat = BRASS) {
  g.mat(mat); g.tube([[x - .02, y, z], [x + .11 * s, y, z], [x + .135 * s, y, z - .015 * s], [x + .135 * s, y, z - .07 * s]], .017 * s, 5 + n, {caps: true});
  lathe(g, x + .055 * s, y, z, [[.024 * s, -.03 * s], [.024 * s, .025 * s], [.008 * s, .035 * s], [.008 * s, .055 * s], [.0005, .056 * s]], 6 + n); bar(g, [[x + .055 * s, y - .05 * s, z + .05 * s], [x + .055 * s, y + .05 * s, z + .05 * s]], .007 * s, 4 + n);
}
// Bright rail before a front at x, on ball posts, from y0 to y1, or right round a plate.
export function guard(g, pts, posts, r = .019, n = 1) {
  g.mat(STEEL); g.tube(pts, r, 5 + 2 * n, {caps: true}); for (const [a, b] of posts) { g.tube([a, b], r * .55, 4 + n); if (n > 1) lathe(g, b[0], b[1], b[2] - r * 1.35, [[.0005, 0], [r * 1.1, r * .5], [r * 1.5, r * 1.35], [r * 1.1, r * 2.2], [.0005, r * 2.7]], 9); }
}

// --- copper and tin ---------------------------------------------------------------
// Stewpan: standing on z. handles: 2 ears, 1 long handle to +x turned by `a`.
export function pan(g, x, y, z, r, h, {handles = 2, a = 0, lid = false, mat = COPPER, inside = TIN, n = 1} = {}) {
  g.at(place(x, y, z, a), () => {
    const N = n > 1 ? 24 : 12; g.mat(mat); g.turn([[r * .3, 0], [r * .94, 0], [r, r * .06], [r, h - .004], [r + .005, h], [r - .004, h]], N);
    if (!lid) { g.mat(inside); g.turn([[r - .004, h], [r - .006, .02], [.0005, .018]], N); }
    else { g.mat(mat); g.turn([[r + .006, h - .014], [r + .006, h + .003], [r * .86, h + .014], [.0005, h + .018]], N); g.mat(BRASS); g.tube([[0, -.045, h + .015], [0, -.035, h + .048], [0, .035, h + .048], [0, .045, h + .015]], .006, 3 + n); }
    g.mat(BRASS); if (handles === 2) both(k => g.tube([[k * r, -.045, h * .78], [k * (r + .032), -.032, h * .80], [k * (r + .032), .032, h * .80], [k * r, .045, h * .78]], .006, 3 + n)); else g.tube([[r, 0, h * .76], [r + .10, 0, h * .84 + .01], [r + .10 + r * .9, 0, h * .9 + .03]], .008, 3 + n, {caps: true});
  });
}
// Oval cover of plate metal over a dish, long in y; or a round one.
export function cover(g, x, y, z, l = .40, w = .28, h = .13, n = 1, mat = PLATE) {
  const N = n > 1 ? 22 : 12, R = n > 1 ? [0, .12, .3, .55, .78, .93, 1] : [0, .35, .75, 1]; g.mat(mat);
  g.loft([[1, 0], ...R.map(t => [Math.sqrt(1 - t ** 2.6), t]).slice(1)].map(([k, t]) => Array.from({length: N}, (_, i) => { const a = i / N * TAU; return [x + w / 2 * Math.max(k, .004) * Math.cos(a), y + l / 2 * Math.max(k, .004) * Math.sin(a), z + h * t]; })), {closeU: true});
  g.mat(BRASS); g.tube([[x, y - .05, z + h - .004], [x, y - .038, z + h + .032], [x, y + .038, z + h + .032], [x, y + .05, z + h - .004]], .005, 3 + n);
}
// Tureen or vegetable dish with its lid.
export function tureen(g, x, y, z, r = .13, n = 1, mat = PLATE) {
  g.mat(mat); lathe(g, x, y, z, [[r * .55, 0], [r * .6, .008], [r * .35, .022], [r * .75, .05], [r, .10], [r * 1.05, .118], [r * .95, .13], [r * .6, .165], [r * .15, .18], [r * .08, .19], [r * .14, .205], [.0005, .215]], n > 1 ? 20 : 10);
  both(k => g.tube([[x, y + k * r * .98, z + .085], [x, y + k * r * 1.32, z + .10], [x, y + k * r * 1.0, z + .118]], .006, 3 + n));
}
// Pile of plates.
export function plates(g, x, y, z, r = .125, h = .14, n = 1) {
  g.mat(CHINA); const N = n > 1 ? 18 : 10; if (n > 1) { const k = Math.round(h / .012); lathe(g, x, y, z, [[r * .62, 0], ...range(1, k, k - 1).flatMap(i => [[r, i * h / k - .003], [r, i * h / k]]), [r * .66, h - .004], [.0005, h - .006]], N); } else lathe(g, x, y, z, [[r * .7, 0], [r, .01], [r, h], [.0005, h - .008]], 8);
}
// Jug hanging by its handle from a hook at its origin, or standing with its foot there.
export function jug(g, x, y, z, h = .15, {hang = true, a = 0, mat = PLATE, n = 1, round = false} = {}) { // `round`: a pot with a full belly
  const r = h * (round ? .47 : .36), N = n > 1 ? 10 : 7, B = round ? [[r * .5, 0], [r * .88, h * .16], [r, h * .42], [r * .86, h * .70], [r * .52, h * .90], [r * .55, h]] : [[r * .8, 0], [r, h * .12], [r * .98, h * .5], [r * .72, h * .86], [r * .8, h]];
  g.at(place(x, y, z, a), () => {
    const body = () => { g.mat(mat); if (n < 2) { g.turn(round ? [[.0005, 0], [r * .8, h * .1], [r, h * .42], [r * .55, h * .92], [.0005, h * .8]] : [[r * .8, 0], [r, h * .3], [r * .72, h * .86], [r * .8, h], [.0005, h * .5]], 6); g.tube([[r * .75, 0, h * .84], [r * 1.55, 0, h * .7], [r * .95, 0, h * .3]], h * .035, 3); return; } g.turn([[.0005, .001], ...B], N); g.turn([...B].reverse().map(([q, t]) => [q - .004, Math.max(t, .008)]).concat([[.0005, .008]]), N); g.tube([[r * .85, 0, h * .86], [r * 1.55, 0, h * .80], [r * 1.55, 0, h * .42], [r * .98, 0, h * .30]], h * .035, 3 + n); };
    // The top of its handle in the hook, the pot upright but for a lean of 32 degrees, mouth up: BL24990/038.
    const t = .56, X = r * 1.35, Z = h * .80; if (hang) g.at(place(Z * Math.sin(t) - X * Math.cos(t), 0, -X * Math.sin(t) - Z * Math.cos(t), 0, {tilt: -t}), body); else body();
  });
}
// S hook from a batten down to z.
export const hook = (g, x, y, z, h = .05, n = 1) => { g.mat(BRASS); if (n < 2) { g.quad([x, y - .002, z], [0, .004, 0], [0, 0, h], {back: true}); return; } g.tube([[x, y, z + h], [x, y, z + .018], [x + .014, y, z], [x + .024, y, z + .014]], .003, 2 + n); };

// --- carcases ----------------------------------------------------------------------
// Tongue and groove boards on a face, as the ends of Olympic's dressers.
export function boards(g, o, du, dv, w = .11) {
  const l = Math.hypot(...du), k = Math.max(1, Math.round(l / w)), e = du.map(v => v / k); for (let i = 0; i < k; i++) g.quad(o.map((v, q) => v + e[q] * i), e, dv, {uv: (s, t) => [t, s + i * .37]});
  const nx = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2]], m = Math.hypot(...nx) || 1; g.mat(BLACK); for (let i = 1; i < k; i++) { const p = o.map((v, q) => v + e[q] * i), u = du.map(v => v / l * .0035); g.quad([p[0] + nx[0] / m * .0012 - u[0] / 2, p[1] + nx[1] / m * .0012 - u[1] / 2, p[2]], u, dv); }
}
// Top of scrubbed wood with a white cloth on it and a bright band round the edge.
// `rim`: the top of Olympic's pantry instead, a thick pale edge that stands up round the cloth
// (BL24990/038). That it is scrubbed pine is inferred. `join`: '-', '+' or '-+', the ends at which the
// next counter follows without a gap; there the cloth runs on, as in the picture.
export function worktop(g, x0, y0, x1, y1, z, {cloth = false, mat = TOP, band = true, t = .045, edge = STEEL, rim = false, join = ''} = {}) {
  if (rim) {
    const e = .022, h = .012, A = join.includes('-') ? 0 : e, B = join.includes('+') ? 0 : e; g.mat(TOP); bx(g, x0, y0, z - t, x1, y1, z, 0, (A ? '' : '-y') + (B ? '' : '+y'), 1);
    for (const [a, b, c, d, s] of [A && [x0, y0, x1, y0 + e, '-z'], B && [x0, y1 - e, x1, y1, '-z'], [x0, y0 + A, x0 + e, y1 - B, '-z-y+y'], [x1 - e, y0 + A, x1, y1 - B, '-z-y+y']].filter(Boolean)) bx(g, a, b, z, c, d, z + h, 0, s, 1);
    if (cloth) { g.mat(CLOTH); bx(g, x0 + e + .012, y0 + (A && A + .010), z, x1 - e - .012, y1 - (B && B + .010), z + .005, 0, '-z' + (A ? '' : '-y') + (B ? '' : '+y')); } return;
  }
  g.mat(mat); bx(g, x0, y0, z - t, x1, y1, z, .006, '', 1);
  if (band) { g.mat(edge); const e = .004; for (const [a, b, c, d] of [[x0 - e, y0 - e, x1 + e, y0], [x0 - e, y1, x1 + e, y1 + e], [x0 - e, y0, x0, y1], [x1, y0, x1 + e, y1]]) bx(g, a, b, z - t + .004, c, d, z + .003, 0, ''); }
  if (cloth) { g.mat(CLOTH); bx(g, x0 + .025, y0 + .025, z, x1 - .025, y1 - .025, z + .004, 0, '-z'); }
}
