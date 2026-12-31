// Steam oven: cast-iron chambers one over the other, their doors pressed home by hand-wheels on a
// bar, with a gauge, steam valve and waste. crew/props/galley-plant.md.
import {thing, WILSON, IRON, STEEL, BRASS, GUN, bx, lying, bar, valve, range} from './_galley.mjs';

const TAU = Math.PI * 2;
export default thing({
  name: 'galley-steam-oven', label: 'Steam oven', ...WILSON, material: IRON, budget: 3600, solid: true,
  note: 'After the ovens on the bulkhead of RMG 20570: two doors side by side, two high, each with a wheel of six spokes. Size from the plan.',
  options: {cols: 3, long: 2.6, deep: .82, tall: 1.7}, joints: {steam: [-.3, 0, 1.7], exhaust: [-.3, .2, 1.7], drain: [-.2, 0, 0]}, look: [.4, 0, 1.0],
  photos: [{file: 'greenwich/RMG-20570.jpg', crop: [630, 390, 800, 580], note: 'Aquitania, 1914'}],
  body(g, {cols, long: L, deep: D, tall: T}, n) {
    const x0 = -D / 2, x1 = D / 2 - .13, w = L / cols, rows = [[.20, .84], [.90, T - .12]];
    g.mat(IRON); for (const y of range(-L / 2 + .06, L / 2 - .06, cols)) for (const x of [x0 + .06, x1 - .06]) bx(g, x - .035, y - .035, 0, x + .035, y + .035, .14, 0, '-z+z'); bx(g, x0, -L / 2, .14, x1, L / 2, T - .06, .008, ''); g.mat(STEEL); bx(g, x0, -L / 2 - .01, T - .06, x1 + .02, L / 2 + .01, T - .02, .008, '');
    for (let i = 0; i < cols; i++) for (const [z0, z1] of rows) {
      const y = -L / 2 + (i + .5) * w, a = w / 2 - .06, z = (z0 + z1) / 2; g.mat(IRON); bx(g, x1, y - a, z0, x1 + .03, y + a, z1, .008, '-x'); if (n > 1) bx(g, x1 + .03, y - a + .05, z0 + .05, x1 + .035, y + a - .05, z1 - .05, .004, '-x');
      // The bar over the door, its hinge and catch, the screw with its wheel.
      g.mat(STEEL); bx(g, x1 + .035, y - a - .035, z - .022, x1 + .056, y + a + .035, z + .022, .004, ''); for (const k of [-1, 1]) lying(g, x1, y + k * (a + .022), z, [[.018, 0], [.018, .045], [.010, .07], [.0005, .072]], 6);
      lying(g, x1 + .05, y, z, [[.028, 0], [.028, .02], [.013, .025], [.013, .062], [.020, .064], [.020, .078], [.0005, .08]], 6 + 2 * n); const R = .105, N = n > 1 ? 24 : 10; g.tube([...range(0, TAU, N)].map(q => [x1 + .115, y + R * Math.cos(q), z + R * Math.sin(q)]), .009, 3 + 2 * n); for (const q of range(0, TAU, n > 1 ? 6 : 3).slice(1)) bar(g, [[x1 + .115, y, z], [x1 + .115, y + R * Math.cos(q), z + R * Math.sin(q)]], .006, 3 + n);
    }
    g.mat(BRASS); lying(g, x1 + .02, 0, T - .04 + .10, [[.055, 0], [.058, .03], [.050, .034], [.049, .030]], 8 + 4 * n);
    // Its white dial, the figures as strokes round the edge, the hand.
    { const X = x1 + .05, Z = T + .06, on = (q, r) => [r * Math.sin(q), Z + r * Math.cos(q)]; g.mat('store/enamel-white'); lying(g, x1 + .02, 0, Z, [[.0495, .030], [.0005, .0302]], 8 + 4 * n); g.mat('store/iron-japanned');
      const mark = (q, r0, r1, w) => { const [a, b] = on(q, r0), [c, d] = on(q, r1), y = w * Math.cos(q), z = -w * Math.sin(q); g.quad([X + .001, a - y, b - z], [0, 2 * y, 2 * z], [0, c - a, d - b]); };
      if (n > 1) for (const q of range(-2.3, 2.3, 9)) mark(q, .034, .043, .001); mark(-1.1, -.010, .036, .0016); }
    g.mat(GUN); bar(g, [[x1 - .02, 0, T - .03], [x1 - .02, 0, T + .06], [x1 + .02, 0, T + .06]], .008, 5);
    bx(g, x1 - .038, -.018, T - .02, x1 - .002, .018, T - .008, 0); // foot of the gauge pipe
    for (const y of [-.12, .12]) { g.mat(GUN); bx(g, x0 + .13, y - .03, T - .02, x0 + .19, y + .03, T + .012, .004); valve(g, x0 + .16, y, T + .025, 1, n); }
  },
  far(g, {cols, long: L, deep: D, tall: T}) { const x1 = D / 2 - .13, w = L / cols; g.mat(IRON); bx(g, -D / 2, -L / 2, 0, x1, L / 2, T - .02, 0); g.mat(STEEL); for (let i = 0; i < Math.min(3, cols); i++) for (const z of [.52, 1.24]) bx(g, x1 + .02, -L / 2 + (i + .5) * w - .1, z - .1, x1 + .1, -L / 2 + (i + .5) * w + .1, z + .1, 0, '-x-z+z-y+y'); },
});
