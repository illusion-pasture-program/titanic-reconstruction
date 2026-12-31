// Bain-marie at the end of a range: a sunk tank with cross bars, copper pots standing in the hot
// water, sliding doors under it, the bright rail carried round. crew/props/galley-plant.md.
import {thing, WILSON, IRON, STEEL, BRICK, SHEET, TIN, COPPER, bx, lathe, pull, guard, cock, valve, bar, range, GUN} from './_galley.mjs';

const H = .85;
export default thing({
  name: 'galley-bain-marie', label: 'Bain-marie', ...WILSON, material: IRON, budget: 3600, solid: true,
  note: 'The front end of the range in RMG 20570. The front looks away from the range. Number of pots inferred.',
  options: {long: 2.5, deep: .8, pots: true}, joints: {steam: [-.2, 1.05, .40], drain: [-.1, 0, 0]}, look: [.2, 0, .7],
  photos: [{file: 'greenwich/RMG-20570.jpg', crop: [0, 480, 860, 1030], note: 'Aquitania, 1914'}],
  body(g, {long: L, deep: D, pots}, n) {
    const l = L / 2 - .10, x0 = -D / 2, x1 = D / 2 - .12;
    g.mat(BRICK); bx(g, x0, -l - .03, 0, x1 + .03, l + .03, .10, .01, '-z-x'); g.mat(IRON); bx(g, x0, -l, .10, x1, l, H - .05, .004, '-z+z-x');
    // Three sliding doors in a bright frame, each with a brass grip.
    g.mat(STEEL); const a = l - .10; bx(g, x1, -a, .16, x1 + .014, a, .19, 0, '-x'); bx(g, x1, -a, .67, x1 + .014, a, .70, 0, '-x'); for (const y of range(-a, a, 3)) bx(g, x1, y - .016, .19, x1 + .014, y + .016, .67, 0, '-x-z+z'); for (const y of range(-a, a, 3).slice(1)) pull(g, x1 + .004, y - a / 3 - .02, .45, .16, n, {out: .045, r: .009});
    // The tank: rim, sides, water.
    const X0 = x0 + .10, X1 = x1 - .08, Y = l - .10, z = H - .22; g.mat(STEEL); bx(g, x0, -l - .03, H - .05, X0, l + .03, H, 0, '-z-x'); bx(g, X1, -l - .03, H - .05, x1 + .03, l + .03, H, 0, '-z'); bx(g, X0, -l - .03, H - .05, X1, -Y, H, 0, '-z-x+x'); bx(g, X0, Y, H - .05, X1, l + .03, H, 0, '-z-x+x');
    g.mat(TIN); g.quad([X0, -Y, z], [0, 2 * Y, 0], [0, 0, H - z]); g.quad([X1, Y, z], [0, -2 * Y, 0], [0, 0, H - z]); g.quad([X0, Y, z], [X1 - X0, 0, 0], [0, 0, H - z]); g.quad([X1, -Y, z], [X0 - X1, 0, 0], [0, 0, H - z]); g.mat(SHEET); g.quad([X0, -Y, z + .05], [X1 - X0, 0, 0], [0, 2 * Y, 0]);
    g.mat(STEEL); const k = 6; for (let i = 1; i < k; i++) { const y = -Y + 2 * Y * i / k; bx(g, X0, y - .006, H - .04, X1, y + .006, H - .004, 0, '-x+x'); }
    if (pots) for (let i = 0; i < k; i++) for (const s of [0, 1]) { if ((i * 2 + s) % 5 === 3) continue; const y = -Y + 2 * Y * (i + .5) / k, x = X0 + (X1 - X0) * (s ? .73 : .27), r = Math.min(.105, (X1 - X0) * .22), h = .22 + .04 * (i % 2); g.mat(COPPER); lathe(g, x, y, z + .05, n > 1 ? [[r, 0], [r, h], [r + .006, h + .003], [r + .006, h + .010], [r * .8, h + .022], [.02, h + .03], [.010, h + .036], [.018, h + .05], [.0005, h + .058]] : [[r, 0], [r, h], [r * .8, h + .022], [.015, h + .03], [.0005, h + .055]], n > 1 ? 18 : 9); }
    const c = .06, Q = x1 + .10, R = l + .08; guard(g, [[x0, R, H - .035], [Q - c, R, H - .035], [Q, R - c, H - .035], [Q, -R + c, H - .035], [Q - c, -R, H - .035], [x0, -R, H - .035]], range(-l + .2, l - .2, 3).map(y => [[x1 + .02, y, H - .035], [Q, y, H - .035]]), .019, n);
    // Steam in and out at the end, and the cock that empties the tank.
    g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, l, 0], flip: false}, () => { for (const y of [.10, .20]) { valve(g, .055, y, .42, .8, n); g.mat(GUN); bar(g, [[.055, y, .38], [.055, y, .11]], .013, 5); bar(g, [[.055, y, .455], [.055, y, .58], [-.01, y, .60]], .013, 5); } cock(g, 0, -.12, .52, .7, n); });
  },
  far(g, {long: L, deep: D}) { const l = L / 2 - .10, x0 = -D / 2, x1 = D / 2 - .12; g.mat(IRON); bx(g, x0, -l, 0, x1, l, H - .05, 0, '-z+z-x'); g.mat(STEEL); bx(g, x0, -l, H - .05, x1 + .02, l, H, 0, '-z-x'); g.mat(COPPER); for (const y of range(-l + .3, l - .3, 3)) bx(g, x0 + .15, y - .2, H, x1 - .12, y + .2, H + .06, 0); },
});
