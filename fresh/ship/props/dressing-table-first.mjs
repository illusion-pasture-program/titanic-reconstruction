// The dressing table of the ordinary first-class cabins: a kneehole table on four legs, two small
// drawer boxes on it with a shelf between, and a tall glass in a broad eared frame.
// Shape and sizes: The Shipbuilder 1911, Figs 108 and 111, Harland & Wolff H1485 (all Olympic) and
// the three prints of A-37 solved together in crew/briefs/cabins-first.md. crew/props/dressing-table-first.md.
//
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall, under the middle.
import {both, box, rim} from '../trades/lower-kit.mjs';
import {WOODS, board, hoop, line, pierced, drawer, leg, arc} from './_first-joinery.mjs';

const TOP = .784, T = .022, D = .47, BACK = 1.955;
// Half outlines, y to the right, from the foot up. Glass and frame have as many points.
const FRAME = [[0, 1.040], [.400, 1.040], [.400, 1.085], [.385, 1.105], [.362, 1.135], [.352, 1.175], [.350, 1.230], [.350, 1.845], [.380, 1.862], [.380, 1.868], [.330, 1.880], [.292, 1.905], [.268, 1.940], [0, 1.940]];
const GLASS = [[0, 1.085], [.200, 1.085], [.210, 1.092], [.220, 1.100], [.232, 1.112], [.243, 1.125], [.243, 1.170], [.243, 1.770], [.236, 1.784], [.228, 1.796], [.220, 1.806], [.212, 1.814], [.200, 1.826], [0, 1.826]];
const whole = (h, k = 1) => [...h.map(([y, z]) => [y * k, z]), ...h.slice(1, -1).reverse().map(([y, z]) => [-y * k, z])];

