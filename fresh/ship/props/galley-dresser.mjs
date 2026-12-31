// Dresser of a pantry, as in Olympic's own: dark framed doors under drawers with cup handles, square
// legs, boarded ends, a pale top with a cloth and a bright band. `ends`: which ends are free and
// boarded. crew/props/galley-plant.md.
import {thing, PANTRY, WOOD, TEAK, BLACK, bx, door, cup, knob, boards, worktop} from './_galley.mjs';

export default thing({
  name: 'galley-dresser', label: 'Pantry dresser', ...PANTRY, material: WOOD, budget: 2600, away: 9, solid: true,
  note: 'Proportions of doors, drawers and legs from the photograph. In Olympic’s pantry one drawer stands over each door. Lengths come from the plans.',
  options: {long: 1.8, deep: .7, tall: .92, cloth: true, back: false, stands: false, join: ''}, look: [.3, 0, .6],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [170, 480, 1112, 870], note: 'Olympic, 1920 to 1921'}],
  body(g, {long: L, deep: D, tall: T, cloth, back, stands, join}, n) {
    // Low dark stands in a row along the back of the top (BL24990/038).
    if (stands) { const k = Math.max(1, Math.round((L - .3) / .56)), w = Math.min(.56, (L - .3) / k); g.mat(WOOD); for (let i = 0; i < k; i++) { const a = -L / 2 + .06 + i * w, b = a + w - .012, p = -D / 2 + .04, q = p + .40; bx(g, p, a, T + .10, q, b, T + .125, .004, '', 2); bx(g, q - .03, a, T + .045, q - .012, b, T + .10, 0, '+z'); bx(g, p, a, T + .045, p + .018, b, T + .10, 0, '+z'); for (const y of [a, b - .02]) for (const x of [p, q - .05]) bx(g, x, y, T, x + .04, y + .02, T + .10, 0, '-z+z'); } }
    const l = L / 2 - .03, x0 = -D / 2 + .03, x1 = D / 2 - .05, z0 = .20, z1 = T - .045, k = Math.max(1, Math.round(2 * l / .62)), w = 2 * l / k, zd = z1 - .17;
    // Doors, drawers and legs nearly black, the boarded ends rubbed lighter: BL24990/038.
    g.mat(TEAK); const legs = Math.max(2, Math.round(k / 2) + 1);
    for (let i = 0; i < legs; i++) { const y = -l + .035 + (2 * l - .07) * i / (legs - 1); for (const x of [x0 + .035, x1 - .035]) bx(g, x - .035, y - .035, 0, x + .035, y + .035, z0, .004 * (n - 1), '-z+z'); }
    bx(g, x0, -l, z0, x1, l, z1, 0, '+z' + (back ? '-x' : '') + '-y+y');
    // The boards of the ends go lower than the doors: BL24990/038.
    for (const s of [-1, 1]) { const zb = .10; g.mat(WOOD); if (s > 0) boards(g, [x1, l, zb], [x0 - x1, 0, 0], [0, 0, z1 - zb]); else boards(g, [x0, -l, zb], [x1 - x0, 0, 0], [0, 0, z1 - zb]); g.quad(s > 0 ? [x0, l - .004, zb] : [x1, -l + .004, zb], [s > 0 ? x1 - x0 : x0 - x1, 0, 0], [0, 0, z0 - zb]); }
    if (back) { g.mat(WOOD); boards(g, [x0, l, z0], [0, -2 * l, 0], [0, 0, z1 - z0]); }
    for (let i = 0; i < k; i++) { const a = -l + i * w + .012, b = a + w - .024; door(g, x1, a, z0 + .02, b, zd - .012, {n, f: .065, mat: TEAK, hinge: i % 2 ? 1 : -1, metal: BLACK}); knob(g, x1 + .018, i % 2 ? a + .035 : b - .035, (z0 + zd) / 2 + .05, .012, undefined, 4 + 2 * n); g.mat(TEAK); bx(g, x1, a, zd + .006, x1 + .018, b, z1 - .012, .003, '-x', 1); cup(g, x1 + .018, (a + b) / 2, (zd + z1) / 2, .09, n); }
    if (n > 1) { g.mat(BLACK); g.quad([x1 + .001, -l, zd - .010], [0, 2 * l, 0], [0, 0, .014]); }
    worktop(g, -D / 2, -L / 2, D / 2, L / 2, T, {cloth, rim: true, join});
  },
  far(g, {long: L, deep: D, tall: T, cloth}) { g.mat(TEAK); bx(g, -D / 2 + .03, -L / 2 + .03, .12, D / 2 - .04, L / 2 - .03, T - .04, 0, '+z'); g.mat(cloth ? 'store/linen-white' : 'store/pine-scrubbed'); bx(g, -D / 2, -L / 2, T - .04, D / 2, L / 2, T, 0, ''); },
});
