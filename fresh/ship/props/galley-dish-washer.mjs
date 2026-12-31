// Dish washer: a wooden-lagged copper tank with a hinged half-round lid, a basket of plates, a
// hand-wheel and steam and water cocks. crew/props/galley-plant.md.
import {thing, guess, COPPER, WOOD, STEEL, GUN, BRASS, bx, lying, across, valve, bar, range} from './_galley.mjs';

export default thing({
  name: 'galley-dish-washer', label: 'Dish washer', ...guess('The Shipbuilder on Mauretania, 1907: “Vortex” dish-washers in Wilson’s plant; for Olympic and Titanic only “scullery” (Shipbuilder 1911, p. 101); no picture found'), material: COPPER, budget: 1100, away: 7, solid: true,
  note: 'That the ships had such machines is itself an inference from Mauretania.', options: {long: .9, deep: .7, tall: 1.1}, joints: {steam: [-.36, .2, .3], fresh: [-.36, 0, .3], hot: [-.36, -.2, .3], drain: [0, 0, 0]}, look: [.2, 0, .8],
  body(g, {long: L, deep: D, tall: T}, n) {
    const l = L / 2 - .02, r = D / 2 - .06, z = T - r; g.mat(STEEL); for (const y of [-l + .05, l - .05]) for (const x of [-r + .04, r - .04]) bx(g, x - .03, y - .03, 0, x + .03, y + .03, .24, 0, '-z+z'); g.mat(WOOD); bx(g, -r - .02, -l, .24, r + .02, l, z - .03, 0, '+z'); g.mat(BRASS); for (const h of [.30, z - .11]) bx(g, -r - .025, -l - .005, h, r + .025, l + .005, h + .03, 0, '-z+z'); g.mat(STEEL); bx(g, -r - .03, -l - .01, z - .03, r + .03, l + .01, z, .006, '');
    const A = range(0, Math.PI, 7 * n).map(a => [r * Math.cos(a), z + r * Math.sin(a) * .9]); g.mat(COPPER); g.loft([l, -l].map(y => A.map(([x, h]) => [x, y, h])), {}); for (const [y, f] of [[-l, true], [l, false]]) g.fill(A, ([x, h]) => [x, y, h], {step: 9, flip: !f}); g.mat(BRASS); bar(g, [[r * .8, -.18, z + r * .55], [r * .95, -.18, z + r * .68], [r * .95, .18, z + r * .68], [r * .8, .18, z + r * .55]], .010, 5 + n);
    g.mat(GUN); across(g, 0, l, z - .25, [[.05, 0], [.05, .03], [.02, .04], [.02, .06]], 7 * n); for (const y of [-.2, 0, .2]) { valve(g, -r - .06, y, .34, .7, n); bar(g, [[-r - .06, y, .31], [-r - .06, y, 0]], .013, 5); bar(g, [[-r - .06, y, .37], [-r - .06, y, .46], [-r - .01, y, .46]], .013, 5); } void lying;
  },
  far(g, {long: L, deep: D, tall: T}) { const l = L / 2 - .02, r = D / 2 - .06, z = T - r; g.mat(WOOD); bx(g, -r, -l, .1, r, l, z, 0, '+z'); g.mat(COPPER); const A = range(0, Math.PI, 5).map(a => [r * Math.cos(a), z + r * Math.sin(a) * .9]); g.loft([l, -l].map(y => A.map(([x, h]) => [x, y, h])), {}); for (const [y, f] of [[-l, true], [l, false]]) g.fill(A, ([x, h]) => [x, y, h], {step: 9, flip: !f}); },
});
