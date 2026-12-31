// Cold locker: thick insulated doors with strap hinges and lever catches, cooled by brine pipes from
// the refrigerating plant. Low ones carry a dresser top. crew/props/galley-plant.md.
import {thing, guess, WOOD, TEAK, BRASS, STEEL, bx, worktop, lying, bar, range} from './_galley.mjs';

export default thing({
  name: 'galley-cold-locker', label: 'Cold locker', ...guess('Shipbuilder 1911, p. 102 and 121: cold lockers in the pantries, bars and larders cooled by brine; Paul Lee’s plan of D (modern): dresser, cold locker under; no picture found'), material: TEAK, budget: 2000, away: 9, solid: true,
  note: 'Doors and catches after the usual ice chest of the time.',
  options: {long: 1.8, deep: .75, tall: .95, top: true, join: ''}, joints: {brine: [-.3, .6, .1], drain: [-.3, -.6, 0]}, look: [.3, 0, .6],
  body(g, {long: L, deep: D, tall: T, top, join}, n) {
    const l = L / 2 - .02, x0 = -D / 2 + .02, x1 = D / 2 - .09, k = Math.max(1, Math.round(L / .72)), w = 2 * l / k, H = T - (top ? .045 : .05), rows = T > 1.4 ? 2 : 1, h = (H - .14) / rows;
    g.mat(WOOD); bx(g, x0 + .02, -l + .02, 0, x1 - .03, l - .02, .10, 0, '-z+z'); g.mat(TEAK); bx(g, x0, -l, .10, x1, l, H, 0, '-z' + (top ? '+z' : ''));
    for (let i = 0; i < k; i++) for (let j = 0; j < rows; j++) { const a = -l + i * w + .035, b = a + w - .07, z = .13 + j * h, t = z + h - .05, s = i % 2 ? 1 : -1; g.mat(TEAK); bx(g, x1, a, z, x1 + .045, b, t, .010, '-x', 2); g.mat(WOOD); bx(g, x1 + .045, a + .07, z + .07, x1 + .052, b - .07, t - .07, .003, '-x', 2);
      g.mat(BRASS); for (const q of [.2, .8]) { const y = s > 0 ? b : a, Z = z + (t - z) * q; bx(g, x1 + .045, s > 0 ? y - .20 : y - .03, Z - .018, x1 + .054, s > 0 ? y + .03 : y + .20, Z + .018, .003 * (n - 1), '-x'); } const y = s > 0 ? a + .03 : b - .03, Z = (z + t) / 2; lying(g, x1 + .045, y, Z, [[.022, 0], [.022, .012], [.010, .018], [.010, .032], [.0005, .033]], 5 + 3 * n); bar(g, [[x1 + .072, y - s * .05, Z], [x1 + .078, y + s * .10, Z - .02]], .009, 4 + n); }
    if (top) worktop(g, -D / 2, -L / 2, D / 2, L / 2, T, {cloth: true, rim: true, join}); else { g.mat(WOOD); bx(g, x0, -L / 2, H, x1 + .06, L / 2, T, .01, ''); } void STEEL; void range;
  },
  far(g, {long: L, deep: D, tall: T, top}) { g.mat(TEAK); bx(g, -D / 2 + .02, -L / 2 + .02, 0, D / 2 - .06, L / 2 - .02, T - .045, 0); g.mat(top ? 'store/linen-white' : WOOD); bx(g, -D / 2, -L / 2, T - .045, D / 2, L / 2, T, 0, ''); },
});
