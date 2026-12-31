// Chopping block of the butcher and the larder: maple on end, bound with two iron hoops, on four
// stout legs, with a cleaver and a saw. crew/props/galley-plant.md.
import {thing, guess, TOP, WOOD, STEEL, bx, range} from './_galley.mjs';

export default thing({
  name: 'galley-block', label: 'Chopping block', ...guess('Shipbuilder 1911, p. 101 and Plate V: butcher’s shop and larder; the usual block of the trade, no picture found'), material: TOP, budget: 460, away: 6, solid: true,
  note: 'Worn hollow in the middle by scraping.', options: {long: 1.0, deep: .65}, look: [.1, 0, .8],
  body(g, {long: L, deep: D}, n) {
    const l = L / 2, d = D / 2, T = .80, N = 3 * n; g.mat(TOP); bx(g, -d, -l, .46, d, l, T - .012, .012, '+z', 2);
    g.loft(range(-1, 1, N).map(u => range(-1, 1, N).map(v => [d * u, l * v, T - .022 * (1 - u * u) * (1 - v * v) - .012 * Math.max(Math.abs(u), Math.abs(v)) ** 8])), {flip: true}); g.loft(range(-1, 1, N).map(u => range(-1, 1, N).map(v => [d * u, l * v, T - .022 * (1 - u * u) * (1 - v * v) - .012 * Math.max(Math.abs(u), Math.abs(v)) ** 8])), {});
    g.mat(STEEL); for (const z of [.52, .70]) for (const [a, b, c, e] of [[d, -l - .004, d + .004, l + .004], [-d - .004, -l - .004, -d, l + .004], [-d, l, d, l + .004], [-d, -l - .004, d, -l]]) bx(g, a, b, z, c, e, z + .035, 0, '');
    g.mat(WOOD); for (const x of [-1, 1]) for (const y of [-1, 1]) bx(g, x * (d - .08) - .055, y * (l - .08) - .055, 0, x * (d - .08) + .055, y * (l - .08) + .055, .46, .006, '-z+z');
    g.mat(STEEL); bx(g, -.05, .12, T, .06, .34, T + .005, 0); bx(g, .10, -.38, T, .19, .02, T + .003, 0); g.mat(WOOD); bx(g, -.012, .34, T - .002, .018, .46, T + .022, .005, ''); bx(g, .115, -.48, T - .002, .145, -.38, T + .02, .005, '');
  },
  far(g, {long: L, deep: D}) { g.mat(TOP); bx(g, -D / 2, -L / 2, .46, D / 2, L / 2, .80, 0, ''); g.mat(WOOD); for (const y of [-L / 2 + .08, L / 2 - .08]) bx(g, -D / 2 + .03, y - .05, 0, D / 2 - .03, y + .05, .46, 0, '-z+z'); },
});
