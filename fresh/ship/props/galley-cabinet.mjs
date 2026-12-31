// Tall silver or plate cabinet of Olympic's pantry: a white case with a front in three bright
// panels hung on small hinges, and a broken pediment of dark wood on top.
// crew/props/galley-plant.md.
import {thing, PANTRY, WHITE, BLACK, GUN, bx, lying, range, both} from './_galley.mjs';

const PED = 'store/teak';
const PALE = 'store/enamelled-iron'; // nearly as light as the frame in the picture, with a soft shine: enamelled sheet, inferred

export default thing({
  name: 'galley-cabinet', label: 'Steam cupboard with pediment', ...PANTRY, material: WHITE, budget: 1700, away: 12, solid: true,
  note: 'Two of them stand side by side at the left of the photograph, with three flaps each, one over the other, in white frames. That they were warmed by steam, for plates and dishes, is inferred from the lagged pipe and valve close over them.',
  options: {long: 1.25, deep: .5, tall: 1.93}, look: [.2, 0, 1.2],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [0, 380, 310, 610], note: 'Olympic, 1920 to 1921'}],
  body(g, {long: L, deep: D, tall: T}, n) {
    const l = L / 2, x0 = -D / 2, x1 = D / 2 - .03, p = .60 * T / 1.72, q = 1.12 * T / 1.72, rows = [[.08, p], [p + .06, q], [q + .06, T - .06]]; // height 1.95 to the top of the case: BL24990/038, camera solved from the counter
    g.mat(WHITE); bx(g, x0, -l, 0, x1, l, T, .004, '-z-x'); for (const y of [-l, l - .06]) bx(g, x1, y, 0, x1 + .02, y + .06, T, .003, '-z-x'); for (const z of [0, p, q, T - .06]) bx(g, x1, -l + .06, z, x1 + .02, l - .06, z + (z ? .06 : .08), 0, '-x-y+y');
    for (const [a, b] of rows) { g.mat(BLACK); g.quad([x1 + .003, -l + .06, a], [0, L - .12, 0], [0, 0, b - a]); g.mat(PALE); bx(g, x1 + .003, -l + .067, a + .007, x1 + .010, l - .067, b - .007, .002, '-x'); g.mat(GUN); /* the dark line is the gap round the flap */ for (const y of range(-l + .2, l - .2, 2)) bx(g, x1 + .004, y - .018, b - .035, x1 + .026, y + .018, b + .02, .002, '-x'); lying(g, x1 + .006, 0, (a + b) / 2, [[.012, 0], [.006, .01], [.014, .024], [.0005, .03]], 5 + n); }
    g.mat(WHITE); bx(g, x0, -l - .02, T, x1 + .04, l + .02, T + .035, .006, '-x');
    // Pediment: two scrolls that rise to the middle, a small urn between them.
    // Varnished, so lighter than the counters; .20 high and nearly as broad as the case: the picture.
    g.mat(PED); const N = 5 * n; both(k => { const A = range(0, 1, N).map(t => [k * (l - .08 - t * (l - .20)), .02 + .18 * Math.sin(t * Math.PI / 2) ** 1.6]), P = [[k * (l - .08), 0], ...A, [k * .12, .07], [k * .17, .06], [k * .20, .09], [k * .28, .05], [k * .30, 0]], Q = P.map(([y, z]) => [y, z + T + .035]); const uv = ([y, z]) => [z, y]; g.fill(Q, ([y, z]) => [x1 + .02, y, z], {step: 9, flip: false, uv}); g.fill(Q, ([y, z]) => [x1 - .005, y, z], {step: 9, flip: true, uv}); g.loft([x1 - .005, x1 + .02].map(x => A.map(([y, z]) => [x, y, z + T + .035])), {both: true}); // a moulding along its upper edge, and the scroll it ends in
      g.tube(A.map(([y, z]) => [x1 + .022, y, z + T + .030]), .011, 4 + n, {caps: true}); lying(g, x1 + .018, k * .155, T + .035 + .150, [[.036, 0], [.036, .014], [.022, .020], [.018, .014], [.0005, .016]], 6 + 4 * n); });
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x1 + .008, 0, T + .035], flip: false}, () => g.turn([[.05, 0], [.05, .015], [.02, .03], [.035, .07], [.012, .11], [.0005, .13]], 6 * n));
  },
  far(g, {long: L, deep: D, tall: T}) { const l = L / 2; g.mat(WHITE); bx(g, -D / 2, -l, 0, D / 2 - .02, l, T + .03, 0, '-z-x'); g.mat(PALE); for (const [a, b] of [[.08, .67], [.73, 1.26], [1.32, T - .06]]) g.quad([D / 2 - .012, -l + .06, a], [0, L - .12, 0], [0, 0, b - a]); g.mat(PED); both(k => g.fill([[k * (l - .08), T + .03], [k * .12, T + .22], [k * .12, T + .03]], ([y, z]) => [D / 2 - .04, y, z], {step: 9, uv: ([y, z]) => [z, y]})); },
});
