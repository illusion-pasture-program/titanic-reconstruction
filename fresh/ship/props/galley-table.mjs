// Cook's table: a thick scrubbed top, drawers with cup handles on the front, a shelf of boards with
// basins on it. crew/props/galley-plant.md.
import {thing, WILSON, WOOD, TOP, bx, cup, pan, lathe, range, tureen} from './_galley.mjs';

const WARE = 'store/enamelled-iron';
export default thing({
  name: 'galley-table', label: 'Cook’s table', ...WILSON, material: TOP, budget: 3200, away: 9, solid: true,
  note: 'After the tables at the right of RMG 20570 and at the left of RMG 20651. `marble`: a slab for pastry (Shipbuilder on Mauretania, 1907). What lies on the shelf is a guess.',
  options: {long: 2.4, deep: .8, tall: .87, marble: false, two: true, things: true, cloth: false}, look: [.3, 0, .6],
  photos: [{file: 'greenwich/RMG-20570.jpg', crop: [910, 470, 1280, 820], note: 'Aquitania, 1914'}],
  body(g, {long: L, deep: D, tall: T, marble, two, things, cloth}, n) {
    // Laid: a white cloth to .38 over the floor and tureens on it, as in BL24990/038.
    if (cloth) {
      const X = D / 2 + .012, Y = L / 2 + .012, z = .38, at = (h, k) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q, C) => { const [c, e] = C[(q + 1) % 4], m = Math.max(2, Math.round((q % 2 ? 2 * Y : 2 * X) / .22) * n); return Array.from({length: m}, (_, i) => { const t = i / m, w = k * .014 * Math.sin(i * 2.1 + q); return [(a + (c - a) * t) * X + (q % 2 ? a * w : 0), (b + (e - b) * t) * Y + (q % 2 ? 0 : b * w), h]; }); });
      g.mat('store/linen-white'); g.loft([at(z, 1), at((z + T) / 2, .7), at(T + .004, 0)], {closeU: true}); g.quad([-X, -Y, T + .005], [2 * X, 0, 0], [0, 2 * Y, 0]);
      const m = Math.round(L / .7); for (let i = 0; i < m; i++) if (i % 4 !== 3) tureen(g, (i % 2 ? .12 : -.10), -L / 2 + (i + .5) * L / m, T + .006, i % 3 ? .15 : .12, n, i % 3 === 1 ? 'store/china' : undefined);
      g.mat(WOOD); for (const y of [-L / 2 + .09, L / 2 - .09]) for (const x of [-D / 2 + .09, D / 2 - .09]) bx(g, x - .04, y - .04, 0, x + .04, y + .04, T - .03, 0, '-z+z'); return;
    }
    const l = L / 2 - .05, d = D / 2 - .05, z = T - .055, k = Math.max(1, Math.round(2 * l / .62)), legs = Math.max(2, Math.round(L / 1.3) + 1);
    g.mat(marble ? 'store/marble-white' : TOP); bx(g, -D / 2, -L / 2, z, D / 2, L / 2, T, .008, '', 1);
    g.mat(WOOD); for (const y of range(-l + .04, l - .04, legs - 1)) for (const x of [-d + .04, d - .04]) bx(g, x - .04, y - .04, 0, x + .04, y + .04, z, .004 * (n - 1), '-z+z');
    bx(g, -d + .015, -l + .015, z - .16, d - .015, l - .015, z, 0, '+z');
    for (const s of two ? [1, -1] : [1]) g.at({X: [s, 0, 0], Y: [0, s, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => { for (let i = 0; i < k; i++) { const a = -l + .05 + (2 * l - .1) * i / k; g.mat(WOOD); bx(g, d - .015, a + .012, z - .15, d, a + (2 * l - .1) / k - .012, z - .015, .003, '-x', 1); cup(g, d, a + (l - .05) / k, z - .08, .09, n); } });
    g.mat(TOP); const q = 5; for (let i = 0; i < q; i++) { const a = -d + .03 + (2 * d - .06) * i / q; bx(g, a + .004, -l + .02, .24, a + (2 * d - .06) / q - .004, l - .02, .265, 0, '', 1); }
    if (things) for (let i = 0; i < k; i++) { const y = -l + (i + .5) * 2 * l / k; if (i % 3 === 2) pan(g, 0, y, .266, .16, .20, {n, lid: true}); else { g.mat(WARE); const r = .17 - .02 * (i % 2); lathe(g, .04, y, .266, [[r * .55, 0], [r * .62, .01], [r, .12], [r + .012, .124], [r - .006, .12], [r * .58, .014], [.0005, .012]], 11 * n); } }
  },
  far(g, {long: L, deep: D, tall: T, marble, cloth}) { if (cloth) { g.mat('store/linen-white'); bx(g, -D / 2, -L / 2, .38, D / 2, L / 2, T, 0, '-z'); g.mat(WOOD); for (const y of [-L / 2 + .1, L / 2 - .1]) bx(g, -D / 2 + .06, y - .04, 0, D / 2 - .06, y + .04, .38, 0, '-z+z'); return; }g.mat(marble ? 'store/marble-white' : TOP); bx(g, -D / 2, -L / 2, T - .055, D / 2, L / 2, T, 0, ''); g.mat(WOOD); bx(g, -D / 2 + .06, -L / 2 + .06, T - .21, D / 2 - .06, L / 2 - .06, T - .055, 0, '+z'); for (const y of [-L / 2 + .1, L / 2 - .1]) bx(g, -D / 2 + .06, y - .04, 0, D / 2 - .06, y + .04, T - .21, 0, '-z+z'); },
});
