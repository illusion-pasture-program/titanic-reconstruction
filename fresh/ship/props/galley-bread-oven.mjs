// Baker's oven: a brick body cased in iron plate and white tile, a low wide mouth with a drop door
// on a counterweight, a furnace door beside it. `tube`: Wilson's water-tube oven, two decks high,
// with a steam gauge. crew/props/galley-plant.md.
import {thing, guess, IRON, STEEL, BRASS, TILE, WOOD, bx, lying, bar, pull, ovenDoor, range} from './_galley.mjs';

export default thing({
  name: 'galley-bread-oven', label: 'Baker’s oven', ...guess('Shipbuilder 1911, p. 101: a bakery with water-tube ovens; Paul Lee’s plan of D (modern) names a Perkins oven and a Phillips water-tube oven; no picture found'), material: IRON, budget: 1500, away: 9, solid: true,
  note: 'Front after the steam-pipe bread ovens that Perkins and Baker sold about 1910. The mouth looks along +x and the body runs back from it.',
  options: {long: 1.3, deep: 2.7, tall: 1.9, tube: false}, joints: {flue: [-1.2, 0, 1.9]}, look: [1.2, 0, 1.0],
  body(g, {long: L, deep: D, tall: T, tube}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2 - .10; g.mat(TILE); bx(g, x0, -l, .10, x1, l, T - .06, .01, '-z'); g.mat(IRON); bx(g, x0, -l - .01, 0, x1 + .012, l + .01, .10, 0); bx(g, x0, -l - .015, T - .06, x1 + .03, l + .015, T, .01, '');
    bx(g, x1, -l, .10, x1 + .015, l, T - .06, 0, '-z+z-x'); g.mat(STEEL); for (const [y0, y1, z0, z1] of [[-l, l, .80, .83], [-l, l, T - .12, T - .06], [-l, -l + .05, .10, T - .06], [l - .05, l, .10, T - .06]]) bx(g, x1 + .015, y0, z0, x1 + .022, y1, z1, 0, '-x');
    // Mouths with their drop doors, a peel shelf under each.
    for (const z of tube ? [.92, 1.36] : [1.02]) { const h = tube ? .26 : .34, w = l - .16; g.mat(IRON); bx(g, x1 + .015, -w, z, x1 + .05, w, z + h, .008, '-x'); g.mat(STEEL); bx(g, x1 + .015, -w - .06, z - .04, x1 + .09, w + .06, z - .01, .006, '-x'); for (const s of [-1, 1]) bx(g, x1 + .015, s * (w + .03) - .015, z - .01, x1 + .04, s * (w + .03) + .015, z + h + .05, 0, '-x-z'); pull(g, x1 + .05, 0, z + h * .3, .30, n, {flat: true, out: .06, r: .010}); g.mat(BRASS); lying(g, x1 + .05, w * .6, z + h * .65, [[.035, 0], [.035, .006], [.0005, .008]], 7 * n); }
    // Furnace and ash door below.
    ovenDoor(g, -l * .35, .36, .38, .34, n, {x: x1 + .015}); g.mat(IRON); bx(g, x1 + .015, -l * .35 - .19, .14, x1 + .035, -l * .35 + .19, .30, .005, '-x'); pull(g, x1 + .035, -l * .35, .22, .12, n, {flat: true}); g.mat(IRON); bx(g, x1 + .015, l * .12, .16, x1 + .03, l - .10, .72, .005, '-x'); pull(g, x1 + .03, l * .22, .45, .12, n);
    g.mat(BRASS); for (const y of tube ? [-.16, .16] : [.3 * l]) lying(g, x1 + .015, y, T - .20, [[.062, 0], [.066, .035], [.056, .04], [.0005, .038]], 9 * n);
    // The peels stand against its side.
    g.mat(WOOD); void bar; void range; void WOOD;
  },
  far(g, {long: L, deep: D, tall: T, tube}) { const l = L / 2, x1 = D / 2 - .09; g.mat(TILE); bx(g, -D / 2, -l, 0, x1 - .02, l, T, 0); g.mat(IRON); bx(g, x1 - .02, -l, 0, x1, l, T, 0, '-z-x'); g.mat(STEEL); for (const z of tube ? [.92, 1.36] : [1.02]) bx(g, x1, -l + .16, z, x1 + .04, l - .16, z + .26, 0, '-x'); },
});
