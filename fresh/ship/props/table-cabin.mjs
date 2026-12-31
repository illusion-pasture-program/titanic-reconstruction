// The oval table that stands in the middle of an ordinary first-class cabin: a long oval top over a
// deep frieze, four square tapered legs, thin stretchers that cross low down. The Shipbuilder
// 1911, Fig. 110 (C 117, Olympic). crew/props/table-cabin.md. Axes: long side along y, origin on the floor under the middle.
import {place} from '../core.mjs';
import {both, range} from '../trades/lower-kit.mjs';
import {leg} from './_first-joinery.mjs';

const H = .725, A = .265, B = .440, T = .018, FR = .095;     // half breadth, half length, top, frieze
export default {
  name: 'table-cabin', label: 'Oval table of a first-class cabin',
  evidence: 'The Shipbuilder 1911, Fig. 110 (C 117), Olympic; White Star plan of December 1911: a small oval in 80 cabins', status: 'sister', ship: 'Olympic',
  note: 'Seen: top, frieze, legs, crossed stretchers. Its length is read against the bed beside it, to about .05. Inferred: wood, underside.',
  mount: 'floor', budget: 1300, wear: 1, solid: true, material: 'store/mahogany',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 2800}, far: {with: {form: 'far'}, at: 6, budget: 280}},
  look: [0, 0, .65],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_110.jpg', crop: [1700, 1300, 2560, 1922], note: 'Olympic, Fig. 110', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far', n = near ? 56 : far ? 12 : 30; g.step = 9; g.mat('store/mahogany');
    const oval = (d, z) => range(0, 2 * Math.PI, n).slice(0, -1).map(q => [(A - d) * Math.cos(q), (B - d) * Math.sin(q), z]);
    g.fill(oval(.003, 0).map(q => q.slice(0, 2)), ([x, y]) => [x, y, H], {step: 9}); g.fill(oval(.020, 0).map(q => q.slice(0, 2)), ([x, y]) => [x, y, H - T], {step: 9, flip: true});
    g.loft([oval(.020, H - T), oval(.004, H - T), oval(0, H - T + .005), oval(0, H - .004), oval(.003, H)], {closeU: true, creaseRow: [1]});
    g.loft([oval(.020, H - T - FR), oval(.020, H - T)], {closeU: true}); g.loft([oval(.036, H - T), oval(.036, H - T - FR), oval(.020, H - T - FR)], {closeU: true, creaseRow: [1]});
    if (!far) g.loft([oval(.0195, H - T - FR), oval(.0170, H - T - FR + .003), oval(.0170, H - T - FR + .010), oval(.0195, H - T - FR + .013)], {closeU: true});
    // Legs on the oval of the frieze, a little outward of its corners; stretchers between them.
    const x = (A - .046) * .74, y = (B - .046) * .67; both(s => both(k => leg(g, s * x, k * y, H - T - .004, .040, .024, form)));
    const z = .205, l = Math.hypot(x, y) * 2, q = Math.atan2(y, x), r = .007; both(k => g.at(place(0, 0, z + (k > 0 ? .0005 : 0), k * q), () => g.box([-l / 2 + .010, -r, -r], [l / 2 - .010, r, r], {bevel: far ? 0 : .0015})));
    if (!far) g.at(place(0, 0, z + r), () => g.turn([[.019, -.002], [.019, .002], [.010, .008], [.0004, .010]], near ? 16 : 8));
  },
};
