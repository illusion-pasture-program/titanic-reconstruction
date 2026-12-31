// Copper pans hung by their handles from a bright bar on a galley wall. Origin on the wall at the
// height of the bar. crew/props/galley-plant.md.
import {thing, CASTLE, STEEL, COPPER, TIN, BRASS, bx, bar, range} from './_galley.mjs';

export default thing({
  name: 'galley-coppers', label: 'Copper pans on a bar', ...CASTLE, mount: 'wall', material: COPPER, budget: 1700, away: 6, solid: false,
  note: 'Pans hang on the wall at the right of RMG 20344 and over the dresser of RMG 20455. Number and sizes inferred.',
  options: {long: 1.5}, look: [.1, 0, -.2], photos: [{file: 'greenwich/RMG-20344.jpg', crop: [780, 380, 1100, 600], note: 'Balmoral Castle, 1910'}],
  body(g, {long: L}, n) {
    const l = L / 2, k = Math.round(L / .21); g.mat(STEEL); bx(g, .055, -l, -.018, .067, l, .018, .003 * (n - 1), ''); for (const y of [-l + .08, l - .08]) bx(g, 0, y - .012, -.012, .055, y + .012, .012, 0, '-x');
    for (let i = 0; i < k; i++) { const y = -l + (i + .5) * L / k, r = [.095, .078, .10, .068, .088, .082, .072][i % 7], z = -.20 - r; g.mat(BRASS); bx(g, .066, y - .009, z + r - .01, .072, y + .009, .035, 0, ''); bar(g, [[.069, y, .03], [.058, y, .036], [.05, y, .02]], .003, 3);
      // Its bottom looks into the room, its mouth to the wall.
      g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [.150, y, z], flip: false}, () => { g.mat(COPPER); g.turn([[.0005, 0], [r * .95, 0], [r, .006], [r, .085], [r + .005, .09]], 11 * n); if (n > 1) { g.mat(TIN); g.turn([[r + .005, .09], [r - .004, .085], [r - .006, .01], [.0005, .009]], 22); } }); }
    void range;
  },
  far(g, {long: L}) { g.mat(COPPER); for (let i = 0; i < 4; i++) { const y = -L / 2 + (i + .5) * L / 4; bx(g, .06, y - .08, -.38, .15, y + .08, -.22, 0, '-x'); } g.mat(STEEL); bx(g, 0, -L / 2, -.015, .06, L / 2, .015, 0, '-x'); },
});