export default {
  name: 'dressing-table-first', label: 'Dressing table of a first-class cabin',
  evidence: 'The Shipbuilder 1911, Figs 108, 110, 111; Harland & Wolff H1485 (Olympic); Father Browne, A-37 of Titanic (st0375); Olympic sale list 1935: dressing tables 2 ft 9', status: 'sister', ship: 'Olympic',
  note: 'Breadth, depth, height of the table and of the glass from three prints solved together, good to .015 to .03. Read by eye in Figs 108 and 111: small boxes, shelf, curves, handles. Inferred: the wood, the inside of the drawers, all that stands behind.',
  mount: 'floor', budget: 3600, wear: 1, solid: true, material: WOODS.mahogany,
  // style: `plain`, Fig. 108; `inlaid`, dark with pale lines and pierced galleries, Fig. 111.
  options: {form: 'plain', style: 'plain', wide: .838},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 12000}, far: {with: {form: 'far'}, at: 6, budget: 700}},
  moving: Object.fromEntries([['drawer-left', .22], ['drawer-middle', .22], ['drawer-right', .22], ['box-left', .10], ['box-right', .10]].map(([n, to]) => [n, {how: 'slide', axis: [1, 0, 0], from: 0, to, rest: 0}])),
  look: [.25, 0, 1.05],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [640, 440, 1500, 2230], note: 'Olympic, Fig. 111', light: 'day', points: [
    [D, -.419, TOP, 676, 1550], [D, .419, TOP, 1470, 1535], [.05, -.268, 1.955, 880, 495], [.05, .268, 1.955, 1300, 505], [.05, -.380, 1.865, 785, 563], [.05, .380, 1.865, 1393, 583], [D - .02, -.385, .57, 700, 1720], [D - .02, .385, .57, 1445, 1695]]}],
  draw(g, p) {
    const {form, style, wide: W} = p.with, near = form === 'near', far = form === 'far', inlaid = style === 'inlaid', wood = inlaid ? WOODS.dark : WOODS.mahogany, w = W / 2, bev = far ? 0 : .003, k = W / .838, X = D - .018;
    g.step = 9; g.mat(wood);
    // The top with a moulded edge.
    box(g, .004, -w, TOP - T, D, w, TOP, far ? 0 : .007); if (!far) box(g, .010, -w + .010, TOP - T - .010, D - .010, w - .010, TOP - T, .002);
    // Case: an apron cut lower at the two ends, sides, back, and two walls between the drawers.
    const a = w - .018, m = .205 * k, lo = .560, mid = .628, c = TOP - T - .010, n = near ? 6 : 3;
    const H = [[a, c], [a, lo + .012], [a - .010, lo + .004], ...(far ? [[m + .02, lo]] : [...arc([a - .045, lo + .020], .022, -60, -120, n), [m + .055, lo], ...arc([m + .055, lo + .034], .034, 270, 180, n), ...arc([m - .013, lo + .034], .034, 0, 90, n)]), [m - .03, mid]];
    board(g, [...H, ...H.map(([y, z]) => [-y, z]).reverse()], X - .018, X - .004);
    both(s => box(g, .012, s * a - (s > 0 ? .016 : 0), lo + .012, X - .018, s * a + (s > 0 ? 0 : .016), c, 0)); box(g, .012, -a, mid, .024, a, c, 0);
    both(s => both(q => leg(g, q > 0 ? X - .022 : .034, s * (a - .020), q > 0 ? lo + .03 : lo + .03, .040, .022, form, q > 0)));
    for (const [name, y0, y1, z0] of [['drawer-left', -a + .034, -m - .012, .600], ['drawer-middle', -m + .004, m - .004, .652], ['drawer-right', m + .012, a - .034, .600]]) drawer(g, p, name, {x: X - .004, y0, y1, z0, z1: c - .012, deep: .36, wood, inlaid, form});
    // Fig. 111: a gallery round the front and the ends of the top, a finger high.
    if (inlaid) { const y = w - .030, f = D - .030; pierced(g, [f, -y, TOP], [f, y, TOP], .018, form); if (!far) { pierced(g, [.02, -y, TOP], [f, -y, TOP], .018, form); pierced(g, [f, y, TOP], [.02, y, TOP], .018, form); } }
    // The two small boxes on their short legs, and the shelf between them.
    const o = .402 * k, i = .170 * k, F = .255, b0 = .920, b1 = 1.030;
    both(s => {
      const [y0, y1] = s > 0 ? [i, o] : [-o, -i]; g.mat(wood);
      box(g, .012, y0, b1 - .010, F + .008, y1, b1, far ? 0 : .003); box(g, .012, y0, b0, F - .018, y1, b0 + .010, 0); box(g, .012, y0, b0 + .010, F - .018, y0 + .010, b1 - .010, 0); box(g, .012, y1 - .010, b0 + .010, F - .018, y1, b1 - .010, 0);
      drawer(g, p, s > 0 ? 'box-right' : 'box-left', {x: F - .003, y0: y0 + .003, y1: y1 - .003, z0: b0 + .004, z1: b1 - .013, deep: .19, wood, inlaid, form, pull: 'knob'});
      // Apron in two waves and four little legs.
      g.mat(wood); const ym = (y0 + y1) / 2, h = (y1 - y0) / 2; if (!far) board(g, [[ym - h, b0], [ym + h, b0], [ym + h, b0 - .030], [ym + h * .80, b0 - .014], [ym + h * .45, b0 - .010], [ym + h * .22, b0 - .018], [ym, b0 - .008], [ym - h * .22, b0 - .018], [ym - h * .45, b0 - .010], [ym - h * .80, b0 - .014], [ym - h, b0 - .030]], F - .022, F - .010, {back: true});
      for (const y of [y0 + .008, y1 - .008]) box(g, F - .024, y - .007, TOP, F - .010, y + .007, b0, 0); box(g, .012, y0, TOP, .024, y1, b0, 0);
      if (inlaid) { pierced(g, [F, y0 + .003, b1], [F, y1 - .003, b1], .020, form); if (!far) both(q => { const y = q > 0 ? y1 - .003 : y0 + .003, P = [[.05, y, b1], [F, y, b1]]; pierced(g, q > 0 ? P[1] : P[0], q > 0 ? P[0] : P[1], .020, form); }); }
      else if (!far) { g.mat(wood); box(g, F - .004, y0, b1, F + .004, y1, b1 + .012, .002); }
    });
    g.mat(wood); box(g, .012, -i, .908, .200, i, .920, bev); box(g, .012, -i, TOP, .022, i, 1.045, 0); if (!far) { box(g, .186, -i, .884, .196, i, .908, .002); }
    if (inlaid) pierced(g, [.196, -i, .920], [.196, i, .920], .020, form);
    // The glass and its frame, with a moulding over its head and a bead round the glass.
    g.mat(wood); const f = whole(FRAME, k), q = whole(GLASS, k); hoop(g, f, q, .012, .044);
    const cap = FRAME.slice(7).map(([y, z]) => [.044, y * k, z]), over = [...[...cap].map(([x, y, z]) => [x, y, z]), ...[...cap].slice(0, -1).reverse().map(([x, y, z]) => [x, -y, z])];
    if (!far) { g.mould([[.012, -.004], [.012, .010], [.002, .016], [-.006, .010], [-.020, .007], [-.024, 0]], over, {up: [1, 0, 0]}); g.mould([[.012, 0], [.007, .008], [0, .006], [0, 0]], q.map(([y, z]) => [.044, y, z]), {closed: true, up: [1, 0, 0]}); if (inlaid) both(s => { const [y0, y1] = s > 0 ? [.262 * k, .338 * k] : [-.338 * k, -.262 * k]; line(g, .044, y0, 1.19, y1, 1.80); }); }
    g.mat('store/mirror'); g.fill(q, ([y, z]) => [.030, y, z], {step: 9});
    if (!far) { g.mat(inlaid ? 'store/porcelain' : 'store/brass-polished'); box(g, .044, -.009, 1.872, .049, .009, 1.896, .003); }
  },
};
