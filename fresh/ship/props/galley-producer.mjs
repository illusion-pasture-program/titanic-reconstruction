// Clean-steam producer: a small upright boiler heated by ship's steam, that gives pure steam for the
// ovens and urns. Lagged drum with brass bands, gauge glass, safety valve. crew/props/galley-plant.md.
import {thing, guess, LAG, IRON, BRASS, GUN, GLASS, STEEL, bx, lathe, lying, bar, valve, range} from './_galley.mjs';

export default thing({
  name: 'galley-producer', label: 'Clean-steam producer', ...guess('Paul Lee’s plan of D (modern): “clean steam producer” beside the engine casing, port and starboard; no picture found'), material: LAG, budget: 1400, away: 7, solid: true,
  note: 'A small vertical evaporator as makers of ships’ plant sold it.', options: {size: .55, tall: 1.6}, joints: {steam: [-.2, .1, .4], exhaust: [-.2, -.1, .3], fresh: [0, .25, .5], drain: [0, 0, 0]}, look: [.2, 0, 1.0],
  body(g, {size: S, tall: T}, n) {
    const r = S / 2 - .04, N = 12 * n; g.mat(IRON); for (const a of [.6, 2.7, 4.8]) bx(g, r * .8 * Math.cos(a) - .03, r * .8 * Math.sin(a) - .03, 0, r * .8 * Math.cos(a) + .03, r * .8 * Math.sin(a) + .03, .22, 0, '-z+z'); lathe(g, 0, 0, .20, [[r * .5, 0], [r + .03, .02], [r + .03, .05], [r, .052]], N); g.mat(LAG); lathe(g, 0, 0, .25, [[r, 0], [r, T - .57], [r * .9, T - .47], [r * .5, T - .42]], N); g.mat(BRASS); for (const z of [.36, .70, 1.04]) lathe(g, 0, 0, z, [[r, 0], [r + .004, .002], [r + .004, .028], [r, .03]], N);
    g.mat(IRON); lathe(g, 0, 0, T - .18, [[r * .55, 0], [r * .55, .03], [r * .3, .04], [.03, .05], [.03, .09]], N); g.mat(GUN); lathe(g, 0, 0, T - .10, [[.035, 0], [.035, .05], [.02, .06], [.02, .095], [.0005, .10]], 7);
    g.mat(GUN); for (const z of [.56, .96]) bar(g, [[r - .01, .06, z], [r + .06, .06, z]], .013, 5); g.mat(GLASS); bar(g, [[r + .045, .06, .56], [r + .045, .06, .96]], .008, 6); g.mat(BRASS); lying(g, r - .005, -.06, 1.06, [[.05, 0], [.054, .03], [.046, .034], [.0005, .032]], 8 * n); valve(g, r + .03, -.10, .42, .7, n); g.mat(GUN); bar(g, [[r + .03, -.10, .39], [r + .03, -.10, .26], [r - .03, -.10, .26]], .012, 5); bar(g, [[r + .03, -.10, .45], [r + .03, -.10, .52], [r - .03, -.10, .52]], .012, 5); void STEEL; void range;
  },
  far(g, {size: S, tall: T}) { const r = S / 2 - .04; g.mat(LAG); g.turn([[r * .8, 0], [r, .2], [r, T - .3], [.0005, T]], 8); },
});
