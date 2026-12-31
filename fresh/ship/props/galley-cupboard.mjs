// Tall cupboard of a pantry or store: two framed doors over two, on a plinth; or open shelves with
// china on them. crew/props/galley-plant.md.
import {thing, PANTRY, WOOD, CHINA, bx, door, knob, plates, boards, lathe, range} from './_galley.mjs';

export default thing({
  name: 'galley-cupboard', label: 'Pantry cupboard', ...PANTRY, material: WOOD, budget: 3200, away: 8, solid: true,
  note: 'Joinery of the dressers in the photograph carried up; dark presses stand at the back of it. Open: shelves for china, their ware inferred.',
  options: {long: 1.2, deep: .5, tall: 1.95, open: false}, look: [.2, 0, 1.1],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [280, 390, 460, 510], note: 'Olympic, 1920 to 1921'}],
  body(g, {long: L, deep: D, tall: T, open}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2 - .03, k = Math.max(1, Math.round(L / .55)), w = L / k; g.mat(WOOD); bx(g, x0 + .02, -l + .02, 0, x1 - .03, l - .02, .09, 0, '-z+z-x'); bx(g, x0, -l - .015, T - .05, x1 + .03, l + .015, T, .008, '-x');
    for (const s of [-1, 1]) { g.mat(WOOD); if (s > 0) boards(g, [x1, l, .09], [x0 - x1, 0, 0], [0, 0, T - .14]); else boards(g, [x0, -l, .09], [x1 - x0, 0, 0], [0, 0, T - .14]); }
    if (!open) { g.mat(WOOD); g.quad([x1, -l, .09], [0, L, 0], [0, 0, T - .14]); for (let i = 0; i < k; i++) for (const [a, b] of [[.12, .88], [.93, T - .07]]) { const y = -l + i * w + .012; door(g, x1, y, a, y + w - .024, b, {n, hinge: i % 2 ? 1 : -1}); knob(g, x1 + .018, i % 2 ? y + .035 : y + w - .06, a < .5 ? b - .16 : a + .16, .013, undefined, 4 + 2 * n); } return; }
    g.mat(WOOD); g.quad([x0 + .01, -l, .09], [0, L, 0], [0, 0, T - .14]); for (const s of [-1, 1]) bx(g, x0, s * l - (s > 0 ? .022 : 0), .09, x1, s * l + (s > 0 ? 0 : .022), T - .05, 0, '-z+z-x' + (s > 0 ? '+y' : '-y'));
    const Z = range(.09, T - .42, 4); for (const z of Z) { g.mat(WOOD); bx(g, x0 + .01, -l + .022, z, x1 - .01, l - .022, z + .02, 0, '-x-y+y'); bx(g, x1 - .022, -l + .022, z + .06, x1 - .010, l - .022, z + .08, 0, '-y+y'); }
    Z.forEach((z, j) => { const m = Math.round(L / .28); for (let i = 0; i < m; i++) { const y = -l + (i + .5) * L / m, q = (i * 3 + j * 4) % 7; if (q === 5) continue; if (j % 3 === 2) { g.mat(CHINA); lathe(g, 0, y, z + .02, n > 1 ? [[.07, 0], [.075, .01], [.125, .07], [.13, .10], [.10, .098], [.0005, .02]] : [[.07, 0], [.125, .07], [.13, .10], [.0005, .03]], 9 * n); } else plates(g, 0, y, z + .02, .12, .12 + .025 * (q % 4), n > 1 && i % 2 ? 2 : 1); } });
  },
  far(g, {long: L, deep: D, tall: T, open}) { const l = L / 2; g.mat(WOOD); if (!open) { bx(g, -D / 2, -l, 0, D / 2 - .02, l, T, 0, '-z-x'); return; } bx(g, -D / 2, -l, 0, -D / 2 + .1, l, T, 0, '-z-x'); for (const z of [.1, .8, 1.5]) bx(g, -D / 2 + .1, -l, z, D / 2 - .04, l, z + .02, 0, '-x'); g.mat(CHINA); for (const z of [.12, .82]) bx(g, -D / 2 + .1, -l + .08, z, D / 2 - .1, l - .08, z + .16, 0, '-x-z'); },
});
