// The sofa of an ordinary first-class cabin: a show-wood frame whose arms sweep down from the back
// and end in a scroll, stuffed seat and back. The Shipbuilder 1911, Fig. 108 (B deck, Olympic),
// seen past its end. crew/props/sofa-first.md.
//
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall.
import {place} from '../core.mjs';
import {both, box, range, surface} from '../trades/lower-kit.mjs';

const D = .68, SEAT = .43, BACK = .90, WOOD = 'store/mahogany';
// The arm in x and z: from the small scroll at the head of the back, down, forward, round the great scroll.
const spiral = (c, r0, r1, a, b, n) => range(0, 1, n).map(t => { const q = (a + (b - a) * t) * Math.PI / 180, r = r0 + (r1 - r0) * t; return [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)]; });
const arm = n => [...spiral([.092, .870], .012, .046, 400, 100, n), [.052, .850], [.070, .790], [.115, .725], [.185, .675], [.280, .648], [.390, .640], [.500, .640], ...spiral([.575, .570], .072, .014, 100, -430, n * 2)];

export default {
  name: 'sofa-first', label: 'Sofa of a first-class cabin',
  evidence: 'The Shipbuilder 1911, Fig. 108 (a cabin on B), Olympic: arm with its two scrolls, stuffed end, back and seat. White Star plan of December 1911: "SOFA", place and length', status: 'sister', ship: 'Olympic',
  note: 'Seen: the arm, that seat and back are in one figured cloth. Length from the plan. Inferred: depth, legs, the front rail, the colour of the cloth; its large figure is not drawn yet, a plain pile stands for it.',
  mount: 'floor', budget: 4200, wear: 1, solid: true, material: WOOD,
  options: {form: 'plain', long: 1.75, cloth: 'velvet-green'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 9500}, far: {with: {form: 'far'}, at: 6, budget: 710}},
  look: [.34, 0, .5],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_108.jpg', crop: [0, 1150, 760, 1951], note: 'Olympic, Fig. 108', light: 'day'}],
  draw(g, p) {
    const {form, long, cloth} = p.with, near = form === 'near', far = form === 'far', C = `store/${cloth}`, w = long / 2, e = .062; g.step = 9;
    // The arm: one band of wood along the curve, with a groove's worth of roundness to it.
    const A = arm(near ? 12 : far ? 2 : 6);
    both(s => {
      const y = s * (w - .030), h = .030; g.mat(WOOD);
      const T = A.map((_, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const half = i => { const t = i / (A.length - 1); return .0045 + .0105 * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 2.2); };
      const sec = far ? [[-1, -1], [-1, 1], [1, 1], [1, -1]] : [[-.72, -1], [-1, -.6], [-1, .6], [-.72, 1], [.72, 1], [1, .6], [1, -.6], [.72, -1]];
      g.loft(A.map(([x, z], i) => sec.map(([u, v]) => [x + T[i][0] * u * half(i), y + v * h, z + T[i][1] * u * half(i)])), {closeU: true, creaseCol: far ? [0, 1, 2, 3] : []});
      // Hearts of the two scrolls, and the post under the great one.
      g.mat(WOOD); for (const [x, z, r] of [[.092, .870, .014], [.575, .570, .018]]) both(k => g.at(place(x, y + k * .0005, z, k > 0 ? Math.PI / 2 : -Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn([[r, 0], [r, h], [r * .6, h + .004], [.0004, h + .005]], far ? 5 : near ? 14 : 8)));
      box(g, .555, y - h * .8, .30, .600, y + h * .8, .512, far ? 0 : .004); box(g, .010, y - h, .30, .052, y + h, .845, far ? 0 : .004);
      // The stuffed end under the arm: its two faces.
      const under = A.slice(near ? 13 : far ? 3 : 7).filter(([x, z]) => x > .06 && x < .53 && z > .62).map(([x, z]) => [x, z - .010]), ring = [[.05, .30], [.560, .30], [.560, .56], [.53, .625], ...under.reverse(), [.05, .80]];
      g.mat(C); g.fill(ring, ([x, z]) => [x, y - .020, z], {step: 9}); g.fill(ring, ([x, z]) => [x, y + .020, z], {step: 9, flip: true});
    });
    // Rails, and six short turned legs.
    g.mat(WOOD); box(g, D - .055, -w + .008, .255, D - .020, w - .008, .325, far ? 0 : .006); box(g, .010, -w + .008, .255, .045, w - .008, .325, 0); both(s => box(g, .045, s * (w - .030) - .020, .255, D - .055, s * (w - .030) + .020, .325, 0));
    if (!far) { g.quad([.03, w - .02, .258], [0, -2 * w + .04, 0], [D - .08, 0, 0], {step: 9}); }
    for (const y of [-w + .05, 0, w - .05]) for (const x of [.045, D - .045]) if (y || x > .1) g.at(place(x, y, 0), () => g.turn(far ? [[.012, 0], [.026, .255]] : [[.0004, 0], [.013, .001], [.017, .008], [.012, .020], [.014, .030], [.022, .130], [.026, .175], [.018, .185], [.027, .200], [.027, .215], [.020, .222], [.024, .255]], far ? 4 : near ? 16 : 7));
    // Seat: a deep cushion over the rail; its front rolls over. Back: a padded slope under a wooden rail.
    const y0 = -w + e, W = 2 * (w - e), roll = [[.12, .400], [.13, .432], [.28, .452], [.46, .456], [D - .06, .446], [D - .018, .425], [D - .008, .395], [D - .012, .350], [D - .024, .322]], back = [[.150, .43], [.172, .50], [.168, .60], [.140, .72], [.112, .815], [.092, .848], [.066, .856]];
    const across = (L, swell) => (s, t) => { const f = t / 1 * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)), k = f - i, q = s / W, m = swell * Math.min(1, Math.min(q, 1 - q) * 9), a = L[i], b = L[i + 1]; return [a[0] + (b[0] - a[0]) * k, y0 + s, a[1] + (b[1] - a[1]) * k + m]; };
    const cols = far ? 2 : near ? 22 : 12; surface(g, C, across(roll, .012), W, 1, cols, roll.length - 1, {flip: true}); surface(g, C, across(back, 0), W, 1, cols, back.length - 1, {flip: false});
    g.mat(C); g.quad([.020, w - .03, .32], [0, -2 * w + .06, 0], [0, 0, .53], {step: 9});
    g.mat(WOOD); box(g, .016, -w + .05, .846, .070, w - .05, BACK - .010, far ? 0 : .010); if (!far) box(g, .028, -w + .05, BACK - .012, .058, w - .05, BACK, .005);
    // Cord along the foot of the seat.
    if (!far) { g.mat('store/silk-dark'); g.tube(range(y0, y0 + W, 6).map(y => [D - .021, y, .328]), .004, near ? 8 : 4); }
  },
};
