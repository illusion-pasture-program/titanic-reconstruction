// The chest of drawers of a first-class cabin: The Shipbuilder 1911, Fig. 111 (C 15, Olympic), seen
// past the open door: four drawers one over the other, small pale knobs, a moulded top.
// crew/props/chest-first.md. Axes: x out of the wall, y to the right, origin on the floor at the wall.
import {both, box} from '../trades/lower-kit.mjs';
import {WOODS, drawer, line} from './_first-joinery.mjs';

const W = .92, D = .50, H = .95, Z = [[.090, .300], [.310, .510], [.520, .705], [.715, .885]];
export default {
  name: 'chest-first', label: 'Chest of drawers, first class',
  evidence: 'The Shipbuilder 1911, Fig. 111 (C 15), Olympic; White Star plan of December 1911: "D", place and length; Olympic sale list 1935: chests of drawers', status: 'sister', ship: 'Olympic',
  note: 'Seen: four drawers, knobs, top, height against the dressing table. Length from the plan. Inferred: depth, foot, the inside.',
  mount: 'floor', budget: 1500, wear: 1, solid: true, material: WOODS.mahogany,
  options: {form: 'plain', style: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 3200}, far: {with: {form: 'far'}, at: 6, budget: 290}},
  moving: Object.fromEntries(Z.map((_, i) => [`drawer-${i + 1}`, {how: 'slide', axis: [1, 0, 0], from: 0, to: .28, rest: 0}])),
  look: [D, 0, .6],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [1900, 1080, 2300, 1900], note: 'Olympic, Fig. 111', light: 'day'}],
  draw(g, p) {
    const {form, style} = p.with, far = form === 'far', inlaid = style === 'inlaid', wood = inlaid ? WOODS.dark : WOODS.mahogany, w = W / 2 - .015, X = D - .022, t = .020; g.step = 9; g.mat(wood);
    box(g, .003, -W / 2, H - .026, D, W / 2, H, far ? 0 : .008); if (!far) box(g, .003, -w - .006, H - .036, D - .010, w + .006, H - .026, .002);
    both(s => box(g, .004, s > 0 ? w - t : -w, .075, X, s > 0 ? w : -w + t, H - .036, 0)); box(g, .004, -w + t, .075, .014, w - t, H - .036, 0); box(g, .014, -w + t, .075, X, w - t, .088, 0);
    for (const z of [.300, .510, .705, .885]) box(g, far ? X - .02 : .30, -w + t, z, X, w - t, z + .010, 0); box(g, X - .02, -w + t, .895, X, w - t, H - .036, 0);
    box(g, .010, -w - .004, 0, X + .006, w + .004, .075, far ? 0 : .005);
    Z.forEach(([z0, z1], i) => drawer(g, p, `drawer-${i + 1}`, {x: X, y0: -w + t + .002, y1: w - t - .002, z0: z0 + .001, z1: z1 - .001, deep: .42, wood, inlaid, form, pull: 'two'}));
    if (inlaid && !far) line(g, X + .006, -w + .02, .02, w - .02, .056);
  },
};
