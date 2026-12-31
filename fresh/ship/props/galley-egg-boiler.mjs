// Automatic egg boiler: a silver tank with wire cages on rods, each lifted out by its clockwork when
// its minutes are up. Origin on the counter. crew/props/galley-plant.md.
import {thing, guess, PLATE, BRASS, CHINA, STEEL, bx, lathe, bar, cock, range} from './_galley.mjs';

export default thing({
  name: 'galley-egg-boiler', label: 'Automatic egg boiler', ...guess('Shipbuilder 1911, p. 102: automatic egg-boilers in the pantries; no picture found'), mount: 'table', material: PLATE, budget: 1600, away: 5, solid: false,
  note: 'Cages on lifting rods with small dials, as in the trade of the time.', options: {n: 4}, joints: {steam: [-.15, .2, .05], drain: [-.15, -.2, 0]}, look: [.1, 0, .3],
  body(g, {n: k}, n) {
    const L = k * .15 + .06, l = L / 2; g.mat(BRASS); for (const y of [-l + .04, l - .04]) for (const x of [-.12, .12]) lathe(g, x, y, 0, [[.018, 0], [.010, .02], [.014, .05]], 5 + n); g.mat(PLATE); bx(g, -.15, -l, .05, .15, l, .22, .010, ''); g.mat(STEEL); g.quad([-.13, -l + .02, .221], [.20, 0, 0], [0, L - .04, 0]);
    g.mat(PLATE); bx(g, -.15, -l, .22, -.12, l, .56, .006, '-z'); for (let i = 0; i < k; i++) { const y = -l + .03 + (i + .5) * .15, up = i % 2 ? .10 : 0; g.mat(BRASS); bar(g, [[-.06, y, .20], [-.06, y, .50 + up]], .005, 4 + n); g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [-.10, y, .47], flip: false}, () => g.turn([[.0005, 0], [.032, 0], [.035, .02], [.0005, .021]], 7 * n)); for (const z of range(.17 + up, .25 + up, 2)) g.tube(range(0, Math.PI * 2, 6 * n).map(a => [-.01 + .05 * Math.cos(a), y + .05 * Math.sin(a), z]), .0025, 3); g.mat(CHINA); for (const a of [0, 2.1, 4.2]) lathe(g, -.01 + .024 * Math.cos(a), y + .024 * Math.sin(a), .19 + up, [[.0005, 0], [.018, .012], [.020, .025], [.012, .045], [.0005, .054]], 6); }
    cock(g, .15, -l + .06, .10, .5, n);
  },
  far(g, {n: k}) { const l = (k * .15 + .06) / 2; g.mat(PLATE); bx(g, -.15, -l, 0, .15, l, .22, 0); bx(g, -.15, -l, .22, -.12, l, .56, 0, '-z'); },
});
