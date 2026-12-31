// Hot press of a pantry: a long steam-heated closet with panelled doors, a hot top with covers and
// entrée dishes on it, a wooden shelf along its back, steam cocks at its end.
// crew/props/galley-plant.md.
import {thing, IRON, STEEL, GUN, PLATE, LAG, TOP, SHEET, bx, door, pull, cover, tureen, valve, lathe, range} from './_galley.mjs';

export default thing({
  name: 'galley-hot-press', label: 'Hot press', status: 'similar', ship: 'Aquitania', material: IRON, budget: 5200, away: 11, solid: true,
  evidence: 'RMG 20652, pantry of Aquitania, 1914, by Henry Wilson & Co.; the row of covers also in BL24990/038 (Olympic) and RMG 20664 (Adriatic); Shipbuilder 1911, p. 102: hot presses, bain-maries and entrée presses in the pantries',
  note: 'Length and depth from the plans. In the middle the round holes of a bain-marie, after Adriatic. Number of covers inferred.',
  options: {long: 3.6, deep: .85, tall: .92, ware: true, back: true}, joints: {steam: [.1, 1.8, .55], exhaust: [-.1, 1.8, .55], drain: [0, 1.8, 0]}, look: [.3, .4, .8],
  photos: [{file: 'greenwich/RMG-20652.jpg', crop: [500, 540, 1050, 1010], note: 'Aquitania, 1914'}, {file: 'greenwich/RMG-20664.jpg', note: 'Adriatic, 1907'}],
  body(g, {long: L, deep: D, tall: T, ware, back}, n) {
    const l = L / 2 - .10, x0 = -D / 2 + .02, x1 = D / 2 - .06, k = Math.max(2, Math.round(2 * l / .56)), w = 2 * l / k, z1 = T - .04;
    g.mat(IRON); bx(g, x0, -l, 0, x1 + .025, l, .09, .006, '-z'); bx(g, x0, -l, .09, x1, l, z1, 0, '-z+z');
    // Bright rounded pillars at the corners, as Wilson's had them.
    g.mat(STEEL); for (const y of [-l + .01, l - .01]) lathe(g, x1 - .01, y, 0, [[.050, .0], [.050, .09], [.040, .105], [.036, .13], [.036, z1 - .05], [.044, z1 - .03], [.044, z1]], 5 + 3 * n);
    for (const s of back ? [1, -1] : [1]) g.at({X: [s, 0, 0], Y: [0, s, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => { const X = s > 0 ? x1 : -x0; for (let i = 0; i < k; i++) { const a = -l + i * w + (i ? .012 : .05), b = -l + (i + 1) * w - (i < k - 1 ? .012 : .05); door(g, X, a, .12, b, z1 - .03, {mat: IRON, n, f: .085, t: .022, hinge: i % 2 ? 1 : -1, metal: STEEL}); pull(g, X + .022, i % 2 ? a + .04 : b - .04, .52, .15, n, {r: .009, out: .045}); } });
    g.mat(SHEET); bx(g, -D / 2, -L / 2 + .04, z1, D / 2, L / 2 - .04, T, .010, '');
    if (ware) {
      const m = Math.max(2, Math.floor((2 * l - .1) / .36)), s = (2 * l - .1) / m;
      for (let i = 0; i < m; i++) { const y = -l + .05 + (i + .5) * s, t = i / m; if (t > .36 && t < .64) for (const x of [-.18, .16]) { g.mat(PLATE); const r = .115; lathe(g, x, y, T, [[r + .012, 0], [r + .012, .008], [r, .010], [r, .10], [r + .006, .104], [r * .8, .125], [.02, .135], [.014, .15], [.022, .162], [.0005, .168]], 10 * n); } else if (i % 5 === 4) { tureen(g, -.18, y, T, .12, n); tureen(g, .18, y, T, .12, n); } else { cover(g, -.19, y, T, .32, .25, .12, n); if (i % 3) cover(g, .18, y, T, .32, .25, .11, n); } }
    }
    // Steam in, steam out, the drain: at the end, lagged down to the deck.
    g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, l, 0], flip: false}, () => { for (const y of [-.10, .10]) { valve(g, .06, y, .46, .9, n); g.mat(LAG); g.tube([[.06, y, .42], [.06, y, .0]], .024, 5 + 2 * n); g.mat(GUN); g.tube([[.06, y, .50], [.06, y, .60], [-.01, y, .63]], .013, 5); } });
    void TOP; void range;
  },
  far(g, {long: L, deep: D, tall: T, ware}) { g.mat(IRON); bx(g, -D / 2 + .02, -L / 2 + .1, 0, D / 2 - .06, L / 2 - .1, T - .04, 0, '-z+z'); g.mat(SHEET); bx(g, -D / 2, -L / 2 + .04, T - .04, D / 2, L / 2 - .04, T, 0, ''); if (ware) { g.mat(PLATE); for (const y of [-.36, -.12, .12, .36]) bx(g, -D * .33, y * L - L * .08, T, D * .33, y * L + L * .08, T + .10, 0); } },
});
