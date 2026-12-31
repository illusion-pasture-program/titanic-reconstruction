// Prover of a bakery, where dough rises in moist warmth: a tall steel closet with two glazed or plain
// doors, trays on runners, a steam cock below. `racks`: no doors, trays with loaves in sight.
// crew/props/galley-plant.md.
import {thing, guess, GALV, STEEL, SHEET, WOOD, BRASS, bx, door, pull, valve, range} from './_galley.mjs';

const CRUST = 'store/pine-varnished';
export default thing({
  name: 'galley-prover', label: 'Prover and bread rack', ...guess('Paul Lee’s plans of D and F (modern): provers and bread racks in both bakeries; Shipbuilder 1911, p. 101, for the bakery; no picture found'), material: GALV, budget: 1100, away: 7, solid: true,
  note: 'Loaves are shown with the material of varnished pine; the store has no bread.', options: {long: 1.2, deep: .7, tall: 1.9, racks: false}, joints: {steam: [-.3, .5, .2], drain: [-.3, .5, 0]}, look: [.3, 0, 1.0],
  body(g, {long: L, deep: D, tall: T, racks}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2 - .03;
    if (!racks) { g.mat(GALV); bx(g, x0, -l, .12, x1, l, T, .006, ''); for (const y of [-l + .05, l - .05]) for (const x of [x0 + .05, x1 - .05]) bx(g, x - .03, y - .03, 0, x + .03, y + .03, .12, 0, '-z+z'); for (const s of [-1, 1]) { const a = s < 0 ? -l + .02 : .006, b = s < 0 ? -.006 : l - .02; door(g, x1, a, .16, b, T - .04, {n, mat: GALV, field: SHEET, hinge: s, metal: BRASS, t: .02}); pull(g, x1 + .02, -s * -.04, 1.0, .14, n); } valve(g, x1 - .05, l + .03, .30, .8, n); return; }
    g.mat(STEEL); for (const y of [-l + .02, l - .02]) for (const x of [x0 + .02, x1 - .01]) bx(g, x - .018, y - .018, 0, x + .018, y + .018, T, 0, '-z');
    const Z = range(.18, T - .22, 5); for (const [j, z] of Z.entries()) { g.mat(STEEL); for (const y of [-l + .03, l - .03]) bx(g, x0 + .02, y - .012, z - .016, x1 - .01, y + .012, z + .001, 0, '-x+x'); g.mat(WOOD); for (const x of range(x0 + .05, x1 - .04, 4)) bx(g, x - .03, -l + .02, z, x + .03, l - .02, z + .018, 0, ''); if (j % 4 === 3) continue; g.mat(CRUST); const m = Math.round(L / .17); for (let i = 0; i < m; i++) if ((i * 3 + j) % 6) { const y = -l + .04 + (L - .08) * (i + .5) / m; g.loft(range(0, 1, 2 + n).map(t => { const a = t * Math.PI / 2, w = Math.cos(a) * .070 + .001, q = Math.cos(a) * .12 + .13, h = z + .018 + .10 * Math.sin(a); return [[q, -w], [q, w], [-q, w], [-q, -w]].map(([x, v]) => [x, y + v, h]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); } }
  },
  far(g, {long: L, deep: D, tall: T, racks}) { const l = L / 2; if (!racks) { g.mat(GALV); bx(g, -D / 2, -l, 0, D / 2 - .02, l, T, 0); return; } g.mat(STEEL); for (const y of [-l + .02, l - .02]) bx(g, -D / 2, y - .018, 0, D / 2 - .02, y + .018, T, 0, '-z'); g.mat(CRUST); for (const z of [.2, .85, 1.5]) bx(g, -D / 2 + .05, -l + .05, z, D / 2 - .06, l - .05, z + .12, 0, '-y+y'); },
});
