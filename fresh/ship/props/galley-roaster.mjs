// Roaster: joints on spits turned by an electric motor before an upright fire; an iron case on
// four feet with folding doors, a dripping pan under the spits. crew/props/galley-plant.md.
import {thing, IRON, STEEL, BRASS, FIRE, GREY, TIN, bx, across, bar, pull, range, both} from './_galley.mjs';

const MEAT = 'store/leather-brown'; // roast skin: no meat in the store of materials
export default thing({
  name: 'galley-roaster', label: 'Roaster with spits', material: IRON, budget: 4400, solid: true, status: 'inferred', ship: 'Titanic',
  evidence: 'Shipbuilder 1911, p. 101 and 103: two large roasters, driven by electricity; The Shipbuilder on Mauretania, 1907: Wilson’s roasters with spits turned by motors; no picture of one found',
  note: 'Case, doors and fire after other plant of Wilson’s. Number of spits and form of the gear are guesses.',
  options: {long: 1.4, deep: .95, tall: 1.6}, joints: {flue: [-.35, 0, 1.6], power: [-.2, .7, 1.2]}, look: [.3, 0, .9],
  moving: {spits: {how: 'turn', axis: [0, 1, 0], at: [.12, 0, .98], from: 0, to: 360, rest: 0}},
  body(g, {long: L, deep: D, tall: T}, n, p) {
    const l = L / 2 - .12, x0 = -D / 2, x1 = D / 2 - .05;
    g.mat(IRON); both(k => { for (const x of [x0 + .06, x1 - .06]) bx(g, x - .04, k * (l - .05) - .04, 0, x + .04, k * (l - .05) + .04, .14, .004, '-z+z'); bx(g, x0, k > 0 ? l - .04 : -l, .14, x1 - .03, k > 0 ? l : -l + .04, T - .14, .004, ''); });
    bx(g, x0, -l + .04, .14, x1 - .03, l - .04, .46, 0, '-z-y+y'); bx(g, x0, -l + .04, .46, x0 + .22, l - .04, T - .14, 0, '-z+z-y+y'); bx(g, x0, -l, T - .14, x1 - .03, l, T - .06, .006, ''); bx(g, x0, -l - .02, T - .06, x1, l + .02, T, .012, '');
    // Fire behind upright bars at the back, the dripping pan before it.
    g.mat(FIRE); g.quad([x0 + .222, -l + .08, .56], [0, 2 * l - .16, 0], [0, 0, .72]); g.mat(STEEL); for (const y of range(-l + .1, l - .1, n > 1 ? 18 : 9)) bx(g, x0 + .235, y - .006, .50, x0 + .25, y + .006, 1.32, 0, '-z+z-x'); for (const z of [.62, .95, 1.22]) bx(g, x0 + .25, -l + .06, z, x0 + .258, l - .06, z + .02, 0, '-x');
    g.mat(TIN); bx(g, x0 + .28, -l + .07, .46, x1 - .07, l - .07, .50, .004, '-z'); g.mat(IRON); bx(g, x1 - .03, -l + .06, .18, x1 - .01, l - .06, .42, .004, '-x'); pull(g, x1 - .01, 0, .30, .16, n, {flat: true});
    // Doors folded back against the case on each side.
    both(k => { bx(g, x1 - .03, k > 0 ? l - .16 : -l, .50, x1 + .012, k > 0 ? l : -l + .16, T - .18, .006, '-x'); g.mat(BRASS); for (const z of [.62, T - .32]) bx(g, x1 + .012, k * (l - .03) - .02, z, x1 + .018, k * (l - .03) + .02, z + .08, .002, '-x'); pull(g, x1 + .012, k * (l - .12), .95, .10, n); g.mat(IRON); });
    // The spit with two joints, its wheel, and the motor with its small wheel on the end of the case.
    p.move('spits', () => { g.mat(STEEL); bar(g, [[.12, -l - .02, .98], [.12, l + .07, .98]], .009, 5 + n); across(g, .12, l + .045, .98, [[.0005, 0], [.085, 0], [.085, .022], [.0005, .022]], 9 * n); g.mat(MEAT); for (const y of [-.24, .20]) across(g, .12, y - .13, .98, [[.02, 0], [.075, .03], [.098, .12], [.090, .20], [.03, .26], [.0005, .262]], 7 * n); });
    g.mat(GREY); bx(g, -.14, l, .95, .02, l + .02, 1.36, .004, '-y'); across(g, -.06, l + .02, 1.24, [[.095, 0], [.095, .07], [.06, .09], [.0005, .092]], 9 * n); g.mat(STEEL); across(g, .03, l + .02, 1.10, [[.045, 0], [.045, .05], [.0005, .051]], 8 * n);
  },
  far(g, {long: L, deep: D, tall: T}, p) { p.move('spits', () => { g.mat(MEAT); bx(g, .03, -.36, .89, .21, .36, 1.07, 0, '-x'); }); const l = L / 2 - .12, x0 = -D / 2, x1 = D / 2 - .05; g.mat(IRON); bx(g, x0, -l, 0, x1, l, .48, 0); bx(g, x0, -l, .48, x0 + .24, l, T - .14, 0, '-z+z'); both(k => bx(g, x0 + .24, k > 0 ? l - .12 : -l, .48, x1, k > 0 ? l : -l + .12, T - .14, 0, '-z+z-x')); bx(g, x0, -l, T - .14, x1, l, T, 0, ''); g.mat(FIRE); g.quad([x0 + .242, -l + .12, .6], [0, 2 * l - .24, 0], [0, 0, .6]); },
});
