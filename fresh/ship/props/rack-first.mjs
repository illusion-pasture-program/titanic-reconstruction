// The long rack over the bed of an ordinary first-class cabin: a mahogany shelf on three brackets,
// a panelled back, a front of crossed lattice between slim posts, open at one end. The Shipbuilder
// 1911, Figs 108 and 110, Harland & Wolff H1485, Olympic. crew/props/rack-first.md.
// Axes: x out of the wall, y to the right. Origin on the wall behind its middle, at the top of the shelf.
import {both, box, range} from '../trades/lower-kit.mjs';
import {cheek} from './_first-joinery.mjs';

const W = 1.20, D = .185, w = W / 2, OPEN = .16;
export default {
  name: 'rack-first', label: 'Rack over a first-class bed',
  evidence: 'The Shipbuilder 1911, Figs 108 and 110; Harland & Wolff H1485 (Olympic)', status: 'sister', ship: 'Olympic',
  note: 'Height, length and height of the back by the dressing table on the same wall in Fig. 110, to about .03. Inferred: depth, what the lattice is made of.',
  mount: 'wall', up: 1.575, budget: 1500, wear: 1, material: 'store/mahogany',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 3600}, far: {with: {form: 'far'}, at: 6, budget: 155}},
  look: [.1, 0, .05],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_110.jpg', crop: [1260, 560, 2100, 840], note: 'Olympic, Fig. 110', light: 'day'}, {file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_108.jpg', crop: [2000, 280, 2780, 700], note: 'Olympic, Fig. 108', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far', b = far ? 0 : .002; g.step = 9; g.mat('store/mahogany');
    box(g, 0, -w, -.016, D, w, 0, far ? 0 : .003);
    // Back: a rail above, a thin board behind.
    box(g, 0, -w, 0, .006, w, .190, 0); box(g, 0, -w, .188, .024, w, .212, far ? 0 : .004); for (const y of far ? [] : [-w, 0, w - .018]) box(g, .006, y, 0, .014, y + .018, .188, 0);
    // The end board, whole at one end, low at the other.
    cheek(g, [[0, 0], [D - .004, 0], [D - .004, .085], [.060, .165], [.030, .212], [0, .212]], -w, -w + .014);
    // Front: posts and a rail; the lattice stops short of the open end.
    const x = D - .012, y1 = w - OPEN, z = .088; box(g, x, -w + .014, z - .014, x + .012, w, z, b); for (const y of [-w + .014, -.06, y1, w - .014]) box(g, x, y, 0, x + .012, y + .012, z - .014, 0);
    if (!far) {
      g.mat('store/brass-browned'); const y0 = -w + .026, h = z - .014, step = near ? .0185 : .037, r = near ? .0009 : .0016;
      for (let y = y0 - h; y < y1; y += step) both(k => { let a = [y, k > 0 ? 0 : h], c = [y + h, k > 0 ? h : 0]; const cut = (v, at) => [v, a[1] + (c[1] - a[1]) * (v - y) / h]; if (a[0] < y0) a = cut(y0); if (c[0] > y1) c = [y1, (k > 0 ? 0 : h) + k * (y1 - y)]; if (c[0] - a[0] > .004) { const q = [x + .006 + k * .0007, a[0], a[1]], d = [0, c[0] - a[0], c[1] - a[1]]; g.quad([q[0], q[1], q[2] - r], d, [0, 0, 2 * r], {step: 9}); g.quad([q[0], c[0], c[1] - r], [0, -d[1], -d[2]], [0, 0, 2 * r], {step: 9}); } });
      g.mat('store/mahogany');
    }
    // Three brackets cut to an ogee.
    const n = near ? 8 : 4, curve = [...range(0, 1, n).map(t => [.018 + (D - .055) * t, -.110 + .078 * t ** 1.6 + .010 * Math.sin(t * Math.PI * 2)]), [D - .025, -.016], [0, -.016], [0, -.125], [.016, -.125]];
    for (const y of [-w + .06, 0, w - .078]) far ? box(g, 0, y, -.11, .09, y + .018, -.016, 0) : cheek(g, curve, y, y + .018);
  },
};
