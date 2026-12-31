// Rounded corner of the great dresser in the first-class pantry: the top swings round a quarter
// circle, boarded sides stand under it, and a flap on a trestle lets the stewards through.
// Origin in the inner corner; the quarter lies towards +x and +y. crew/props/galley-plant.md.
import {thing, PANTRY, WOOD, TOP, CLOTH, TEAK, bx, range} from './_galley.mjs';

const Q = (r, n) => range(0, Math.PI / 2, n).map(a => [r * Math.cos(a), r * Math.sin(a)]);
export default thing({
  name: 'galley-dresser-corner', label: 'Rounded corner of a pantry dresser', ...PANTRY, material: TOP, budget: 700, away: 9, solid: true,
  note: 'Paul Lee’s plan of D gives the dressers of the first-class pantry the same rounded corners.',
  options: {deep: .7, tall: .92}, look: [.5, .5, .7],
  photos: [{file: 'other/gaps-quarters/img/cPantry.jpg', crop: [500, 480, 900, 870], note: 'Olympic, 1920 to 1921'}],
  body(g, {deep: R, tall: T}, n) {
    const N = 6 * n, o = Q(R, N), z = T - .045; g.mat(TOP); g.fill([[0, 0], ...o], ([x, y]) => [x, y, T], {step: 9}); g.fill([[0, 0], ...o], ([x, y]) => [x, y, z], {step: 9, flip: true});
    // The pale edge, and the rim that stands up round the cloth; as `rim` of worktop() on the straight dressers.
    g.loft([[R, z], [R, T + .012], [R - .022, T + .012], [R - .022, T]].map(([k, h]) => Q(k, N).map(([x, y]) => [x, y, h])), {creaseRow: [1, 2]}); g.mat(CLOTH); g.fill([[0, 0], ...Q(R - .034, N)], ([x, y]) => [x, y, T + .005], {step: 9});
    // The trestle: two posts, a pale rail above and a dark one below.
    g.mat(TEAK); for (const [x, y] of [[.09, .07], [.09, R - .12]]) bx(g, x - .03, y - .03, 0, x + .03, y + .03, z, .003, '-z+z'); g.mat(WOOD); const a = [.124, .04], b = [.124, R - .09], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), t = [d[1] / l * .012, -d[0] / l * .012];
    for (const [h, m] of [[.22, WOOD], [.66, TOP]]) { const along = {uv: (s, u) => [u, s]}; g.mat(m); g.quad([a[0] + t[0], a[1] + t[1], h], [...d, 0], [0, 0, .07], along); g.quad([b[0] - t[0], b[1] - t[1], h], [-d[0], -d[1], 0], [0, 0, .07], along); g.quad([a[0] + t[0], a[1] + t[1], h + .07], [...d, 0], [-2 * t[0], -2 * t[1], 0], along); }
  },
  far(g, {deep: R, tall: T}) { const o = Q(R, 4); g.mat(CLOTH); g.fill([[0, 0], ...o], ([x, y]) => [x, y, T], {step: 9}); g.mat(TOP); g.loft([T - .045, T].map(h => o.map(([x, y]) => [x, y, h])), {}); g.mat(WOOD); bx(g, .06, R - .15, 0, .12, R - .09, T - .04, 0, '-z+z'); },
});
