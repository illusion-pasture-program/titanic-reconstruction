// The wicker pocket on the wall beside the pillow: a half round basket of open cane, flat behind.
// The Shipbuilder 1911, Figs 108, 109, 110, and Harland & Wolff H1485: four rooms of Olympic.
// crew/props/pocket-wicker.md. Axes: x out of the wall, y to the right, origin on the wall at the rim.
import {both, range} from '../trades/lower-kit.mjs';

const W = .130, D = .115, H = .135;    // half breadth, depth, height
export default {
  name: 'pocket-wicker', label: 'Wicker pocket',
  evidence: 'The Shipbuilder 1911, Figs 108, 109, 110; Harland & Wolff H1485 (Olympic)', status: 'sister', ship: 'Olympic',
  note: 'Place, breadth and height by the furniture on the same wall in Fig. 110, to about .02. Inferred: depth, the number of its rods.',
  mount: 'wall', up: 1.225, budget: 1300, wear: 1, material: 'store/cane-aged',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: .8, budget: 7000}, far: {with: {form: 'far'}, at: 9, budget: 75}},
  look: [.06, 0, -.05],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_110.jpg', crop: [1520, 900, 1780, 1080], note: 'Olympic, Fig. 110', light: 'day'}, {file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_109.jpg', crop: [1980, 900, 2260, 1080], note: 'Olympic, Fig. 109', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far'; g.step = 9; g.mat('store/cane-aged');
    // Out to the front and down: k across, 0 to 1; t down, 0 to 1.
    const P = (k, t) => { const a = Math.PI * (k - .5), s = Math.sqrt(Math.max(0, 1 - (t * .97) ** 2.4)) * .82 + .18 * (1 - t); return [.004 + D * s * Math.cos(a) * (1 - .25 * t), W * s * Math.sin(a), -H * t]; };
    if (far) { g.loft(range(0, 1, 3).map(t => range(0, 1, 6).map(k => P(k, t))), {both: true}); return; }
    // Rods wound both ways round it, a plaited rim, a flat back.
    const n = near ? 22 : 12, m = near ? 12 : 6, r = near ? .0017 : .0028, sides = near ? 5 : 3;
    for (let i = -n; i < n; i++) both(s => { const L = range(0, 1, m).map(t => [(i + (s > 0 ? 0 : 1)) / n + s * t * .42 + (s > 0 ? 0 : .0), t]).filter(([k]) => k >= -.001 && k <= 1.001); if (L.length > 2) g.tube(L.map(([k, t]) => { const q = P(k, t); return [q[0] + s * r * .5, q[1], q[2]]; }), r, sides); });
    const rim = range(0, 1, near ? 28 : 14); both(s => g.tube(rim.map((k, i) => { const q = P(k, 0), a = i * 1.1 + (s > 0 ? 0 : Math.PI); return [q[0] + .002 * Math.cos(a), q[1], q[2] + .003 * Math.sin(a)]; }), .0036, near ? 6 : 4));
    g.tube([[.004, -W, 0], [.004, W, 0]], .0042, near ? 6 : 4); for (const y of range(-W * .7, W * .7, near ? 6 : 3)) g.tube([[.004, y, 0], [.004, y * .5, -H * .9]], r, sides);
    g.mat('store/brass-browned'); both(s => g.tube([[0, s * .05, .012], [.010, s * .05, .012], [.012, s * .05, .002]], .0018, 5, {caps: true}));
  },
};
