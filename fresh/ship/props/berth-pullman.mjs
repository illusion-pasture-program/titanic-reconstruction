// The folding upper berth, "berth No. 2" of the White Star plan: a mahogany tray hinged to the
// wall over the bed, shut by day. The Shipbuilder 1911, Fig. 109 (C 9) from the front, Fig. 111
// its end; Father Browne's A-37 gives the height of its foot, 1.63. crew/props/berth-pullman.md.
//
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall,
// under the middle of the berth.
import {place} from '../core.mjs';
import {both, box, rim, pillow, turned, range} from '../trades/lower-kit.mjs';
import {WOODS, line} from './_first-joinery.mjs';

const L = 1.88, Z0 = 1.63, TALL = .64, OUT = .205, HX = .032, HZ = Z0 + .016, w = L / 2;
export default {
  name: 'berth-pullman', label: 'Folding upper berth',
  evidence: 'The Shipbuilder 1911, Figs 109 and 111 (Olympic, C 9 and C 15); Father Browne, A-37 of Titanic (st0375, st0376); White Star plan of December 1911: berths No. 2 on A to D are folding ones', status: 'sister', ship: 'Olympic',
  note: 'Seen: a panelled front with a thin line, its boxed end, the lock, the bar at the end, height of the foot. Inferred: how it is hung, the stays, the mattress inside, height over all.',
  mount: 'floor', budget: 2400, wear: 1, solid: true, material: WOODS.mahogany,
  options: {form: 'plain', style: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 5200}, far: {with: {form: 'far'}, at: 6, budget: 200}},
  // It comes down about the bar at its foot until it lies level.
  moving: {tray: {how: 'turn', at: [HX, 0, HZ], axis: [0, 1, 0], from: 0, to: 88, rest: 0}},
  look: [.15, 0, 1.9],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0289_fig_109.jpg', note: 'Olympic, Fig. 109', light: 'day'}],
  draw(g, p) {
    const {form, style} = p.with, near = form === 'near', far = form === 'far', wood = style === 'inlaid' ? WOODS.dark : WOODS.mahogany; g.step = 9; g.mat(wood);
    // On the wall: a board above and below, the hinge bar, and the catch plates.
    box(g, .002, -w, Z0 - .03, .016, w, Z0 + TALL, 0); g.mat('store/brass-polished');
    if (!far) { g.tube([[HX, -w + .01, HZ], [HX, w - .01, HZ]], .007, near ? 10 : 6, {caps: true}); for (const y of range(-w + .06, w - .06, 3)) box(g, .016, y - .025, HZ - .014, HX, y + .025, HZ + .014, .002); }
    p.move('tray', () => {
      const a = .024, z1 = Z0 + TALL - .004, z0 = Z0 + .003; g.mat(wood);
      // Front (its underside when it is down), foot, head, two ends.
      const f = OUT - .020; box(g, f, -w, z0, OUT, w, z1, far ? 0 : .003); box(g, a + .016, -w, z0, f, w, z0 + .016, 0); box(g, a, -w, z1 - .016, f, w, z1, 0); both(s => box(g, a, s > 0 ? w - .018 : -w, z0 + .016, f, s > 0 ? w : -w + .018, z1 - .016, 0));
      if (far) return;
      // Three panels with a moulding, and a pale line on the darker kind.
      const e = .055, b = (L - 2 * e) / 3; for (let i = 0; i < 3; i++) { const y0 = -w + e + i * b + .018, y1 = y0 + b - .036; g.mat(wood); rim(g, OUT, y0, z0 + .06, y1, z1 - .06, .014, .005); if (style === 'inlaid') line(g, OUT, y0 + .03, z0 + .09, y1 - .03, z1 - .09); }
      // Lock with its ring in the middle near the head; a bar for the hand at each end.
      g.mat('store/brass-polished'); box(g, OUT, -.024, z1 - .048, OUT + .003, .024, z1 - .014, .001); turned(g, OUT + .003, 0, z1 - .031, [[.012, 0], [.012, .003], [.006, .005], [.006, .010], [.0004, .011]], near ? 14 : 7);
      both(s => g.tube([[OUT - .045, s * w, z0 + .12], [OUT - .045, s * (w + .022), z0 + .13], [OUT - .045, s * (w + .024), z0 + .30], [OUT - .045, s * (w + .022), z0 + .47], [OUT - .045, s * w, z0 + .48]], .006, near ? 10 : 5));
      // Inside: mattress, blanket and pillow strapped flat. It lies along the front board.
      g.mat('store/linen-white'); box(g, .070, -w + .022, z0 + .020, f - .002, w - .022, z1 - .020, .016); g.mat('store/blanket-white'); box(g, .058, -w + .024, z0 + .022, .070, w - .55, z1 - .022, .004);
      g.mat('store/leather-dark'); for (const y of [-.45, .30]) box(g, .052, y - .016, z0 + .018, .058, y + .016, z1 - .018, .001);
      g.mat('store/linen-white'); box(g, .036, w - .50, z0 + .06, .070, w - .08, z1 - .06, .015);
    });
  },
};
