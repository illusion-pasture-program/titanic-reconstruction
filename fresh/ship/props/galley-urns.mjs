// Row of urns for coffee, hot water and milk on a dresser: planished drums on turned feet, each
// with a gauge glass, two cocks and a crowned lid. crew/props/galley-plant.md.
import {thing, PLATE, BRASS, COPPER, WOOD, GLASS, STEEL, bx, lathe, bar, cock, door, range} from './_galley.mjs';

export default thing({
  name: 'galley-urns', label: 'Coffee, water and milk urns', status: 'similar', ship: 'Adriatic', material: PLATE, budget: 3000, away: 8, solid: true,
  evidence: 'RMG 20664, pantry of Adriatic, White Star, 1907: three urns on a stand; RMG 20652, Aquitania; Shipbuilder 1911, p. 102: silver coffee apparatus and milk scalders',
  note: 'The middle urn stands higher. `n` urns of one stand; three to a stand as on Paul Lee’s plan of F.',
  options: {n: 3, deep: .7}, joints: {steam: [-.25, .3, .80], fresh: [-.25, -.3, .80]}, look: [.2, 0, 1.2],
  photos: [{file: 'greenwich/RMG-20664.jpg', crop: [740, 490, 1110, 820], note: 'Adriatic, 1907'}],
  body(g, {n: many, deep: D}, n) {
    const w = .44, L = many * w + .06, l = L / 2, T = .75;
    g.mat(WOOD); bx(g, -D / 2, -l, .08, D / 2 - .05, l, T - .04, 0, '-x+z'); bx(g, -D / 2 + .03, -l + .03, 0, D / 2 - .1, l - .03, .08, 0, '-z+z'); const k = Math.max(1, many - 1); for (let i = 0; i < k; i++) door(g, D / 2 - .05, -l + .02 + i * (L - .04) / k + .006, .12, -l + .02 + (i + 1) * (L - .04) / k - .006, T - .07, {n, hinge: i % 2 ? 1 : -1});
    g.mat(STEEL); bx(g, -D / 2, -l - .02, T - .04, D / 2, l + .02, T, .008, '');
    for (let i = 0; i < many; i++) {
      const y = -l + .03 + (i + .5) * w, big = many % 2 && i === (many - 1) / 2, h = big ? .74 : .60, r = big ? .165 : .15, z = T + .09, N = 11 * n;
      g.mat(BRASS); for (const a of [.8, 2.9, 5]) lathe(g, r * .75 * Math.cos(a), y + r * .75 * Math.sin(a), T, [[.022, 0], [.010, .02], [.014, .05], [.020, .092]], 5 + n);
      g.mat(i === 2 ? COPPER : PLATE); lathe(g, 0, y, z, [[r * .5, -.02], [r, .0], [r, h - .10], [r + .010, h - .095], [r + .010, h - .075], [r * .96, h - .06], [r * .7, h - .015], [r * .25, h + .01], [r * .2, h + .035]], N);
      g.mat(BRASS); lathe(g, 0, y, z + h + .035, [[r * .28, 0], [r * .28, .008], [.012, .02], [.022, .038], [.008, .055], [.0005, .075]], 6 * n); lathe(g, 0, y, z + .03, [[r, 0], [r + .006, .003], [r + .006, .022], [r, .025]], N); lathe(g, 0, y, z + h - .16, [[r, 0], [r + .006, .003], [r + .006, .015], [r, .018]], N);
      for (const v of [-.055, .055]) cock(g, r - .01, y + v, z + .075, .55, n); g.mat(GLASS); bar(g, [[r + .022, y, z + .16], [r + .022, y, z + h - .20]], .007, 4 + n); g.mat(BRASS); for (const v of [.15, h - .20]) bar(g, [[r - .01, y, z + v], [r + .03, y, z + v]], .010, 4 + n);
      g.tube([[-r - .05, y, T], [-r - .05, y, z + h * .7], [-r + .01, y, z + h * .7]], .011, 4 + n);
    }
    g.mat(BRASS); g.tube([[-.20, -l + .05, T + .035], [-.20, l - .05, T + .035]], .012, 4 + n, {caps: true}); void range;
  },
  far(g, {n: many, deep: D}) { const w = .44, L = many * w + .06; g.mat(WOOD); bx(g, -D / 2, -L / 2, 0, D / 2 - .05, L / 2, .71, 0, '-x+z-z'); g.mat(STEEL); bx(g, -D / 2, -L / 2, .71, D / 2, L / 2, .75, 0, '-z'); g.mat(PLATE); const m = Math.min(3, many); for (let i = 0; i < m; i++) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, (i - (m - 1) / 2) * L / m, .8], flip: false}, () => g.turn([[.15, 0], [.15, .52], [.0005, .66]], 3)); },
});
