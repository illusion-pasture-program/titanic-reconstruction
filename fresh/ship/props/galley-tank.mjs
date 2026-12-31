// Tank in a teak case with a hinged lid: the fish tank of the restaurant, or the ice freezer with its
// brine and electric rocker. `does`: 'fish', 'ice', 'flour'. crew/props/galley-plant.md.
import {thing, guess, TEAK, WOOD, BRASS, STEEL, ZINC, GREY, bx, boards, pull, across, lathe} from './_galley.mjs';

export default thing({
  name: 'galley-tank', label: 'Tank or bin of the galley stores', ...guess('Paul Lee’s plan of B (modern): fish tank beside the restaurant galley; Shipbuilder 1911, p. 101 and 103: freezing machine and electric ice-rocker; no picture found'), material: TEAK, budget: 700, away: 7, solid: true,
  note: 'Flour bins of the bakery are the same case without pipes.', options: {long: 1.0, deep: .7, tall: .82, does: 'fish'}, joints: {brine: [-.3, .4, .1], drain: [-.3, -.4, 0], salt: [-.3, .3, .8]}, look: [.2, 0, .6],
  body(g, {long: L, deep: D, tall: T, does}, n) {
    const l = L / 2, d = D / 2; g.mat(WOOD); bx(g, -d + .03, -l + .03, 0, d - .05, l - .03, .07, 0, '-z+z'); g.quad([-d, l, .07], [D - .02, 0, 0], [0, -L, 0]); for (const [o, du] of [[[d - .02, -l, .07], [0, L, 0]], [[-d, l, .07], [0, -L, 0]], [[d - .02, l, .07], [.02 - D, 0, 0]], [[-d, -l, .07], [D - .02, 0, 0]]]) { g.mat(TEAK); boards(g, o, du, [0, 0, T - .11], .12); }
    g.mat(STEEL); bx(g, -d - .003, -l - .003, .12, d - .017, l + .003, .15, 0, '-z+z'); bx(g, -d - .003, -l - .003, T - .12, d - .017, l + .003, T - .09, 0, '-z+z');
    if (does === 'fish') { g.mat(ZINC); bx(g, -d, -l, T - .04, d - .02, l, T - .03, 0, '-z'); g.mat(TEAK); bx(g, -d, -l - .01, T - .03, d, .0, T, .006, ''); } else { g.mat(TEAK); bx(g, -d, -l - .01, T - .04, d, l + .01, T, .006, ''); } pull(g, d - .0, does === 'fish' ? -l / 2 : 0, T - .02, .12, n, {flat: true}); g.mat(BRASS); for (const y of [-l + .14, -l * .2]) bx(g, -d + .002, y - .03, T, -d + .12, y + .03, T + .005, 0);
    if (does === 'ice') { g.mat(STEEL); for (const y of [-l * .4, l * .3]) lathe(g, .02, y, T, [[.13, 0], [.13, .06], [.14, .065], [.10, .08], [.03, .085], [.03, .11], [.0005, .112]], 9 * n); g.mat(GREY); across(g, -d + .14, l * .5, T + .10, [[.0005, 0], [.08, .01], [.09, .03], [.09, .18], [.0005, .20]], 8 * n); bx(g, -d + .06, l * .55, T, -d + .22, l * .5 + .16, T + .03, 0); }
  },
  far(g, {long: L, deep: D, tall: T}) { g.mat(TEAK); bx(g, -D / 2, -L / 2, 0, D / 2, L / 2, T, 0); },
});
