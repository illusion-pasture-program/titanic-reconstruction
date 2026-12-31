// A plain shower of the crew and of the swimming bath: two valves, a pipe up the wall, a rose, and an
// outlet in the floor under a wooden grating. crew/props/shower-plain.md.
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall.
import {both, range} from '../trades/lower-kit.mjs';
import {lathe, pipe, sides, clip, wheel, wheelTurns, GUN, PAINT, VOID} from './_sanitary.mjs';

const Z = 1.10, X = .050, Y = .095, UP = 2.02;
export default {
  name: 'shower-plain', label: 'Shower of the crew and the swimming bath', status: 'inferred', ship: 'Titanic', mount: 'floor',
  evidence: 'The Shipbuilder 1911, Plate V: cubicles beside the crew’s baths and the swimming bath on F with a curved mark and no label; W. Lomé, 1911, names showers at the swimming bath. Valves and pipe after the public bath of Olympic (ms-11) and the pipe of the shower in H1530',
  note: 'No picture of it is known. Fresh water, hot and cold, from the list of the ship’s water.',
  budget: 2500, wear: 1, solid: false, material: PAINT, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 1.2, budget: 7000}, far: {with: {form: 'far'}, at: 6, budget: 460}},
  joints: {fh: [.034, -Y, .82], fc: [.034, Y, .82], waste: [.42, 0, 0]}, look: [.2, 0, 1.2], moving: {hot: wheelTurns([X + .022, -Y, Z], [1, 0, 0]), cold: wheelTurns([X + .022, Y, Z], [1, 0, 0])},
  photos: [{file: 'other/gaps-wash/ms-11-RMSOlympic-FirstClassPublicBath-1912.jpg', note: 'Olympic, 1912, for the valves; redrawn by computer', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, far = form === 'far', near = form === 'near', n = sides(form, 16, 8, 4); g.step = 9;
    for (const [name, k] of [['hot', -1], ['cold', 1]]) { const y = k * Y; g.mat(PAINT); pipe(g, [[.034, y, .82], [.034, y, Z - .055], [X, y, Z - .030]], .0125, form); clip(g, [.034, y, .94], .0125, 'z', form); g.mat(GUN); lathe(g, [X, y, Z - .040], [0, 0, 1], far ? [[.020, 0], [.020, .07], [.0005, .071]] : [[.014, 0], [.022, .004], [.022, .016], [.026, .028], [.026, .050], [.020, .060], [.0005, .064]], n); wheel(g, p, name, [X + .022, y, Z], [1, 0, 0], .034, form, {metal: GUN, stem: .046}); }
    g.mat(GUN); g.tube([[X, -Y, Z], [X, Y, Z]], .0125, n); lathe(g, [X, 0, Z - .016], [0, 0, 1], [[.0005, 0], [.018, .001], [.021, .010], [.021, .024], [.015, .034]], n);
    g.mat(PAINT); pipe(g, [[X, 0, Z + .012], [X, 0, UP], [.40, 0, UP]], .0125, form); for (const z of [1.38, 1.78]) clip(g, [X, 0, z], .0125, 'z', form); g.mat(GUN); pipe(g, [[.38, 0, UP], [.42, 0, UP], [.42, 0, UP - .040]], .0135, form); lathe(g, [.42, 0, UP - .115], [0, 0, 1], [[.0005, 0], [.090, .001], [.092, .008], [.060, .036], [.018, .060], [.015, .080]], sides(form, 28, 14, 7));
    if (near) { g.mat(VOID); for (const [r, m] of [[.022, 6], [.048, 12], [.074, 18]]) for (let i = 0; i < m; i++) { const q = i / m * 2 * Math.PI; lathe(g, [.42 + r * Math.cos(q), r * Math.sin(q), UP - .1152], [0, 0, -1], [[.0018, 0], [.0004, .0003]], 5); } }
    // Outlet in the floor, and the grating one stands on.
    g.mat(GUN); if (!far) { lathe(g, [.42, 0, 0], [0, 0, 1], [[.060, 0], [.058, .004], [.044, .005]], n * 2); g.mat(VOID); lathe(g, [.42, 0, .0045], [0, 0, 1], [[.045, 0], [.0005, .0003]], n * 2); g.mat(GUN); for (const y of [-.026, -.009, .009, .026]) g.tube([[.385, y, .007], [.455, y, .007]], .0028, near ? 6 : 3); }
    g.mat('store/teak-scrubbed'); const a = .10, b = .74, h = .30, m = far ? 4 : 9, s = 2 * h / m; for (const x of far ? [a, b - .04] : range(a, b - .04, 3)) g.box([x, -h, .010], [x + .04, h - .02, .032], {bevel: 0, skip: '+z'}); for (let i = 0; i < m; i++) g.box([a, -h + i * s, .032], [b, -h + (i + 1) * s - .020, .052], {bevel: near ? .0025 : 0});
    both(() => {});
  },
};
