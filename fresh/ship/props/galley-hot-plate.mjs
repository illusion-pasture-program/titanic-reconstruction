// Electric hot plate on a pantry counter: two round iron plates in a steel frame, three switches.
// Origin on the counter. crew/props/galley-plant.md.
import {thing, guess, STEEL, IRON, CHINA, bx, lathe, lying} from './_galley.mjs';

export default thing({
  name: 'galley-hot-plate', label: 'Electric hot plate', ...guess('Shipbuilder 1911, p. 102 and 103: electric hot plates in the pantries; no picture found'), mount: 'table', material: STEEL, budget: 420, away: 4, solid: false,
  note: 'Form inferred.', options: {n: 2}, joints: {power: [-.2, 0, .05]}, look: [.1, 0, .05],
  body(g, {n: k}, n) { const L = k * .32, l = L / 2; g.mat(STEEL); bx(g, -.20, -l, .02, .20, l, .10, .010, ''); g.mat(IRON); for (const y of [-l + .05, l - .05]) for (const x of [-.15, .15]) bx(g, x - .015, y - .015, 0, x + .015, y + .015, .02, 0, '-z+z'); for (let i = 0; i < k; i++) { const y = -l + (i + .5) * .32; g.mat(IRON); lathe(g, -.03, y, .10, [[.13, 0], [.13, .012], [.125, .016], [.08, .016], [.078, .013], [.076, .016], [.0005, .016]], 10 * n); g.mat(CHINA); lying(g, .20, y, .06, [[.020, 0], [.020, .012], [.008, .015], [.007, .03], [.0005, .031]], 5 + n); } },
  far(g, {n: k}) { g.mat(IRON); bx(g, -.2, -k * .16, 0, .2, k * .16, .115, 0); },
});
